#!/usr/bin/env node
// Runs the code in docs/pos/integration: every fenced block with a title is a whole
// program. Needs a server with a key, so it is not part of CI:
//
//   SEPETAK_API=http://localhost:8090/merchant/v1 SEPETAK_KEY=sak_... npm run samples
//
// DOCS=en runs the English pages' programs instead, on a database of their own.
//
// Needs php, python3 (with requests), jq and sh. The key needs every right, and
// the shop Kasir, Layar Pesanan, Ambil nanti, Link bayar, Meja, Reservasi, Resep
// and Absensi, plus Poin and a second outlet to see poin.py and transfer.py do
// more than say so. The samples make products, orders, a booking and a holiday
// a month ahead, ship a paid order, and cancel their own. Use a fresh local
// database. Add names to run only those. The webhook receivers
// need no shop: scripts.test.mjs runs them.
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const LIVE_API = 'https://api.sepetak.com/merchant/v1';
export const DOCS = {
  id: new URL('../docs/', import.meta.url).pathname,
  en: new URL('../i18n/en/docusaurus-plugin-content-docs/current/', import.meta.url).pathname,
};
// The smallest photo there is.
const JPEG =
  '/9j/4AAQSkZJRgABAQEAYABgAAD//gA7Q1JFQVRPUjogZ2QtanBlZyB2MS4wICh1c2luZyBJSkcgSlBFRyB2ODApLCBxdWFsaXR5ID0gNDAK/9sAQwAUDg8SDw0UEhASFxUUGB4yIR4cHB49LC4kMklATEtHQEZFUFpzYlBVbVZFRmSIZW13e4GCgU5gjZeMfZZzfoF8/9sAQwEVFxceGh47ISE7fFNGU3x8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8/8AAEQgAIAAgAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8Az6KKK5TpCiiigAooooAKKKKAP//Z';
const RUN = {sh: 'sh', php: 'php', mjs: 'node', py: 'python3'};

const position = (md) => Number(md.match(/^sidebar_position: (\d+)$/m)[1]);

export function samples(locale = 'id') {
  const dir = join(DOCS[locale], 'pos/integration');
  return (
    readdirSync(dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => readFileSync(join(dir, f), 'utf8'))
      // In reading order: a later page uses what an earlier one made.
      .sort((a, b) => position(a) - position(b))
      .flatMap((md) => [...md.matchAll(/^```\w+ title="([^"]+)"\n([\s\S]*?)^```$/gm)])
      .map(([, name, code]) => ({name, code}))
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {SEPETAK_API: api = LIVE_API, SEPETAK_KEY: key} = process.env;
  if (!key) throw new Error('set SEPETAK_KEY');
  const get = async (path) => {
    const r = await fetch(api + path, {headers: {Authorization: `Bearer ${key}`}});
    if (r.status === 429) {
      // So many programs in a row reach the shop's limit per minute.
      await new Promise((go) => setTimeout(go, 1000 * Number(r.headers.get('retry-after') ?? 5)));
      return get(path);
    }
    if (!r.ok) throw new Error(`GET ${path}: ${r.status} ${await r.text()}`);
    return r.json();
  };
  const shop = (await get('/key')).shops[0].id;
  // What the pages write as variables, looked up before each program.
  const variables = async () => {
    const orders = (await get(`/shops/${shop}/orders?limit=200`)).data;
    const products = (await get(`/shops/${shop}/products`)).data;
    return {
      SEPETAK_SHOP: shop,
      SEPETAK_OUTLET: (await get(`/shops/${shop}/outlets`)).data.find((o) => o.active).id,
      SEPETAK_PRODUCT: products.find((p) => p.name === 'Kopi Susu Gula Aren')?.id ?? '',
      SEPETAK_VARIANT: products.find((p) => p.name === 'Kopi Susu Gula Aren')?.variants[0].id ?? '',
      SEPETAK_ORDER: (
        orders.find((o) => o.shipping?.awb === 'JNE0012345678') ??
        orders.find((o) => o.status === 'processing' && o.fulfilment === 'ship')
      )?.id,
      SEPETAK_UNPAID: orders.find((o) => o.external_id?.startsWith('wabot-'))?.id,
    };
  };
  const dir = process.env.SAMPLES_DIR ?? mkdtempSync(join(tmpdir(), 'samples-'));
  const all = samples(process.env.DOCS).filter((s) => !s.name.startsWith('webhook.'));
  for (const s of all) writeFileSync(join(dir, s.name), s.code.replaceAll(LIVE_API, api));
  const only = process.argv.slice(2);
  for (const photo of ['kopi.jpg', 'coffee.jpg'])
    writeFileSync(join(dir, photo), Buffer.from(JPEG, 'base64'));
  let failed = 0;
  for (const {name} of all.filter((s) => only.length === 0 || only.includes(s.name))) {
    const env = {...process.env, ...(await variables())};
    const r = spawnSync(RUN[name.split('.').pop()], [name], {cwd: dir, env, encoding: 'utf8'});
    // curl exits 0 on a refusal, so its answer is read too.
    const ok = r.status === 0 && !r.stdout.startsWith('{"error"');
    if (!ok) failed++;
    console.log(`\n=== ${name}: ${ok ? 'ok' : 'FAILED'}\n${r.stdout.slice(0, 4000)}${r.stderr}`);
  }
  console.log(`\n${failed ? `${failed} failed` : 'all ran'} in ${dir}`);
  process.exit(failed ? 1 : 0);
}
