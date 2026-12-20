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
import {hiddenPages, publish} from './scripts/parts.mjs';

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
  tagline: 'Connect your own systems and storefront to a Sepetak shop.',
  favicon: 'img/favicon.svg',
  future: {v4: true},

  url: 'https://docs.sepetak.com',
  baseUrl: '/',
  trailingSlash: false,

  organizationName: 'sepetakhq',
  projectName: 'docs',

  // A rename that leaves a dangling link is a build failure, not a 404.
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    hooks: {onBrokenMarkdownLinks: 'throw'},
    // Text of a part of the merchant API shows once the spec has it.
    preprocessor: ({fileContent}) => publish(fileContent),
  },

  i18n: {defaultLocale: 'en', locales: ['en']},

  // Every page also exists as Markdown at the same path (scripts/postbuild.mjs).
  headTags: [
    {
      tagName: 'link',
      attributes: {rel: 'alternate', type: 'text/markdown', href: '/llms.txt', title: 'llms.txt'},
    },
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          exclude: ['**/_*.{js,jsx,ts,tsx,md,mdx}', '**/_*/**', ...hiddenPages().map((id) => `${id}.md`)],
          editUrl: 'https://github.com/sepetakhq/docs/edit/main/',
        },
        blog: false,
        theme: {customCss: './src/css/custom.css'},
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    // The API reference: every version's spec rendered by Scalar at /api,
    // newest selected, the others in its document switcher. The documents
    // are the committed copies, inlined at build -- what was reviewed is
    // what is shown.
    [
      '@scalar/docusaurus',
      {
        label: 'Storefront API reference',
        route: '/api',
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
    // The merchant API: its own page, because the shop's host above is not
    // where it lives. Nobody types a key into a page: the API refuses
    // browsers, and the test button is off.
    [
      '@scalar/docusaurus',
      {
        id: 'merchant',
        label: 'Merchant API reference',
        route: '/merchant/api',
        showNavLink: false,
        cdn: SCALAR_CDN,
        configuration: {
          ...scalar,
          content: readMerchantSpec(),
          metaData: {title: 'Merchant API reference — Sepetak Docs'},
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
    colorMode: {respectPrefersColorScheme: true},
    navbar: {
      title: 'sepetak docs',
      items: [
        {type: 'docSidebar', sidebarId: 'merchant', position: 'left', label: 'API toko'},
        {type: 'docSidebar', sidebarId: 'guide', position: 'left', label: 'Storefront & MCP'},
        {
          type: 'dropdown',
          label: 'API reference',
          position: 'left',
          items: [
            {to: '/merchant/api', label: 'Merchant API (API toko)'},
            {to: '/api', label: 'Storefront API'},
          ],
        },
        {to: '/changelog', label: 'Changelog', position: 'left'},
        {href: 'https://sepetak.com', label: 'sepetak.com', position: 'right'},
        {href: 'https://github.com/sepetakhq/docs', label: 'GitHub', position: 'right'},
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'For machines',
          items: [
            {label: 'llms.txt', href: 'pathname:///llms.txt'},
            {label: 'llms-full.txt', href: 'pathname:///llms-full.txt'},
            {label: 'openapi.json (storefront)', href: LIVE_SPEC_URL},
            {label: 'openapi.json (merchant)', href: MERCHANT_SPEC_URL},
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
            {label: 'Sign in', href: 'https://sepetak.com/masuk'},
            {label: 'Sign up', href: 'https://sepetak.com/daftar'},
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} Sepetak · Made in Indonesia`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'php', 'python', 'csv'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
