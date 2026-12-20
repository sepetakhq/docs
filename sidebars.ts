import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

import {hiddenPages} from './scripts/parts.mjs';

const hidden = hiddenPages();
const pages = (...names: string[]) => names.map((n) => `merchant/${n}`).filter((id) => !hidden.includes(id));
const changes = pages('harga-produk', 'ubah-stok', 'buat-pesanan', 'ubah-pesanan');

// One sidebar per API, in reading order. Each reference is Scalar's own page
// (docusaurus.config.ts) and carries its own navigation.
const sidebars: SidebarsConfig = {
  guide: [
    'index',
    {
      type: 'category',
      label: 'Guide',
      collapsed: false,
      items: [
        'guide/access',
        'guide/quickstart',
        'guide/checkout',
        'guide/payments',
        'guide/errors',
        'guide/limits',
        'guide/versions',
        'guide/mcp',
      ],
    },
    'changelog',
  ],
  merchant: [
    ...pages('index', 'kunci', 'mulai'),
    {
      type: 'category',
      label: 'Membaca data',
      collapsed: false,
      items: pages('penjualan', 'produk-stok', 'pelanggan', 'laporan', 'webhook'),
    },
    ...(changes.length
      ? [{type: 'category' as const, label: 'Mengubah data', collapsed: false, items: changes}]
      : []),
    {
      type: 'category',
      label: 'Sebelum dipakai',
      collapsed: false,
      items: pages('kesalahan', 'batas', 'uji-coba', 'versi', 'bantuan'),
    },
    {type: 'link', label: 'Referensi (English)', href: '/merchant/api'},
  ],
};

export default sidebars;
