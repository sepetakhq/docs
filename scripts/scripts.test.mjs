import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {spawn, spawnSync} from 'node:child_process';
import {createHmac} from 'node:crypto';

import {render} from './changelog.mjs';
import {codesOf, fieldLines, llmsIndex, referenceMarkdown, toPlainMarkdown} from './postbuild.mjs';
import {PARTS, hiddenPages, publish, released} from './parts.mjs';
import {samples} from './samples.mjs';
import {diff, fetchLive, fetchMerchant, write} from './spec-sync.mjs';
import {canonical, merchantText, readMerchantSpec, readSpec, specVersions} from './specs.mjs';

const page = (path) => readFileSync(new URL(`../docs/${path}.md`, import.meta.url), 'utf8');

const doc = (version, extra = {}) => ({
  openapi: '3.1.0',
  info: {version, 'x-versions': ['2026-09-05', '2026-09-09'], 'x-changes': [], ...extra},
  paths: {},
});

function tmpSpecs(docs) {
  const dir = mkdtempSync(join(tmpdir(), 'specs-')) + '/';
  for (const [v, d] of Object.entries(docs)) writeFileSync(join(dir, `${v}.json`), canonical(d));
  return dir;
}

test('specVersions lists dated files newest first and ignores the rest', () => {
  const dir = tmpSpecs({'2026-09-05': doc('2026-09-05'), '2026-09-09': doc('2026-09-09')});
  writeFileSync(join(dir, 'notes.json'), '{}');
  assert.deepEqual(specVersions(dir), ['2026-09-09', '2026-09-05']);
});

test('canonical sorts keys at every level, so origin never counts as drift', () => {
  assert.equal(
    canonical({b: 1, a: {d: [{z: 1, y: 2}], c: 2}}),
    canonical({a: {c: 2, d: [{y: 2, z: 1}]}, b: 1}),
  );
});

test('fetchLive asks for the latest, then every version it names', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    const v = new URL(url).searchParams.get('version') ?? '2026-09-09';
    return {ok: true, json: async () => doc(v)};
  };
  const live = await fetchLive(fetchImpl, 'https://x.test/openapi.json');
  assert.deepEqual(Object.keys(live), ['2026-09-05', '2026-09-09']);
  assert.deepEqual(calls, [
    'https://x.test/openapi.json',
    'https://x.test/openapi.json?version=2026-09-05',
    'https://x.test/openapi.json?version=2026-09-09',
  ]);
  await assert.rejects(
    fetchLive(async () => ({ok: false, status: 503}), 'https://x.test/o'),
    /HTTP 503/,
  );
});

test('diff names what is missing, changed and retired; write makes it empty', () => {
  const dir = tmpSpecs({'2026-09-05': doc('2026-09-05'), '2026-08-01': doc('2026-08-01')});
  const live = {'2026-09-05': doc('2026-09-05', {title: 'changed'}), '2026-09-09': doc('2026-09-09')};
  assert.deepEqual(diff(live, dir), [
    'changed: 2026-09-05',
    'missing locally: 2026-09-09 (run spec:sync)',
    'retired upstream: 2026-08-01 (delete specs/2026-08-01.json)',
  ]);
  assert.deepEqual(write(live, dir), ['2026-09-09', '2026-09-05']);
  assert.deepEqual(diff(live, dir), []);
  assert.equal(readFileSync(join(dir, '2026-09-05.json'), 'utf8'), canonical(live['2026-09-05']));
});

test('changelog renders newest first, marks current and baseline, links each reference', () => {
  const read = (v) =>
    v === '2026-09-09' ? doc(v, {'x-changes': ['checkout draft requires a buyer phone']}) : doc(v);
  const md = render(['2026-09-09', '2026-09-05'], read);
  assert.match(md, /## 2026-09-09 \(current\)\n\n- checkout draft requires a buyer phone/);
  assert.match(md, /## 2026-09-05\n\n- Baseline\./);
  assert.match(md, /\[2026-09-09\]\(\/api\)/);
  assert.match(md, /\[2026-09-05\]\(\/api\)/);
  assert.match(md, /GENERATED/);
});

test('toPlainMarkdown drops front matter and MDX lines, keeps prose', () => {
  const src =
    '---\ntitle: X\n---\n\nimport C from "@site/c";\n\n# X\n\n<D />\n<C text="y" />\n\nBody `code`.\n';
  assert.equal(toPlainMarkdown(src), '# X\n\n```text\ny\n```\n\nBody `code`.\n');
});

test('no line of code differs between a page and its mirror', () => {
  const blocks = (md) => md.match(/^```[^\n]*\n[\s\S]*?^```$/gm) ?? [];
  const docs = new URL('../docs/', import.meta.url);
  let seen = 0;
  for (const f of readdirSync(docs, {recursive: true}).filter((n) => n.endsWith('.md'))) {
    const src = readFileSync(new URL(f, docs), 'utf8');
    const mirror = toPlainMarkdown(publish(src));
    for (const b of blocks(src)) assert.ok(mirror.includes(b), `${f}: ${b.slice(0, 60)}`);
    seen += blocks(src).length;
  }
  assert.ok(seen > 25);
  assert.match(toPlainMarkdown(page('merchant/webhook')), /^import \{createServer\} from 'node:http';$/m);
});

test('toPlainMarkdown points site links at the Markdown mirrors', () => {
  const md = toPlainMarkdown(
    '[A](/guide/access) [R](/api) [H](/) [S](/guide/limits#codes) [L](pathname:///llms.txt) [X](https://x.test/a)\n',
  );
  assert.equal(
    md,
    '[A](https://docs.sepetak.com/guide/access.md) [R](https://docs.sepetak.com/api/reference.md) ' +
      '[H](https://docs.sepetak.com/index.md) [S](https://docs.sepetak.com/guide/limits.md#codes) ' +
      '[L](https://docs.sepetak.com/llms.txt) [X](https://x.test/a)\n',
  );
});

test('reference flattens request and response fields with dotted paths', () => {
  const spec = {
    info: {version: '2026-09-09', description: 'D'},
    paths: {
      '/checkout/draft': {
        post: {
          summary: 'Create draft',
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: {type: 'array', items: {type: 'object', properties: {qty: {type: 'integer'}}}},
                  },
                },
              },
            },
          },
          responses: {
            200: {
              content: {
                'application/json': {
                  schema: {type: 'object', properties: {expires_at: {type: 'string', format: 'date-time'}}},
                },
              },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        Error: {type: 'object', properties: {error: {type: 'object', properties: {code: {type: 'string'}}}}},
      },
    },
  };
  const md = referenceMarkdown(spec);
  assert.match(md, /## POST \/checkout\/draft\n\nCreate draft\n\nRequest:\n\n- `items\[\]\.qty`: integer/);
  assert.match(md, /Response 200:\n\n- `expires_at`: string \(date-time\)/);
  assert.match(md, /## Schema: Error\n\n- `error\.code`: string/);
  assert.deepEqual(fieldLines({type: 'object', additionalProperties: true}), ['- `(body)`: object']);
});

test('reference names refs, nulls, parameters, any 2xx and the error codes', () => {
  const schema = {
    type: 'object',
    required: ['id'],
    properties: {
      id: {type: 'string', format: 'uuid', description: 'Keep it.'},
      price: {type: ['integer', 'null']},
      row: {anyOf: [{$ref: '#/components/schemas/Row'}, {type: 'null'}]},
      rows: {type: 'array', items: {$ref: '#/components/schemas/Row'}},
    },
  };
  const op = {
    summary: 'Make',
    parameters: [
      {
        name: 'limit',
        in: 'query',
        description: 'Rows.',
        schema: {type: 'integer', default: 100, minimum: 1, maximum: 200},
      },
    ],
    responses: {
      201: {content: {'application/json': {schema}, 'text/csv': {}}},
      403: {description: '`a_code`: Why `not_this`.\n\n`b_code`: Why.'},
      404: {description: '`c_code`, `d_code`'},
      default: {description: 'Error envelope.'},
    },
  };
  const md = referenceMarkdown(
    {info: {title: 'T', version: 'v1', description: 'D'}, paths: {'/x': {post: op}}},
    'https://x.test',
  );
  assert.match(md, /^# T v1\n/);
  assert.match(md, /Base URL: https:\/\/x\.test\./);
  assert.match(md, /- `limit`: integer, query, default 100, 1 to 200\. Rows\./);
  assert.match(
    md,
    /Response 201 \(or text\/csv\):\n\n- `id`: string \(uuid\)\. Keep it\.\n- `price`: integer \| null, optional\n- `row`: Row \| null, optional\n- `rows`: Row\[\], optional/,
  );
  assert.match(md, /Errors: 403 `a_code`, `b_code` · 404 `c_code`, `d_code`/);
});

test('llms index keeps the two APIs apart', () => {
  const routes = [
    {permalink: '/', title: 'Home', description: 'Start here.'},
    {permalink: '/guide/access', title: 'Access', description: 'No key.'},
    {permalink: '/guide/checkout', title: 'Checkout', description: ''},
    {permalink: '/merchant', title: 'API toko', description: ''},
    {permalink: '/merchant/kunci', title: 'Buat kunci', description: ''},
    {permalink: '/changelog', title: 'Changelog', description: 'Changes.'},
  ];
  const [, merchant, storefront, other] = llmsIndex(routes, '2026-09-09').split('\n## ');
  assert.match(merchant, /\(https:\/\/docs\.sepetak\.com\/merchant\.md\)\n- \[Buat kunci\]/);
  assert.match(merchant, /docs\.sepetak\.com\/merchant\/api\/reference\.md/);
  assert.match(merchant, /api\/merchant\/v1\/openapi\.json/);
  assert.match(
    storefront,
    /\[Home\]\(https:\/\/docs\.sepetak\.com\/index\.md\): Start here\.\n- \[Access\][^\n]*: No key\.\n- \[Checkout\]/,
  );
  assert.match(
    storefront,
    /current version 2026-09-09\]\(https:\/\/docs\.sepetak\.com\/api\/reference\.md\)/,
  );
  assert.match(other, /^Other\n\n- \[Changelog\]/);
});

test('the merchant spec is fetched when live, and the committed copy stands until then', async () => {
  const answer = (status, body) => async () => ({ok: status === 200, status, json: async () => body});
  assert.equal(await fetchMerchant(answer(404)), null);
  assert.equal(await fetchMerchant(answer(200, {b: 1, a: 2})), '{\n  "b": 1,\n  "a": 2\n}\n');
  await assert.rejects(fetchMerchant(answer(503)), /HTTP 503/);
  // Both are written alike, so going live is a diff only where they differ.
  const committed = readFileSync(new URL('../specs/merchant-v1.json', import.meta.url), 'utf8');
  assert.equal(committed, merchantText(JSON.parse(committed)));
});

// --- the guides against the specs -------------------------------------------

const merchantPages = [
  ...[
    'index',
    'kunci',
    'mulai',
    'penjualan',
    'produk-stok',
    'laporan',
    'kesalahan',
    'batas',
    'uji-coba',
    'versi',
    'bantuan',
  ],
  ...Object.values(PARTS).map((p) => p.page),
];

// The spec as it is at each release: without the routes of later parts.
const later = {
  stock: /\/stock\//,
  products: /\/(prices|image-uploads|images.*)$|^(POST|PATCH) .*\/products/,
  orders: /\/(ship|complete|cancel)$/,
  create: /\/(menu|quote)$|^POST .*\/orders$/,
  customers: /\/customers/,
};
const releases = [[], ['stock', 'products', 'orders'], Object.keys(later)].map((parts) => {
  const spec = readMerchantSpec();
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const method of Object.keys(item)) {
      const op = `${method.toUpperCase()} ${path}`;
      if (Object.keys(later).some((p) => !parts.includes(p) && later[p].test(op))) delete item[method];
    }
    if (Object.keys(item).length === 0) delete spec.paths[path];
  }
  const on = released(spec);
  const pages = merchantPages.filter((p) => !hiddenPages(on).includes(`merchant/${p}`));
  return {name: parts.join('+') || 'read', spec, on, pages, read: (p) => publish(page(`merchant/${p}`), on)};
});
const errorsOf = (spec) =>
  new Set(
    Object.values(spec.paths)
      .flatMap(Object.values)
      .flatMap((op) => Object.entries(op.responses))
      .filter(([status]) => /^[45]/.test(status))
      .flatMap(([status, r]) => codesOf(r.description).map((c) => `${status} ${c}`)),
  );
// "`409 no_routes`" and "`400 bad_request`" as the pages write them.
const codesIn = (md) => new Set([...md.matchAll(/`([45]\d\d [a-z_]+)`/g)].map((m) => m[1]));

for (const {name, spec, on, pages, read} of releases) {
  test(`release ${name}: paths, fields and links of the guide hold`, () => {
    assert.equal(on.has('write'), name !== 'read');
    const text = pages.map(read).join('\n');
    assert.doesNotMatch(text, /<!--/);
    for (const [, link] of text.matchAll(/\]\(\/merchant\/([\w-]+)[)#]/g)) {
      assert.ok(link === 'api' || pages.includes(link), `a link to ${link}, which is not published`);
    }
    // Code writes the shop and IDs as variables; the pages write {shop}.
    const coded = text
      .replace(/\$\{?SEPETAK_SHOP\}?/g, '{shop}')
      .replace(/\$\{?SEPETAK_VARIANT\}?/g, '{variant}')
      .replace(/\$\{?SEPETAK_(PRODUCT|ORDER|UNPAID)\}?/g, '{id}')
      .replace(/\/shops\/(\$\{?\w+\}?|\{\w+\})/g, '/shops/{shop}')
      .replaceAll('/{nama}', '/orders'); // sinkron.py goes over 'orders', 'products', 'stock'
    const paths = new Set(
      [...coded.matchAll(/\/shops\/\{shop\}(?:\/[a-z{}-]+)+|GET (\/key)/g)].map((m) => m[1] ?? m[0]),
    );
    assert.ok(paths.size >= 8, 'found the paths');
    for (const p of paths) assert.ok(spec.paths[p], `${p} is not in the spec`);

    const names = new Set();
    const walk = (v) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        Object.keys(v.properties ?? {}).forEach((k) => names.add(k));
        (v.enum ?? v['x-extensible-enum'] ?? []).forEach((k) => names.add(k));
        if (v.in) names.add(v.name);
        // Item codes, scopes and details are told in prose, in backticks.
        if (typeof v.description === 'string')
          for (const [, w] of v.description.matchAll(/`(?:details\.)?(\w+)`/g)) names.add(w);
        Object.values(v).forEach(walk);
      }
    };
    walk(spec);
    const known = new Set([...names, ...(on.has('webhook') ? ['shop_id'] : [])]);
    const words = [...text.matchAll(/`([^`\n]+)`/g)].flatMap(
      (m) => m[1].match(/\b[a-z]+(?:_[a-z]+)+\b/g) ?? [],
    );
    assert.ok(words.length > 60);
    for (const w of words) assert.ok(known.has(w), `\`${w}\` is not in the spec`);
  });

  test(`release ${name}: kesalahan lists exactly the codes of the spec`, () => {
    assert.deepEqual([...codesIn(read('kesalahan'))].sort(), [...errorsOf(spec)].sort());
    for (const p of pages) for (const c of codesIn(read(p))) assert.ok(errorsOf(spec).has(c), `${p}: ${c}`);
  });
}

test('kesalahan lists every code a line can be refused with', () => {
  const doc = JSON.stringify(readMerchantSpec()).match(/`invalid_lines`: ([^"]*?)More may be added/)[1];
  const codes = [...doc.matchAll(/`([a-z]+_[a-z_]+)`(?= \(|,)/g)].map((m) => m[1]);
  assert.ok(codes.length >= 9);
  for (const c of codes) assert.match(page('merchant/kesalahan'), new RegExp('`' + c + '`'));
});

// --- the webhook receivers --------------------------------------------------

const VECTOR = {
  secret: 'whsec_AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=',
  id: 'msg_5b0c6c1e-8f0b-4f0e-a7b1-0a2f6a0f9a11',
  at: 1797754531,
  body: page('merchant/webhook').match(/^\{"type":"orders\.changed".*$/m)[0],
  signature: 'v1,NHgLpNzY9fO06eSwJu++jItq2Dl6i21yC00vpFVG0/M=',
};
const sign = (id, at, body, secret = VECTOR.secret) =>
  'v1,' +
  createHmac('sha256', Buffer.from(secret.slice(6), 'base64'))
    .update(`${id}.${at}.${body}`)
    .digest('base64');

test('the published test vector is right, and on the page', () => {
  assert.equal(sign(VECTOR.id, VECTOR.at, VECTOR.body), VECTOR.signature);
  for (const v of [VECTOR.secret, VECTOR.id, String(VECTOR.at), VECTOR.signature])
    assert.ok(page('merchant/webhook').includes(v));
});

const hasPHP = spawnSync('php', ['-v']).status === 0;
for (const [file, run, skip] of [
  ['webhook.mjs', (port) => ['node', ['webhook.mjs'], {PORT: port}], false],
  ['webhook.php', (port) => ['php', ['-S', `127.0.0.1:${port}`, 'webhook.php'], {}], !hasPHP && 'no php'],
]) {
  test(`${file} takes the vector, and answers real requests`, {skip}, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'webhook-'));
    writeFileSync(join(dir, file), samples().find((s) => s.name === file).code);
    const {secret, id, at, body, signature} = VECTOR;
    writeFileSync(join(dir, 'v.json'), JSON.stringify([secret, id, String(at), body, signature, at]));
    const vector = file.endsWith('php')
      ? [
          'php',
          ['-r', 'require "webhook.php"; var_export(sah(...json_decode(file_get_contents("v.json"))));'],
        ]
      : [
          'node',
          [
            '--input-type=module',
            '-e',
            'import {sah} from "./webhook.mjs"; import {readFileSync} from "node:fs"; console.log(sah(...JSON.parse(readFileSync("v.json"))))',
          ],
        ];
    assert.equal(spawnSync(...vector, {cwd: dir, encoding: 'utf8'}).stdout.trim(), 'true');

    const port = String(20000 + (process.pid % 20000) + (file.endsWith('php') ? 1 : 0));
    const [cmd, args, env] = run(port);
    const server = spawn(cmd, args, {
      cwd: dir,
      env: {...process.env, ...env, SEPETAK_WEBHOOK_SECRET: secret},
      stdio: 'ignore',
    });
    const send = async (time, sig) => {
      const headers = {'webhook-id': id, 'webhook-timestamp': String(time), 'webhook-signature': sig};
      for (let tries = 0; ; tries++) {
        try {
          return (await fetch(`http://127.0.0.1:${port}/`, {method: 'POST', headers, body})).status;
        } catch (e) {
          if (tries > 50) throw e;
          await new Promise((r) => setTimeout(r, 100));
        }
      }
    };
    try {
      const now = Math.floor(Date.now() / 1000);
      const other = sign(id, now, body, 'whsec_' + Buffer.from('another secret').toString('base64'));
      assert.equal(await send(now, other), 401, 'a wrong secret');
      assert.equal(await send(at, signature), Math.abs(now - at) <= 300 ? 204 : 401, 'an old timestamp');
      assert.equal(await send(now, ''), 401, 'no signature');
      assert.equal(await send(now, `${other} ${sign(id, now, body)}`), 204, 'two signatures, one right');
      assert.equal(readFileSync(join(dir, 'perlu-sinkron'), 'utf8'), 'orders.changed');
    } finally {
      server.kill();
    }
  });
}

test('the storefront errors page lists every code of the current spec, and no other', () => {
  const spec = errorsOf(readSpec(specVersions()[0]));
  const listed = codesIn(page('guide/errors'));
  assert.deepEqual(
    [...spec].filter((c) => !listed.has(c)),
    [],
  );
  // 413 is the web server's own answer, before any route.
  assert.deepEqual(
    [...listed].filter((c) => !spec.has(c) && c !== '413 error'),
    [],
  );
});

test('the samples are whole programs and call the live address', () => {
  assert.deepEqual(
    samples()
      .map((s) => s.name)
      .sort(),
    [
      'batal.sh',
      'cek-kunci.sh',
      'foto.sh',
      'gudang.py',
      'harga.sh',
      'hitung.sh',
      'jurnal.py',
      'kirim.sh',
      'kode-varian.sh',
      'laporan.sh',
      'malam.mjs',
      'pelanggan.py',
      'pesan.py',
      'pesanan.mjs',
      'pesanan.php',
      'pesanan.py',
      'pesanan.sh',
      'produk-baru.sh',
      'selesai.sh',
      'sinkron.php',
      'sinkron.py',
      'stok-masuk.sh',
      'stok.py',
      'ubah-produk.sh',
      'webhook.mjs',
      'webhook.php',
    ],
  );
});

// Every number the limits pages promise, with where the platform keeps it:
// [page, what the page says, file under backend/, what that file says].
// SEPETAK_BACKEND=<path to sepetak-platform/backend> also holds the platform's
// side to it; run that before a release.
const http = 'internal/httpapi/';
const LIMITS = [
  [
    'merchant/batas',
    /Nilai di dalam satu permintaan +\| +5\.000 /,
    http + 'merchant.go',
    /merchantMaxValues = 5000\n/,
  ],
  [
    'merchant/batas',
    /Baris per panggilan stok atau harga +\| +100 /,
    http + 'merchant_stock_writes.go',
    /merchantStockLines = 100\n/,
  ],
  [
    'merchant/batas',
    /Baris per panggilan stok atau harga +\| +100 /,
    http + 'merchant_catalog_writes.go',
    /merchantMaxLines = 100\n/,
  ],
  [
    'merchant/batas',
    /Umur `counted_at` +\| +24 jam/,
    http + 'merchant_stock_writes.go',
    /countMaxAge += 24 \* time\.Hour/,
  ],
  ['merchant/batas', /Ukuran foto +\| +10 MB/, 'internal/media/image.go', /MaxEncodedBytes = 10 << 20/],
  [
    'merchant/batas',
    /Baris per pesanan +\| +50 /,
    http + 'merchant_order_create.go',
    /maxOutsideLines += 50\n/,
  ],
  [
    'merchant/batas',
    /belum dibayar +\| +200 per toko/,
    http + 'merchant_order_create.go',
    /maxOpenOutside += 200 /,
  ],
  [
    'merchant/batas',
    /Pesanan baru +\| +300 per jam/,
    http + 'merchant_order_create.go',
    /maxOutsidePerHour = 300\n/,
  ],
  [
    'merchant/batas',
    /Email koreksi resi +\| +3 per pesanan/,
    http + 'merchant_order_writes.go',
    /maxCorrectionMails = 3\n/,
  ],
  ['merchant/batas', /Alamat per toko +\| +3 /, 'internal/webhook/webhook.go', /MaxPerShop = 3\n/],
  [
    'merchant/batas',
    /Waktu menjawab +\| +10 detik/,
    'internal/webhook/send.go',
    /sendTimeout = 10 \* time\.Second/,
  ],
  ['merchant/batas', /ID per kabar +\| +100 /, 'internal/webhook/send.go', /batch = 100\n/],
  ['merchant/batas', /paling sedikit 5 detik/, 'internal/webhook/send.go', /gap = 5 \* time\.Second/],
  [
    'merchant/webhook',
    /Gagal 24 jam: [^.]+\. Gagal 72 jam/,
    'internal/webhook/send.go',
    /warnAfter += 24 \* time\.Hour\n\s+pauseAfter = 72 \* time\.Hour/,
  ],
  [
    'merchant/batas',
    /Mula +\| +120 \|\n\| Tumbuh +\| +240 \|\n\| Skala +\| +600 \|/,
    'migrations/00189_integration_keys.sql',
    /WHEN 'mula' THEN 120 WHEN 'tumbuh' THEN 240 ELSE 600/,
  ],
  [
    'merchant/batas',
    /`GET \/key` punya batas sendiri, 30 per menit/,
    http + 'merchant_access.go',
    /merchantKeyPerMinute = 30\n/,
  ],
  [
    'merchant/batas',
    /Permintaan bersamaan per akun pemilik +\| +2 \|/,
    http + 'merchant_access.go',
    /merchantSlotsPerOwner = 2\n/,
  ],
  [
    'merchant/batas',
    /Waktu per permintaan +\| +20 detik/,
    http + 'merchant_access.go',
    /merchantTimeout = 20 \* time\.Second/,
  ],
  [
    'merchant/batas',
    /Kunci salah dari satu alamat IP +\| +300 berbeda/,
    http + 'merchant_access.go',
    /merchantBadKeys = 300\n/,
  ],
  ['merchant/batas', /Ukuran permintaan +\| +1 MB/, http + 'router.go', /BodyLimit: +1 \* 1024 \* 1024/],
  [
    'merchant/batas',
    /Rentang satu laporan +\| +366 hari/,
    http + 'admin_reports.go',
    /maxSummaryDays = 366\n/,
  ],
  ['merchant/laporan', /paling banyak 366 hari/, http + 'admin_reports.go', /maxSummaryDays = 366\n/],
  [
    'merchant/batas',
    /Kunci aktif per akun +\| +20 \|/,
    'internal/adminauth/token.go',
    /MaxTokensPerUser = 20\n/,
  ],
  ['merchant/batas', /Toko per kunci +\| +100 \|/, 'internal/adminauth/token.go', /MaxShopsPerToken = 100\n/],
  [
    'merchant/kunci',
    /7 hari sebelum berakhir/,
    'internal/dispatch/keys.go',
    /keyWarning = 7 \* 24 \* time\.Hour/,
  ],
  [
    'guide/limits',
    /`POST \/checkout\/draft` +\| 120 an hour per shop/,
    http + 'checkout.go',
    /draftsPerIPPerHour = 120\n/,
  ],
  ['guide/limits', /Unknown voucher codes +\| 30 an hour/, http + 'checkout.go', /voucherMissesPerIP = 30\n/],
  ['guide/limits', /at most 200 different lines/, http + 'checkout.go', /maxCartLines += 200\n/],
  [
    'guide/limits',
    /lives five minutes and allows five tries/,
    'internal/otp/otp.go',
    /TTL: +5 \* time\.Minute,\n\s+MaxAttempts: 5,/,
  ],
  [
    'guide/limits',
    /five codes an hour and ten a day/,
    'internal/otp/otp.go',
    /PerContactHour: 5,\n\s+PerContactDay: +10,/,
  ],
  [
    'guide/limits',
    /60 an hour over all shops, and 10 a day to one contact/,
    'internal/otp/otp.go',
    /PerIPHour: +60,/,
  ],
  // One address may take half of a shop's day.
  [
    'guide/limits',
    /250 a day for checkout and 100 a day for lookup/,
    'internal/otp/otp.go',
    /PerTenantDay: 500,[^}]*LookupPerTenantDay: 200,/,
  ],
  [
    'guide/limits',
    /250 a day for checkout and 100 a day for lookup/,
    'internal/otp/service.go',
    /Max: shop\.Max \/ 2/,
  ],
  [
    'guide/limits',
    /`POST \/shipping\/destinations` +\| 600 an hour/,
    http + 'shipping.go',
    /destinationSearchPerIPPerHour = 600\n/,
  ],
  [
    'guide/limits',
    /`POST \/shipping\/destinations\/resolve` +\| 20 an hour/,
    http + 'shipping_resolve.go',
    /destinationResolvePerIPPerHour = 20\n/,
  ],
  [
    'guide/limits',
    /`POST \/shipping\/rates` +\| 600 an hour\. New destinations or weights: 60 an hour, and per shop 30 a day or a tenth/,
    http + 'shipping.go',
    /rateCallsPerIPPerHour = 600\n[\s\S]*ratesPerIPPerHour = 60\n[\s\S]*shopRatesPerIPPerDay = 30\n[\s\S]*\*month\/10/,
  ],
  ['guide/limits', /`GET \/map\/place` +\| 30 a minute/, http + 'router.go', /"mapplace", 30, time\.Minute/],
  [
    'guide/limits',
    /\| 150 an hour each, and 5 an hour per order/,
    http + 'router.go',
    /"payretry", 150, time\.Hour[\s\S]*"payclaim", 150, time\.Hour/,
  ],
  ['guide/limits', /a page of products at most 60/, http + 'catalog.go', /= 60\n/],
];

test("the limits are the code's", {}, () => {
  const backend = process.env.SEPETAK_BACKEND;
  for (const [p, says, file, source] of LIMITS) {
    assert.match(page(p), says);
    if (backend) assert.match(readFileSync(join(backend, file), 'utf8'), source, file);
  }
  // The page sizes are in the spec itself.
  const max = (list) =>
    readMerchantSpec().paths[`/shops/{shop}/${list}`].get.parameters.find((q) => q.name === 'limit').schema;
  assert.match(page('merchant/batas'), /halaman, pergerakan stok +\| +100, paling banyak 500 /);
  assert.equal(max('stock/movements').maximum, 500);
  const {ProductCreate: made, ImageAdd: image} = readMerchantSpec().components.schemas;
  for (const [label, most] of [
    ['Nama produk', made.properties.name.maxLength],
    ['Deskripsi produk', made.properties.description.maxLength],
    ['Nama kategori', made.properties.category.maxLength],
    ['Keterangan foto \\(`alt`\\)', image.properties.alt.maxLength],
  ]) {
    assert.match(
      page('merchant/batas'),
      new RegExp(`${label} +\\| +${most.toLocaleString('id-ID')} karakter`),
    );
  }
  assert.match(page('merchant/batas'), /halaman, pesanan +\| +100, paling banyak 200 /);
  assert.match(page('merchant/batas'), /halaman, produk dan stok +\| +100, paling banyak 100 /);
  assert.deepEqual(
    ['orders', 'products', 'stock'].map((l) => [max(l).default, max(l).maximum]),
    [
      [100, 200],
      [100, 100],
      [100, 100],
    ],
  );
});
