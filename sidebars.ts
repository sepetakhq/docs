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
    {type: 'link', label: 'Daftar semua panggilan (English)', href: '/merchant/api'},
    {
      type: 'category',
      label: 'Penjualan dan uang',
      collapsed: false,
      items: [
        'merchant/penjualan',
        'merchant/webhook',
        'merchant/laporan',
        'merchant/jurnal',
        'merchant/cocokkan-uang',
        'merchant/pengeluaran',
      ],
    },
    {
      type: 'category',
      label: 'Produk dan stok',
      collapsed: false,
      items: [
        'merchant/produk-stok',
        'merchant/harga-produk',
        'merchant/varian-topping',
        'merchant/ubah-stok',
        'merchant/resep-produksi',
        'merchant/transfer',
      ],
    },
    {
      type: 'category',
      label: 'Pesanan',
      collapsed: false,
      items: ['merchant/buat-pesanan', 'merchant/pesanan-luar', 'merchant/meja', 'merchant/ubah-pesanan'],
    },
    {
      type: 'category',
      label: 'Pelanggan, kru, dan toko',
      collapsed: false,
      items: ['merchant/pelanggan', 'merchant/poin', 'merchant/promo', 'merchant/absensi', 'merchant/libur'],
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
  ],
  storefront: [
    'guide/index',
    'guide/access',
    'guide/quickstart',
    {type: 'link', label: 'Daftar semua panggilan (English)', href: '/api'},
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
  ],
  mcp: ['mcp/index', 'mcp/produk', 'mcp/alat', 'mcp/aturan', conventions],
};

export default sidebars;
