import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const conventions = {type: 'link' as const, label: 'Konvensi', href: '/konvensi'};

// One sidebar per API, in reading order. The home page and /konvensi belong to
// all three, so to none. Each reference is Scalar's own page
// (docusaurus.config.ts) and carries its own navigation.
const sidebars: SidebarsConfig = {
  merchant: [
    'merchant/index',
    'merchant/kunci',
    'merchant/mulai',
    {
      type: 'category',
      label: 'Membaca data',
      collapsed: false,
      items: [
        'merchant/penjualan',
        'merchant/jurnal',
        'merchant/produk-stok',
        'merchant/pelanggan',
        'merchant/laporan',
        'merchant/webhook',
      ],
    },
    {
      type: 'category',
      label: 'Mengubah data',
      collapsed: false,
      items: [
        'merchant/harga-produk',
        'merchant/ubah-stok',
        'merchant/buat-pesanan',
        'merchant/ubah-pesanan',
      ],
    },
    {
      type: 'category',
      label: 'Sebelum dipakai',
      collapsed: false,
      items: [
        'merchant/kesalahan',
        'merchant/batas',
        'merchant/uji-coba',
        'merchant/versi',
        'merchant/bantuan',
      ],
    },
    conventions,
    {type: 'link', label: 'Referensi (English)', href: '/merchant/api'},
  ],
  storefront: [
    'guide/index',
    'guide/access',
    'guide/quickstart',
    {
      type: 'category',
      label: 'Membuat toko',
      collapsed: false,
      items: ['guide/products', 'guide/shipping', 'guide/checkout', 'guide/payments'],
    },
    {
      type: 'category',
      label: 'Sebelum dipakai',
      collapsed: false,
      items: ['guide/testing', 'guide/errors', 'guide/limits', 'guide/versions', 'changelog'],
    },
    conventions,
    {type: 'link', label: 'Referensi (English)', href: '/api'},
  ],
  mcp: ['mcp/index', 'mcp/produk', 'mcp/alat', 'mcp/aturan', conventions],
};

export default sidebars;
