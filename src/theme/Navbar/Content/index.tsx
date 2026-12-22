import React, {useEffect, useRef} from 'react';
import Link from '@docusaurus/Link';
import {translate} from '@docusaurus/Translate';
import {useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Content from '@theme-original/Navbar/Content';

// The second row: the product being read, and its tabs. Another product is
// another entry here, a line in the "Produk" menu and a folder in docs/.
const products = () => [
  {
    name: 'POS',
    path: '/pos',
    tabs: [
      {path: '/pos', label: translate({id: 'docs.tab.overview', message: 'Ringkasan'})},
      {path: '/pos/integration', label: translate({id: 'docs.tab.integration', message: 'API Integrasi'})},
      {path: '/pos/storefront', label: translate({id: 'docs.tab.storefront', message: 'API Toko Online'})},
      {path: '/pos/ai', label: translate({id: 'docs.tab.ai', message: 'Asisten AI'})},
    ],
  },
];

const under = (path: string, parent: string) => path === parent || path.startsWith(`${parent}/`);

export default function NavbarContent() {
  const path = `/${useLocation().pathname.slice(useBaseUrl('/').length)}`.replace(/(.)\/$/, '$1');
  const product = products().find((p) => under(path, p.path));
  // The deepest tab that holds this page; the overview also holds what the tabs share.
  const active = product?.tabs.filter((t) => under(path, t.path)).pop();
  // A phone does not fit every tab: bring the one being read into sight.
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tab = bar.current?.querySelector<HTMLElement>('[aria-current]');
    if (tab) bar.current!.scrollLeft = tab.offsetLeft + tab.offsetWidth - bar.current!.clientWidth + 48;
  }, [path]);
  return (
    <>
      <Content />
      {product && (
        <div className="productBar" ref={bar}>
          <b>{product.name}</b>
          {product.tabs.map((t) => (
            <Link key={t.path} to={t.path} aria-current={t === active ? 'page' : undefined}>
              {t.label}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
