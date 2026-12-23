import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// Every tab of a product has the same menu: Ringkasan, Mulai, Panduan,
// Referensi. The headings are categories that do not fold; what folds is a
// group of guides, and only the one being read is open.
const heading = (label: string, items: object[]) => ({
  type: 'category' as const,
  label,
  collapsible: false,
  className: 'menuHeading',
  items: items as never,
});
const overview = (id: string) => ({type: 'doc' as const, id, label: 'Ringkasan'});
const page = (id: string) => ({type: 'doc' as const, id});
const pages = (dir: string, names: string) => names.split(' ').map((n) => page(`${dir}/${n}`));
const group = (label: string, dir: string, names: string) => ({
  type: 'category' as const,
  label,
  items: pages(dir, names),
});
// Each reference is Scalar's own page (docusaurus.config.ts).
const reference = (dir: string) => ({
  type: 'link' as const,
  label: 'Semua panggilan (English)',
  href: `/${dir}/api`,
});
// Shared by the three, so it opens in none of them.
const conventions = {type: 'link' as const, label: 'Konvensi', href: '/pos/conventions'};

const I = 'pos/integration';
const S = 'pos/storefront';
const A = 'pos/ai';

const sidebars: SidebarsConfig = {
  integration: [
    overview(`${I}/index`),
    heading('Mulai', pages(I, 'create-key first-call testing')),
    heading('Panduan', [
      group('Penjualan dan uang', I, 'sales webhooks reports journal bank-matching expenses'),
      group('Produk dan stok', I, 'products edit-products variants edit-stock recipes transfers purchases'),
      group('Pesanan', I, 'create-order outside-orders tables edit-order'),
      group('Pelanggan, kru, dan toko', I, 'customers points promotions attendance holidays'),
    ]),
    heading('Referensi', [
      reference(I),
      ...pages(I, 'errors limits versions'),
      conventions,
      page(`${I}/help`),
    ]),
  ],
  storefront: [
    overview(`${S}/index`),
    heading('Mulai', pages(S, 'access quickstart testing')),
    heading('Panduan', pages(S, 'products shipping checkout payments')),
    heading('Referensi', [reference(S), ...pages(S, 'errors limits versions changelog'), conventions]),
  ],
  ai: [
    overview(`${A}/index`),
    heading('Mulai', pages(A, 'connect')),
    heading('Panduan', pages(A, 'products')),
    heading('Referensi', [...pages(A, 'tools rules'), conventions]),
  ],
};

export default sidebars;
