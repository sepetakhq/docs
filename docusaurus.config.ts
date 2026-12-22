import type * as Preset from '@docusaurus/preset-classic';
import type {Config} from '@docusaurus/types';
import {themes as prismThemes} from 'prism-react-renderer';

import {
  LIVE_SPEC_URL,
  MERCHANT_SPEC_URL,
  readMerchantSpec,
  readSpec,
  specVersions,
} from './scripts/specs.mjs';

// The site is static (Cloudflare Pages). Everything about the APIs comes from
// specs/*.json -- committed copies of what the platform serves -- never from
// hand-written schemas. See
// scripts/spec-sync.mjs and CONTRIBUTING.md.
const versions = specVersions();
const [current] = versions;

// The reference renderer, pinned: what the site shows must not change under
// a review because a CDN moved. Bump deliberately, with the changelog.
const SCALAR_CDN = 'https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.69.2';

// What both references share.
const scalar = {
  theme: 'default',
  hideTestRequestButton: true,
  hideClientButton: true,
  showToolbar: 'never',
  showDeveloperTools: 'never',
  telemetry: false,
  // No Scalar promo in the sidebar: the MCP/agent buttons and badge.
  mcp: {disabled: true},
  // Code samples in the clients a merchant's site is actually written
  // in. Everything else is noise in a 20-language dropdown.
  hiddenClients: {
    c: true,
    r: true,
    rust: true,
    http: true,
    clojure: true,
    csharp: true,
    dart: true,
    fsharp: true,
    java: true,
    julia: true,
    kotlin: true,
    objc: true,
    ocaml: true,
    powershell: true,
    ruby: true,
    swift: true,
    shell: ['httpie', 'wget'],
    js: ['axios', 'jquery', 'ofetch', 'xhr'],
    node: ['axios', 'native', 'ofetch', 'undici'],
    php: ['laravel', 'http1.1', 'curl'],
    python: ['python3', 'aiohttp', 'httpx_sync', 'httpx_async'],
  },
  defaultHttpClient: {targetKey: 'shell', clientKey: 'curl'},
  // Scalar's own promo: the "Powered by" footer, the sidebar "Ask AI"
  // button and the "Ask AI Agent" box on every code sample. Class names
  // are Scalar's, so re-check them when SCALAR_CDN moves.
  customCss: [
    '.t-doc__sidebar .darklight-reference { display: none }',
    '.t-doc__sidebar button.bg-sidebar-b-search.whitespace-nowrap { display: none }',
    '.agent-button-container { display: none }',
  ].join(' '),
  documentDownloadType: 'json',
};

const config: Config = {
  title: 'Sepetak Docs',
  tagline: 'Hubungkan program Anda ke Sepetak.',
  favicon: 'img/favicon.svg',
  future: {v4: true},
  // One name for both languages, or a reader who picks light gets dark again in
  // the other: the default name is made from the address.
  storage: {namespace: 'docs'},

  url: 'https://docs.sepetak.com',
  baseUrl: '/',
  trailingSlash: false,

  organizationName: 'sepetakhq',
  projectName: 'docs',

  // A rename that leaves a dangling link is a build failure, not a 404.
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {hooks: {onBrokenMarkdownLinks: 'throw'}},

  // A reader gets English at / and picks Indonesian, at /id/<same path>.
  // docs/ holds the Indonesian pages and i18n/en/ their English twins;
  // scripts.test.mjs keeps the two alike.
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'id'],
    localeConfigs: {en: {label: 'English'}, id: {label: 'Bahasa Indonesia'}},
  },

  // Each page's own Markdown copy is linked from src/theme/DocItem/Content.
  headTags: [
    {
      tagName: 'link',
      attributes: {rel: 'describedby', type: 'text/plain', href: '/llms.txt', title: 'llms.txt'},
    },
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          exclude: ['**/_*.{js,jsx,ts,tsx,md,mdx}', '**/_*/**'],
          editUrl: 'https://github.com/sepetakhq/docs/edit/main/',
          editLocalizedFiles: true,
        },
        blog: false,
        theme: {customCss: './src/css/custom.css'},
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    // The API reference: every version's spec rendered by Scalar,
    // newest selected, the others in its document switcher. The documents
    // are the committed copies, inlined at build -- what was reviewed is
    // what is shown.
    [
      '@scalar/docusaurus',
      {
        label: 'Storefront API reference',
        route: '/pos/storefront/api',
        showNavLink: false,
        cdn: SCALAR_CDN,
        configuration: {
          sources: versions.map((v) => ({
            title: v === current ? `${v} (current)` : v,
            slug: v,
            content: readSpec(v),
            default: v === current,
          })),
          ...scalar,
          // An editable host, so no sample calls a shop that does not exist.
          servers: [
            {
              url: 'https://{host}/api/v1',
              description: 'Your shop: its sepetak.com subdomain or its own domain',
              // example.com belongs to nobody; a sepetak.com name could be registered.
              variables: {host: {default: 'shop.example.com'}},
            },
          ],
          metaData: {title: 'Storefront API reference — Sepetak Docs'},
        },
      },
    ],
    // The Integration API: its own page, because the shop's host above is not
    // where it lives. Nobody types a key into a page: the API refuses
    // browsers, and the test button is off.
    [
      '@scalar/docusaurus',
      {
        id: 'integration',
        label: 'Integration API reference',
        route: '/pos/integration/api',
        showNavLink: false,
        cdn: SCALAR_CDN,
        configuration: {
          ...scalar,
          content: readMerchantSpec(),
          metaData: {title: 'Integration API reference — Sepetak Docs'},
        },
      },
    ],
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        docsRouteBasePath: '/',
        indexBlog: false,
      },
    ],
  ],

  themeConfig: {
    colorMode: {defaultMode: 'dark'},
    // Only the group being read stays open: the menu fits on one screen.
    docs: {sidebar: {autoCollapseCategories: true}},
    navbar: {
      title: 'sepetak docs',
      logo: {src: 'img/logo.svg', srcDark: 'img/logo-dark.svg', alt: '', width: 24, height: 24},
      items: [
        // One line per product. Its tabs are in src/theme/Navbar/Content.
        {type: 'dropdown', label: 'Produk', position: 'left', items: [{to: '/pos', label: 'POS'}]},
        {type: 'localeDropdown', position: 'right'},
        {href: 'https://sepetak.com', label: 'sepetak.com', position: 'right'},
        {href: 'https://github.com/sepetakhq/docs', label: 'GitHub', position: 'right'},
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Untuk AI dan program',
          items: [
            {label: 'llms.txt', href: 'pathname:///llms.txt'},
            {label: 'llms-full.txt', href: 'pathname:///llms-full.txt'},
            {label: 'openapi.json (API Toko Online)', href: LIVE_SPEC_URL},
            {label: 'openapi.json (API Integrasi)', href: MERCHANT_SPEC_URL},
          ],
        },
        {
          title: 'Bantuan',
          items: [
            {label: 'halo@sepetak.com', href: 'mailto:halo@sepetak.com'},
            {label: 'Ketentuan API', href: 'https://sepetak.com/syarat/api'},
          ],
        },
        {
          title: 'Sepetak',
          items: [
            {label: 'Masuk', href: 'https://sepetak.com/masuk'},
            {label: 'Daftar', href: 'https://sepetak.com/daftar'},
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} Sepetak · Dibuat di Indonesia`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: {
        ...prismThemes.dracula,
        plain: {...prismThemes.dracula.plain, backgroundColor: '#12263a'},
      },
      additionalLanguages: ['bash', 'json', 'php', 'python', 'csv'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
