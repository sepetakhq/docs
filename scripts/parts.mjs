// The merchant guide covers the whole API, and the site shows what the
// committed spec has. A page belongs to a part of the API; until the spec has
// that part's route, the page is left out, and so is every block written
//
//   <!-- part:stock|products -->   shown when the spec has one of them
//   <!-- part:!write -->           shown until it has any
//   <!-- /part -->
//
// So a release needs no edit here: the spec sync brings the routes, and the
// text appears. Webhooks have no route in the spec: they have a switch.
import {readMerchantSpec} from './specs.mjs';

const WEBHOOKS_LIVE = true;

export const PARTS = {
  stock: {page: 'ubah-stok', path: '/shops/{shop}/stock/adjustments'},
  products: {page: 'harga-produk', path: '/shops/{shop}/prices'},
  orders: {page: 'ubah-pesanan', path: '/shops/{shop}/orders/{id}/ship'},
  create: {page: 'buat-pesanan', path: '/shops/{shop}/orders/quote'},
  customers: {page: 'pelanggan', path: '/shops/{shop}/customers'},
  webhook: {page: 'webhook'},
};

export function released(spec = readMerchantSpec()) {
  const on = new Set(
    Object.keys(PARTS).filter((p) => (PARTS[p].path ? spec.paths[PARTS[p].path] : WEBHOOKS_LIVE)),
  );
  if (['stock', 'products', 'orders', 'create'].some((p) => on.has(p))) on.add('write');
  return on;
}

export const hiddenPages = (on = released()) =>
  Object.keys(PARTS)
    .filter((p) => !on.has(p))
    .map((p) => `merchant/${PARTS[p].page}`);

// A page's source without the blocks of parts that are not released.
export function publish(src, on = released()) {
  const shown = src.replace(/^<!-- part:([\w!|]+) -->\n([\s\S]*?)^<!-- \/part -->\n/gm, (_, names, body) => {
    const show = names.split('|').some((n) => (n.startsWith('!') ? !on.has(n.slice(1)) : on.has(n)));
    return show ? body : '';
  });
  // A list item in a block has blank lines around it, which would break the
  // list in pieces.
  return outsideCode(shown, (s) => s.replace(/^(- .*)\n\n+(?=- )/gm, '$1\n').replace(/\n{3,}/g, '\n\n'));
}

// Applies fn to the prose of a page and leaves its code blocks as they are.
export const outsideCode = (md, fn) =>
  md
    .split(/(^```[^\n]*\n[\s\S]*?^```$)/m)
    .map((s, i) => (i % 2 ? s : fn(s)))
    .join('');
