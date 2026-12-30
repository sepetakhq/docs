import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {spawn, spawnSync} from 'node:child_process';
import {createHmac} from 'node:crypto';

import {render} from './changelog.mjs';
import {codesOf, fieldLines, llmsIndex, referenceMarkdown, toPlainMarkdown} from './postbuild.mjs';
import {DOCS, samples} from './samples.mjs';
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
  assert.match(md, /## 2026-09-09 \(terbaru\)\n\n- checkout draft requires a buyer phone/);
  assert.match(md, /## 2026-09-05\n\n- Versi pertama/);
  assert.match(md, /\[2026-09-09\]\(\/pos\/storefront\/api\)/);
  assert.match(md, /\[2026-09-05\]\(\/pos\/storefront\/api\)/);
  assert.match(md, /GENERATED/);
});

test('the English changelog has the same versions', () => {
  const md = render(['2026-09-09', '2026-09-05'], (v) => doc(v), 'en');
  assert.match(md, /## 2026-09-09 \(latest\)\n\n- The shape did not change/);
  assert.match(md, /## 2026-09-05\n\n- First version/);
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
    const mirror = toPlainMarkdown(src);
    for (const b of blocks(src)) assert.ok(mirror.includes(b), `${f}: ${b.slice(0, 60)}`);
    seen += blocks(src).length;
  }
  assert.ok(seen > 25);
  assert.match(
    toPlainMarkdown(page('pos/integration/webhooks')),
    /^import \{createServer\} from 'node:http';$/m,
  );
});

test('toPlainMarkdown points site links at the Markdown mirrors', () => {
  const md = toPlainMarkdown(
    '[A](/pos/storefront/access) [R](/pos/storefront/api) [H](/) [S](/pos/storefront/limits#codes) [L](pathname:///llms.txt) [X](https://x.test/a)\n',
  );
  assert.equal(
    md,
    '[A](https://docs.sepetak.com/pos/storefront/access.md) [R](https://docs.sepetak.com/pos/storefront/api/reference.md) ' +
      '[H](https://docs.sepetak.com/index.md) [S](https://docs.sepetak.com/pos/storefront/limits.md#codes) ' +
      '[L](https://docs.sepetak.com/llms.txt) [X](https://x.test/a)\n',
  );
});

test('an Indonesian page links to Indonesian mirrors, and to the one reference', () => {
  assert.equal(
    toPlainMarkdown('[A](/pos/storefront/access#x) [H](/) [R](/pos/integration/api)\n', '/id'),
    '[A](https://docs.sepetak.com/id/pos/storefront/access.md#x) [H](https://docs.sepetak.com/id/index.md) ' +
      '[R](https://docs.sepetak.com/pos/integration/api/reference.md)\n',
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

test('llms index keeps the three APIs apart, each with its rules', () => {
  const routes = [
    {permalink: '/', title: 'Home', description: 'Start here.'},
    {permalink: '/pos/storefront', title: 'API Toko Online', description: ''},
    {permalink: '/pos/storefront/access', title: 'Access', description: 'No key.'},
    {permalink: '/pos/integration', title: 'API Integrasi', description: ''},
    {permalink: '/pos/integration/create-key', title: 'Buat kunci', description: ''},
    {permalink: '/pos/ai', title: 'MCP', description: ''},
    {permalink: '/pos/ai/tools', title: 'Alat', description: ''},
    {permalink: '/pos/conventions', title: 'Konvensi', description: ''},
  ].map(({permalink: path, ...r}) => ({...r, path, md: `${path === '/' ? '/index' : path}.md`}));
  assert.match(llmsIndex(routes, '2026-09-09'), /in Indonesian: https:\/\/docs\.sepetak\.com\/id\/llms\.txt/);
  assert.match(llmsIndex(routes, '2026-09-09', 'id'), /sepetak\.com\/id\/pos\/integration\/llms-full\.txt/);
  const [, merchant, storefront, mcp, other] = llmsIndex(routes, '2026-09-09').split('\n## ');
  assert.match(merchant, /\(https:\/\/docs\.sepetak\.com\/pos\/integration\.md\)\n- \[Buat kunci\]/);
  assert.match(merchant, /environment variable/);
  assert.match(merchant, /api\.sepetak\.com\/merchant\/v1\/openapi\.json/);
  assert.match(storefront, /X-API-Version: 2026-09-09/);
  assert.match(storefront, /storefront\.md\)\n- \[Access\][^\n]*: No key\./);
  assert.match(mcp, /pos\/ai\.md\)\n- \[Alat\]/);
  assert.match(other, /^Other\n\n- \[Home\][^\n]*: Start here\.\n- \[Konvensi\]/);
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

const merchantPages = readdirSync(new URL('../docs/pos/integration/', import.meta.url)).map((f) =>
  f.slice(0, -3),
);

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

test('paths and fields of the merchant guide are in the spec', () => {
  const spec = readMerchantSpec();
  const text = merchantPages.map((p) => page(`pos/integration/${p}`)).join('\n');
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
  // shop_id: the webhook's own body.
  const known = new Set([...names, 'shop_id']);
  const words = [...text.matchAll(/`([^`\n]+)`/g)].flatMap(
    (m) => m[1].match(/\b[a-z]+(?:_[a-z]+)+\b/g) ?? [],
  );
  assert.ok(words.length > 60);
  for (const w of words) assert.ok(known.has(w), `\`${w}\` is not in the spec`);
});

test('every operation is named in a guide', () => {
  const text = merchantPages.map((p) => page(`pos/integration/${p}`)).join('\n');
  const missing = Object.entries(readMerchantSpec().paths).flatMap(([path, item]) =>
    Object.keys(item)
      .map((method) => `\`${method.toUpperCase()} ${path}\``)
      .filter((name) => !text.includes(name)),
  );
  assert.deepEqual(missing, []);
});

test('the errors page lists exactly the codes of the merchant spec', () => {
  const spec = readMerchantSpec();
  assert.deepEqual([...codesIn(page('pos/integration/errors'))].sort(), [...errorsOf(spec)].sort());
  for (const p of merchantPages)
    for (const c of codesIn(page(`pos/integration/${p}`))) assert.ok(errorsOf(spec).has(c), `${p}: ${c}`);
});

test('every operation says what it does, its errors and an example', () => {
  for (const spec of [readMerchantSpec(), ...specVersions().map((v) => readSpec(v))]) {
    for (const [path, item] of Object.entries(spec.paths)) {
      for (const [method, op] of Object.entries(item)) {
        const name = `${spec.info.version} ${method.toUpperCase()} ${path}`;
        assert.ok(op.summary && op.description, `${name}: no description`);
        const example = (c) => !c || c.example !== undefined || Object.keys(c.examples ?? {}).length > 0;
        assert.ok(example(op.requestBody?.content?.['application/json']), `${name}: no request example`);
        for (const [status, res] of Object.entries(op.responses)) {
          if (/^2/.test(status))
            assert.ok(example(res.content?.['application/json']), `${name}: no ${status} example`);
          else if (/^[45]/.test(status))
            assert.ok(codesOf(res.description).length, `${name}: ${status} no code`);
        }
      }
    }
  }
});

const backend = process.env.SEPETAK_BACKEND;

test('every MCP tool of the code is on the tools page, and no other', {skip: !backend}, () => {
  const dir = join(backend ?? '', 'internal/mcpserver');
  const code = readdirSync(dir)
    .filter((f) => f.endsWith('.go') && !f.endsWith('_test.go'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n');
  // add(r, reads, "list_orders", ...); destroys is the mark in the docs.
  const kinds = new Map(
    [...code.matchAll(/\b(reads|writes|destroys), "([a-z_]+)"/g)].map((m) => [m[2], m[1]]),
  );
  for (const t of ['list_shops', 'get_business_summary']) kinds.set(t, 'reads'); // these span the shops
  assert.ok(kinds.size > 70);
  const label = {reads: 'Baca', writes: 'Ubah', destroys: 'Ubah\u00a0⚠', photo: 'Ubah'};
  // Opening the photo box changes nothing, but it is offered only with write access.
  kinds.set('open_photo_box', 'photo');
  // Closed on the live server (SHOP_PIXEL=false): no shop is offered it yet.
  kinds.delete('get_meta_pixel');
  const listed = new Map();
  for (const row of page('pos/ai/tools').matchAll(/^\| (`.*?) +\| .* \| ([^|]+?) +\|$/gm))
    for (const [, tool] of row[1].matchAll(/`([a-z_]+)`/g)) listed.set(tool, row[2]);
  assert.deepEqual([...listed].sort(), [...kinds].map(([tool, kind]) => [tool, label[kind]]).sort());
});

test('an address that was ever public still opens', () => {
  const redirects = new Map(
    readFileSync(new URL('../static/_redirects', import.meta.url), 'utf8')
      .trim()
      .split('\n')
      .map((l) => l.split(' ')),
  );
  // Cloudflare's rule: the first line that matches, `*` for the rest.
  const follow = (path) => {
    for (const [from, to] of redirects)
      if (from === path || (from.endsWith('*') && path.startsWith(from.slice(0, -1))))
        return to.replace(':splat', path.slice(from.length - 1));
    return path;
  };
  const opens = (path) => {
    // /id is the Indonesian twin of the same page.
    const route = path.replace(/^\/id\//, '/').replace(/\/reference\.md$|\.md$/, '');
    return (
      /^\/pos\/(integration|storefront)\/api$/.test(route) ||
      ['.md', '/index.md'].some((end) => existsSync(new URL(`../docs${route}${end}`, import.meta.url)))
    );
  };
  const old = ['access', 'quickstart', 'checkout', 'payments', 'errors', 'limits', 'versions', 'mcp'];
  for (const path of ['/index', '/changelog', '/api', '/merchant', ...old.map((p) => `/guide/${p}`)]) {
    assert.ok(opens(follow(path)), path);
    if (path !== '/index') assert.equal(follow(`${path}.md`), `${follow(path)}.md`);
  }
  assert.ok(opens(follow('/api/reference.md')));
  for (const [from] of redirects) assert.ok(!opens(from), `${from} is a page; the redirect hides it`);
});

test('the errors page lists every code a line can be refused with', () => {
  const doc = JSON.stringify(readMerchantSpec()).match(/`invalid_lines`: ([^"]*?)More may be added/)[1];
  const codes = [...doc.matchAll(/`([a-z]+_[a-z_]+)`(?= \(|,)/g)].map((m) => m[1]);
  assert.ok(codes.length >= 9);
  for (const c of codes) assert.match(page('pos/integration/errors'), new RegExp('`' + c + '`'));
});

// --- the webhook receivers --------------------------------------------------

const VECTOR = {
  secret: 'whsec_AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=',
  id: 'msg_5b0c6c1e-8f0b-4f0e-a7b1-0a2f6a0f9a11',
  at: 1797754531,
  body: page('pos/integration/webhooks').match(/^\{"type":"orders\.changed".*$/m)[0],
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
    assert.ok(page('pos/integration/webhooks').includes(v));
});

const hasPHP = spawnSync('php', ['-v']).status === 0;
const receivers = [
  ['webhook.mjs', (port) => ['node', ['webhook.mjs'], {PORT: port}], false],
  ['webhook.php', (port) => ['php', ['-S', `127.0.0.1:${port}`, 'webhook.php'], {}], !hasPHP && 'no php'],
];
const words = {id: {sah: 'sah', flag: 'perlu-sinkron'}, en: {sah: 'valid', flag: 'needs-sync'}};
for (const [n, [file, run, skip, locale]] of ['id', 'en']
  .flatMap((l) => receivers.map((r) => [...r, l]))
  .entries()) {
  const {sah, flag} = words[locale];
  test(`${file} (${locale}) takes the vector, and answers real requests`, {skip}, async () => {
    const dir = mkdtempSync(join(tmpdir(), 'webhook-'));
    writeFileSync(join(dir, file), samples(locale).find((s) => s.name === file).code);
    const {secret, id, at, body, signature} = VECTOR;
    writeFileSync(join(dir, 'v.json'), JSON.stringify([secret, id, String(at), body, signature, at]));
    const vector = file.endsWith('php')
      ? [
          'php',
          ['-r', `require "webhook.php"; var_export(${sah}(...json_decode(file_get_contents("v.json"))));`],
        ]
      : [
          'node',
          [
            '--input-type=module',
            '-e',
            `import {${sah}} from "./webhook.mjs"; import {readFileSync} from "node:fs"; console.log(${sah}(...JSON.parse(readFileSync("v.json"))))`,
          ],
        ];
    assert.equal(spawnSync(...vector, {cwd: dir, encoding: 'utf8'}).stdout.trim(), 'true');

    const port = String(20000 + (process.pid % 20000) + n);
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
      assert.equal(readFileSync(join(dir, flag), 'utf8'), 'orders.changed');
    } finally {
      server.kill();
    }
  });
}

// --- the English pages against the Indonesian ones --------------------------

const list = (dir) =>
  readdirSync(dir, {recursive: true})
    .filter((f) => f.endsWith('.md'))
    .sort();
const bag = (all) => [...all].sort();
// `5.000` and `5,000`, `1,25` and `1.25`: the digits are what must agree.
const numbers = (s) => bag([...s.matchAll(/\d[\d.,:/-]*/g)].map((m) => m[0].replace(/\D/g, '')));
const split = (md) => {
  const parts = md.split(/^( *```[^\n]*\n[\s\S]*?^ *```)$/m);
  return {prose: parts.filter((_, i) => i % 2 === 0).join('\n'), code: parts.filter((_, i) => i % 2)};
};
const specWords = (() => {
  const names = new Set();
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    Object.keys(v.properties ?? {}).forEach((k) => names.add(k));
    [v.enum ?? [], v['x-extensible-enum'] ?? []].flat().forEach((k) => names.add(String(k)));
    if (v.in) names.add(v.name);
    Object.values(v).forEach(walk);
  };
  [readMerchantSpec(), ...specVersions().map((v) => readSpec(v))].forEach(walk);
  return names;
})();
// The shape of a page's prose: what each line is, not what it says.
const outline = (prose) =>
  prose
    .split('\n')
    .filter((l) => l.trim())
    .map((l) =>
      /^#+ /.test(l)
        ? l.match(/^#+/)[0]
        : /^\s*\|/.test(l)
          ? `row of ${l.replace(/\\\|/g, '').split('|').length}`
          : /^\s*(-|\d+\.) /.test(l)
            ? 'item'
            : /^<|^import /.test(l)
              ? l.replace(/ text=".*"/, '')
              : 'text',
    );
// A program with its names, words and comments taken out.
const COMMENT = {py: /#.*/, sh: /(^|\s)#.*/, php: /(^|\s)\/\/.*/, js: /(^|\s)\/\/.*/};
const program = (code) => {
  const lang = code
    .match(/^ *```(\w*)/)[1]
    .replace('python', 'py')
    .replace(/^(mjs|javascript|ts)$/, 'js');
  const lines = code.split('\n').slice(1, -1);
  return {
    lang: code.match(/^ *```(\w*)/)[1],
    lines: lines.length,
    api: bag(
      [...lines.join('\n').matchAll(/(["'])(\w+)\1|\b[a-z]+(?:_[a-z]+)+\b/g)]
        .map((m) => m[2] ?? m[0])
        .filter((w) => specWords.has(w)),
    ),
    signs: lines.map((l) =>
      (COMMENT[lang] ? l.replace(COMMENT[lang], '') : l)
        .replace(/'[^']*'|"[^"]*"/g, 'S')
        .replaceAll('/id/llms.txt', '/llms.txt')
        .replace(/[\p{L}\d_-]+/gu, 'w')
        .replace(/\s+/g, '')
        .replace(/w+/g, 'w'),
    ),
  };
};

test('every page has its twin in English', () => {
  assert.deepEqual(list(DOCS.en), list(DOCS.id));
});

for (const f of list(DOCS.en).filter((n) => existsSync(join(DOCS.id, n)))) {
  test(`English ${f} says what the Indonesian page says`, () => {
    const [id, en] = [DOCS.id, DOCS.en].map((d) => split(readFileSync(join(d, f), 'utf8')));
    assert.deepEqual(outline(en.prose), outline(id.prose), 'outline');
    // Spans that are API language; a placeholder in words may be translated.
    const spans = (s) =>
      bag(
        [...s.matchAll(/`([^`\n]+)`/g)]
          .map((m) => m[1])
          .filter((c) => specWords.has(c) || /^[45]\d\d |^[A-Z]+ \/|^\/|^[A-Z][\w]*-/.test(c)),
      );
    assert.deepEqual(spans(en.prose), spans(id.prose), 'code spans');
    const links = (s) => bag([...s.matchAll(/\]\(([^)#\s]*)/g)].map((m) => m[1]));
    assert.deepEqual(links(en.prose), links(id.prose), 'links');
    assert.deepEqual(numbers(en.prose), numbers(id.prose), 'numbers');
    assert.equal(en.code.length, id.code.length, 'code blocks');
    en.code.forEach((c, i) => {
      const [{api, ...twin}, {api: wanted, ...source}] = [program(c), program(id.code[i])];
      assert.deepEqual(twin, source, c.split('\n')[0]);
      // An English variable may be an API word too, so more is fine; fewer is a renamed field.
      for (const w of api) if (wanted.includes(w)) wanted.splice(wanted.indexOf(w), 1);
      assert.deepEqual(wanted, [], c.split('\n')[0]);
    });
  });
}

test('the storefront errors page lists every code of the current spec, and no other', () => {
  const spec = errorsOf(readSpec(specVersions()[0]));
  const listed = codesIn(page('pos/storefront/errors'));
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
      'absensi.py',
      'ambil-nanti.py',
      'batal.sh',
      'cek-kunci.sh',
      'cek-voucher.sh',
      'foto.sh',
      'gofood.py',
      'gudang.py',
      'harga.sh',
      'hitung.sh',
      'jurnal.py',
      'kemarin.py',
      'kirim.sh',
      'kode-varian.sh',
      'laporan.sh',
      'libur.py',
      'malam.mjs',
      'meja.py',
      'pelanggan.py',
      'pembelian.py',
      'pesan.py',
      'pesanan.mjs',
      'pesanan.php',
      'pesanan.py',
      'pesanan.sh',
      'poin.py',
      'produk-baru.sh',
      'produksi.py',
      'reservasi.py',
      'saldo.py',
      'selesai.sh',
      'sinkron.php',
      'sinkron.py',
      'stok-masuk.sh',
      'stok.py',
      'tagihan.py',
      'topping.py',
      'transfer-masuk.py',
      'transfer.py',
      'ubah-produk.sh',
      'varian-baru.sh',
      'voucher-baru.sh',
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
    'pos/integration/limits',
    /Nilai di dalam satu permintaan +\| +5\.000 /,
    http + 'merchant.go',
    /merchantMaxValues = 5000\n/,
  ],
  [
    'pos/integration/limits',
    /Baris per panggilan stok atau harga +\| +100 /,
    http + 'merchant_stock_writes.go',
    /merchantStockLines = 100\n/,
  ],
  [
    'pos/integration/limits',
    /Baris per panggilan stok atau harga +\| +100 /,
    http + 'merchant_catalog_writes.go',
    /merchantMaxLines = 100\n/,
  ],
  [
    'pos/integration/limits',
    /Umur `counted_at` +\| +24 jam/,
    http + 'merchant_stock_writes.go',
    /countMaxAge += 24 \* time\.Hour/,
  ],
  [
    'pos/integration/limits',
    /Ukuran foto +\| +10 MB/,
    'internal/media/image.go',
    /MaxEncodedBytes = 10 << 20/,
  ],
  [
    'pos/integration/limits',
    /Baris per pesanan +\| +50 /,
    http + 'merchant_order_create.go',
    /maxOutsideLines += 50\n/,
  ],
  [
    'pos/integration/limits',
    /belum dibayar +\| +200 per toko/,
    http + 'merchant_order_create.go',
    /maxOpenOutside += 200 /,
  ],
  [
    'pos/integration/limits',
    /Pesanan baru +\| +300 per jam per outlet/,
    http + 'merchant_order_create.go',
    /maxOutsidePerHour = 300\n/,
  ],
  [
    'pos/integration/limits',
    /Email koreksi resi +\| +3 per pesanan/,
    http + 'merchant_order_writes.go',
    /maxCorrectionMails = 3\n/,
  ],
  ['pos/integration/limits', /Alamat per toko +\| +3 /, 'internal/webhook/webhook.go', /MaxPerShop = 3\n/],
  [
    'pos/integration/limits',
    /Waktu menjawab +\| +10 detik/,
    'internal/webhook/send.go',
    /sendTimeout = 10 \* time\.Second/,
  ],
  ['pos/integration/limits', /ID per kabar +\| +100 /, 'internal/webhook/send.go', /batch = 100\n/],
  ['pos/integration/limits', /paling sedikit 5 detik/, 'internal/webhook/send.go', /gap = 5 \* time\.Second/],
  [
    'pos/integration/webhooks',
    /Gagal 24 jam: [^.]+\. Gagal 72 jam/,
    'internal/webhook/send.go',
    /warnAfter += 24 \* time\.Hour\n\s+pauseAfter = 72 \* time\.Hour/,
  ],
  [
    'pos/integration/limits',
    /Gratis +\| +30 \|\n\| Mula +\| +120 \|\n\| Tumbuh +\| +240 \|\n\| Skala +\| +600 \|/,
    'migrations/*_integration_keys.sql',
    /slug = 'gratis' THEN 30\n\s+WHEN slug = 'mula' THEN 120 WHEN slug = 'tumbuh' THEN 240 ELSE 600/,
  ],
  [
    'pos/integration/limits',
    /`GET \/key` punya batas sendiri, 30 per menit/,
    http + 'merchant_access.go',
    /merchantKeyPerMinute = 30\n/,
  ],
  [
    'pos/integration/limits',
    /Permintaan bersamaan per akun pemilik +\| +2 \|/,
    http + 'merchant_access.go',
    /merchantSlotsPerOwner = 2\n/,
  ],
  [
    'pos/integration/limits',
    /Waktu per permintaan +\| +20 detik/,
    http + 'merchant_access.go',
    /merchantTimeout = 20 \* time\.Second/,
  ],
  [
    'pos/integration/limits',
    /Kunci salah dari satu alamat IP +\| +300 berbeda/,
    http + 'merchant_access.go',
    /merchantBadKeys = 300\n/,
  ],
  [
    'pos/integration/limits',
    /Ukuran permintaan +\| +1 MB/,
    http + 'router.go',
    /BodyLimit: +1 \* 1024 \* 1024/,
  ],
  [
    'pos/integration/limits',
    /Rentang satu laporan +\| +366 hari/,
    http + 'admin_reports.go',
    /maxSummaryDays = 366\n/,
  ],
  ['pos/integration/reports', /paling banyak 366 hari/, http + 'admin_reports.go', /maxSummaryDays = 366\n/],
  [
    'pos/integration/limits',
    /Kunci aktif per akun +\| +20 \|/,
    'internal/adminauth/token.go',
    /MaxTokensPerUser = 20\n/,
  ],
  [
    'pos/integration/limits',
    /Toko per kunci +\| +100 \|/,
    'internal/adminauth/token.go',
    /MaxShopsPerToken = 100\n/,
  ],
  [
    'pos/integration/limits',
    /absensi dan jadwal +\| +31 hari/,
    http + 'merchant_staff.go',
    /maxCrewDays = 31\n/,
  ],
  ['pos/integration/attendance', /paling banyak 31 hari/, http + 'merchant_staff.go', /maxCrewDays = 31\n/],
  [
    'pos/integration/limits',
    /Baris absensi atau jadwal per panggilan +\| +10\.000 /,
    http + 'merchant_staff.go',
    /maxCrewRows = 10_000\n/,
  ],
  [
    'pos/integration/limits',
    /Baris laporan produk dan koreksi +\| +5\.000 /,
    http + 'merchant_reports.go',
    /merchantReportRows = 5000\n/,
  ],
  [
    'pos/integration/limits',
    /Promosi dan voucher yang belum diarsipkan +\| +200 per toko/,
    http + 'merchant_promotions.go',
    /maxAPIPromotions = 200\n/,
  ],
  [
    'pos/integration/promotions',
    /Paling banyak 200 promosi/,
    http + 'merchant_promotions.go',
    /maxAPIPromotions = 200\n/,
  ],
  [
    'pos/integration/limits',
    /`holiday` +\| 120 kali per jam/,
    http + 'merchant_settings.go',
    /merchantHolidaysPerHour = 120\n/,
  ],
  [
    'pos/integration/limits',
    /Kode voucher yang salah +\| +500 per jam/,
    http + 'checkout.go',
    /voucherTriesPerTenant = 500\n/,
  ],
  [
    'pos/integration/limits',
    /`reservations_hour` +\| 300 reservasi/,
    http + 'merchant_order_create.go',
    /maxOutsidePerHour += 300\n/,
  ],
  [
    'pos/integration/limits',
    /Foto dari link +\| +120 per jam/,
    http + 'merchant_photos.go',
    /merchantFetchesPerHour = 120\n/,
  ],
  [
    'pos/integration/create-key',
    /7 hari sebelum berakhir/,
    'internal/dispatch/keys.go',
    /keyWarning = 7 \* 24 \* time\.Hour/,
  ],
  [
    'pos/storefront/limits',
    /`POST \/checkout\/draft` +\| 120 per jam di tiap toko/,
    http + 'checkout.go',
    /draftsPerIPPerHour = 120\n/,
  ],
  [
    'pos/storefront/limits',
    /Kode voucher yang salah +\| 30 per jam/,
    http + 'checkout.go',
    /voucherMissesPerIP = 30\n/,
  ],
  ['pos/storefront/limits', /paling banyak 200 baris berbeda/, http + 'checkout.go', /maxCartLines += 200\n/],
  [
    'pos/storefront/limits',
    /berlaku lima menit dan bisa dicoba lima kali/,
    'internal/otp/otp.go',
    /TTL: +5 \* time\.Minute,\n\s+MaxAttempts: 5,/,
  ],
  [
    'pos/storefront/limits',
    /lima kode per jam dan sepuluh per hari/,
    'internal/otp/otp.go',
    /PerContactHour: 5,\n\s+PerContactDay: +10,/,
  ],
  [
    'pos/storefront/limits',
    /60 per jam di semua toko, dan 10 per hari ke satu kontak/,
    'internal/otp/otp.go',
    /PerIPHour: +60,/,
  ],
  // One address may take half of a shop's day.
  [
    'pos/storefront/limits',
    /250 per hari untuk checkout dan 100 per hari untuk mencari pesanan/,
    'internal/otp/otp.go',
    /PerTenantDay: 500,[^}]*LookupPerTenantDay: 200,/,
  ],
  [
    'pos/storefront/limits',
    /250 per hari untuk checkout dan 100 per hari untuk mencari pesanan/,
    'internal/otp/service.go',
    /Max: shop\.Max \/ 2/,
  ],
  [
    'pos/storefront/limits',
    /`POST \/shipping\/destinations` +\| 600 per jam/,
    http + 'shipping.go',
    /destinationSearchPerIPPerHour = 600\n/,
  ],
  [
    'pos/storefront/limits',
    /`POST \/shipping\/destinations\/resolve` +\| 20 per jam/,
    http + 'shipping_resolve.go',
    /destinationResolvePerIPPerHour = 20\n/,
  ],
  [
    'pos/storefront/limits',
    /`POST \/shipping\/rates` +\| 600 per jam\. Tujuan atau berat baru: 60 per jam, dan di tiap toko 30 per hari atau sepersepuluh/,
    http + 'shipping.go',
    /rateCallsPerIPPerHour = 600\n[\s\S]*ratesPerIPPerHour = 60\n[\s\S]*shopRatesPerIPPerDay = 30\n[\s\S]*\*month\/10/,
  ],
  [
    'pos/storefront/limits',
    /`GET \/map\/place` +\| 30 per menit/,
    http + 'router.go',
    /"mapplace", 30, time\.Minute/,
  ],
  [
    'pos/storefront/limits',
    /\| Masing-masing 150 per jam, dan 5 per jam/,
    http + 'router.go',
    /"payretry", 150, time\.Hour[\s\S]*"payclaim", 150, time\.Hour/,
  ],
  ['pos/storefront/limits', /satu halaman produk paling banyak 60/, http + 'catalog.go', /= 60\n/],
];

// A migration is named without its number, which changes when main moves.
const source = (file) => {
  const [dir, name] = file.split('/*');
  if (!name) return readFileSync(join(backend, file), 'utf8');
  return readFileSync(
    join(
      backend,
      dir,
      readdirSync(join(backend, dir)).find((f) => f.endsWith(name)),
    ),
    'utf8',
  );
};

test("the limits are the code's", () => {
  for (const [p, says, file, wanted] of LIMITS) {
    assert.match(page(p), says);
    if (backend) assert.match(source(file), wanted, file);
  }
  // The page sizes are in the spec itself.
  const max = (list) =>
    readMerchantSpec().paths[`/shops/{shop}/${list}`].get.parameters.find((q) => q.name === 'limit').schema;
  assert.match(page('pos/integration/limits'), /halaman, pergerakan stok +\| +100, paling banyak 500 /);
  assert.equal(max('stock/movements').maximum, 500);
  const {ProductCreate: made, ImageAdd: image} = readMerchantSpec().components.schemas;
  for (const [label, most] of [
    ['Nama produk', made.properties.name.maxLength],
    ['Deskripsi produk', made.properties.description.maxLength],
    ['Nama kategori', made.properties.category.maxLength],
    ['Keterangan foto \\(`alt`\\)', image.properties.alt.maxLength],
  ]) {
    assert.match(
      page('pos/integration/limits'),
      new RegExp(`${label} +\\| +${most.toLocaleString('id-ID')} karakter`),
    );
  }
  for (const list of [
    'customers',
    'expenses',
    'transfers',
    'suppliers',
    'purchase-orders',
    'reservations',
    'promotions',
    'withdrawals',
    'cash-shifts',
    'balance/entries',
  ])
    assert.equal(max(list).maximum, 200, list);
  assert.match(page('pos/integration/limits'), /halaman, daftar lain +\| +100, paling banyak 200 /);
  assert.match(page('pos/integration/limits'), /halaman, pesanan +\| +100, paling banyak 200 /);
  assert.match(page('pos/integration/limits'), /halaman, produk dan stok +\| +100, paling banyak 100 /);
  assert.deepEqual(
    ['orders', 'products', 'stock'].map((l) => [max(l).default, max(l).maximum]),
    [
      [100, 200],
      [100, 100],
      [100, 100],
    ],
  );
});
