#!/usr/bin/env node
// After `docusaurus build`: the machine-readable side of the site.
//
//   build/<route>.md       the Markdown source of every hand-written page,
//                          at its route plus .md (the home page is index.md)
//   build/api/reference.md the current API as plain Markdown, derived from
//                          the spec (Scalar renders /api in the browser, so
//                          there is no page source to mirror)
//   build/merchant/api/reference.md  the same for the merchant API
//   build/api.md, build/merchant/api.md  pointers to them, for the guessed URL
//   build/llms.txt         the index (llmstxt.org)
//   build/llms-full.txt    everything above in one file
//
// Routes and sources come from what Docusaurus itself resolved, not from a
// second walk of docs/, so a slug in front matter cannot desync the two.
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

import {LIVE_SPEC_URL, MERCHANT_SPEC_URL, readMerchantSpec, readSpec, specVersions} from './specs.mjs';
import {hiddenPages, outsideCode, publish} from './parts.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const SITE = 'https://docs.sepetak.com';

// Docusaurus leaves one JSON per doc under .docusaurus/.../default/, each
// naming its permalink, source file and sidebar position.
export function docRoutes(root = ROOT) {
  const dir = join(root, '.docusaurus/docusaurus-plugin-content-docs/default');
  if (!existsSync(dir)) throw new Error('run `docusaurus build` first');
  return (
    readdirSync(dir)
      .filter((f) => f.startsWith('site-docs-') && f.endsWith('.json'))
      .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
      .filter((m) => m.permalink && m.source)
      // A metadata file can outlive its doc (the cache is not cleared on delete).
      .filter((m) => existsSync(join(root, m.source.replace(/^@site\//, ''))))
      .filter((m) => !hiddenPages().some((id) => m.source.endsWith(`docs/${id}.md`)))
      .map((m) => ({
        permalink: m.permalink,
        title: m.title,
        description: m.description ?? '',
        file: m.source.replace(/^@site\//, ''),
        position: m.sidebarPosition ?? Infinity,
      }))
      // Reading order, as the sidebar shows it; permalink breaks ties.
      .sort((a, b) => a.position - b.position || a.permalink.localeCompare(b.permalink))
  );
}

// Front matter and MDX-only lines removed; the prose stays as written. A
// component that carries its words in `text` (CopyPrompt) keeps them as a
// fenced block, and site links point at the Markdown mirrors, so an agent
// reading one .md file can follow every link without landing on HTML.
export function toPlainMarkdown(src) {
  const md = outsideCode(src.replace(/^---\n[\s\S]*?\n---\n/, ''), (prose) =>
    prose
      .split('\n')
      .filter((l) => !/^import .* from ['"].*['"];?$/.test(l))
      .map((l) => {
        const c = l.trim().match(/^<[A-Z][A-Za-z]* .*\/>$/);
        if (!c) return l;
        const text = l.match(/\btext="([^"]*)"/);
        return text ? '```text\n' + text[1] + '\n```' : null;
      })
      .filter((l) => l !== null)
      .join('\n')
      .replace(/\(pathname:\/\/\//g, `(${SITE}/`)
      .replace(/\]\(\/([^)#\s]*)(#[^)\s]*)?\)/g, (_, path, hash = '') =>
        /^(merchant\/)?api$/.test(path)
          ? `](${SITE}/${path}/reference.md${hash})`
          : `](${SITE}/${path || 'index'}.md${hash})`,
      )
      .replace(/\n{3,}/g, '\n\n'),
  );
  return md.trim() + '\n';
}

// The error codes a response's description names: "`a`: why" at the start of
// a paragraph, or the plain list "`a`, `b`". Not the ones its prose mentions.
export function codesOf(description = '') {
  return [...description.matchAll(/(?:^|\n\n)`(\w+)`(?=:|((?:, `\w+`)*)$)/g)].flatMap(([, first, rest]) => [
    first,
    ...[...(rest ?? '').matchAll(/\w+/g)].map((m) => m[0]),
  ]);
}

// A spec as Markdown: every operation with its parameters, body, answer and
// error codes, the fields flattened to dotted paths -- the shape a model needs
// to write a correct call. A named schema is printed once, under Schemas, and
// named where it is used.
export function referenceMarkdown(spec, base = '`https://<shop>.sepetak.com/api/v1`') {
  const name = spec.info.title ?? 'Sepetak storefront API';
  const out = [`# ${name} ${spec.info.version}`, '', spec.info.description, ''];
  out.push(`Base URL: ${base}. Every error is the \`Error\` schema below.`, '');
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(item)) {
      out.push(`## ${method.toUpperCase()} ${path}`, '');
      if (op.summary) out.push(op.summary, '');
      if (op.description && op.description !== op.summary) out.push(op.description, '');
      if (op.parameters?.length) out.push('Parameters:', '', ...op.parameters.map(paramLine), '');
      const req = op.requestBody?.content?.['application/json']?.schema;
      if (req) out.push('Request:', '', ...fieldLines(req), '');
      const errors = [];
      for (const [status, res] of Object.entries(op.responses ?? {})) {
        const schema = res.content?.['application/json']?.schema;
        if (/^2/.test(status)) {
          const csv = res.content?.['text/csv'] ? ' (or text/csv)' : '';
          if (schema) out.push(`Response ${status}${csv}:`, '', ...fieldLines(schema), '');
        } else if (/^[45]/.test(status)) {
          const codes = codesOf(res.description).map((c) => `\`${c}\``);
          if (codes.length) errors.push(`${status} ${codes.join(', ')}`);
        }
      }
      if (errors.length) out.push(`Errors: ${errors.join(' · ')}`, '');
    }
  }
  for (const [schemaName, schema] of Object.entries(spec.components?.schemas ?? {})) {
    if (schema.description)
      out.push(`## Schema: ${schemaName}`, '', schema.description, '', ...fieldLines(schema), '');
    else out.push(`## Schema: ${schemaName}`, '', ...fieldLines(schema), '');
  }
  return out.join('\n');
}

function paramLine(p) {
  const s = p.schema ?? {};
  const facts = [
    typeName(s),
    p.in,
    p.required && 'required',
    s.enum && `one of ${s.enum.join(', ')}`,
    s.default !== undefined && `default ${s.default}`,
    s.minimum !== undefined && s.maximum !== undefined && `${s.minimum} to ${s.maximum}`,
  ].filter(Boolean);
  return `- \`${p.name}\`: ${facts.join(', ')}${p.description ? `. ${p.description}` : ''}`;
}

// "integer | null", "Order[]", "string (date-time)".
function typeName(s) {
  if (s.$ref) return s.$ref.split('/').pop();
  const parts = s.anyOf ?? s.oneOf;
  if (parts) return parts.map(typeName).join(' | ');
  const types = [s.type ?? 'any'].flat().map((t) => {
    if (t !== 'array') return t;
    const item = typeName(s.items ?? {});
    return item.includes(' ') ? `(${item})[]` : `${item}[]`;
  });
  return types.join(' | ') + (s.format ? ` (${s.format})` : '');
}

export function fieldLines(schema, prefix = '', required = true) {
  const types = [schema.type].flat();
  const nullable = types.includes('null') ? ', can be null' : '';
  const note = schema.description && prefix ? `. ${schema.description.replace(/\s+/g, ' ')}` : '';
  if (types.includes('object') && schema.properties) {
    const own = nullable ? [`- \`${prefix}\`: object${nullable}${note}`] : [];
    return own.concat(
      Object.entries(schema.properties).flatMap(([k, v]) =>
        fieldLines(v, prefix ? `${prefix}.${k}` : k, (schema.required ?? []).includes(k)),
      ),
    );
  }
  if (types.includes('array') && schema.items?.properties) {
    const own = nullable || note ? [`- \`${prefix}\`: array${nullable}${note}`] : [];
    return own.concat(fieldLines(schema.items, `${prefix}[]`));
  }
  return [`- \`${prefix || '(body)'}\`: ${typeName(schema)}${required ? '' : ', optional'}${note}`];
}

// The index an agent reads first: which API, then its guide, reference and
// spec. The two APIs never mix, so a model is not offered a key where none is
// taken.
export function llmsIndex(routes, current) {
  const line = (r) =>
    `- [${r.title}](${SITE}${r.permalink === '/' ? '/index' : r.permalink}.md)${r.description ? `: ${r.description}` : ''}`;
  const under = (dir) =>
    routes.filter((r) => r.permalink === `/${dir}` || r.permalink.startsWith(`/${dir}/`));
  const home = routes.filter((r) => r.permalink === '/');
  const [guide, merchant] = [under('guide'), under('merchant')];
  const rest = routes.filter((r) => ![...home, ...guide, ...merchant].includes(r));
  return [
    '# Sepetak',
    '',
    "> Sepetak runs online stores and tills for Indonesian small shops. It has three doors for programs; pick one. (1) Merchant API, https://api.sepetak.com/api/merchant/v1: connects an ERP, accounting, warehouse or other own system to a shop, server to server, with an API key (sak_) of the shop's owner, from the Mula plan. (2) Storefront API, https://<shop>.sepetak.com/api/v1: build a shop's own buyer-facing site, catalogue to checkout; no API key, every plan. (3) MCP, https://mcp.sepetak.com/mcp: an AI assistant runs a shop, every plan.",
    '',
    '## Merchant API (server to server, API key)',
    '',
    ...merchant.map(line),
    `- [Every operation and field](${SITE}/merchant/api/reference.md)`,
    `- [OpenAPI 3.1 document](${MERCHANT_SPEC_URL}): no key needed to read it`,
    '',
    '## Storefront API (no key) and MCP',
    '',
    ...[...home, ...guide].map(line),
    `- [Every operation and field, current version ${current}](${SITE}/api/reference.md)`,
    `- [OpenAPI 3.1 document](${LIVE_SPEC_URL}): \`?version=YYYY-MM-DD\` for an older shape; \`info.x-versions\` lists them`,
    '',
    '## Other',
    '',
    ...rest.map(line),
    '',
  ].join('\n');
}

export function run(root = ROOT) {
  const build = join(root, 'build');
  const routes = docRoutes(root);
  const pages = [];
  for (const r of routes) {
    const md = toPlainMarkdown(publish(readFileSync(join(root, r.file), 'utf8')));
    const target = join(build, r.permalink === '/' ? 'index.md' : `${r.permalink}.md`);
    mkdirSync(dirname(target), {recursive: true});
    writeFileSync(target, md);
    pages.push({...r, md});
  }
  const [current] = specVersions();
  const merchant = readMerchantSpec();
  const references = {
    'merchant/api': referenceMarkdown(merchant, merchant.servers[0].url),
    api: referenceMarkdown(readSpec(current)),
  };
  for (const [route, md] of Object.entries(references)) {
    mkdirSync(join(build, route), {recursive: true});
    writeFileSync(join(build, `${route}/reference.md`), md);
    writeFileSync(
      join(build, `${route}.md`),
      `${md.split('\n')[0]}\n\nThe reference as Markdown is at ${SITE}/${route}/reference.md.\n`,
    );
  }
  writeFileSync(join(build, 'llms.txt'), llmsIndex(routes, current));
  writeFileSync(
    join(build, 'llms-full.txt'),
    [
      llmsIndex(routes, current),
      ...pages.map((p) => `\n---\n\n<!-- ${SITE}${p.permalink} -->\n\n${p.md}`),
      ...Object.values(references).map((md) => '\n---\n\n' + md),
    ].join('\n'),
  );
  return {pages: pages.length, current};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {pages, current} = run();
  console.log(
    `postbuild: ${pages} markdown mirrors, api/reference.md (${current}), merchant/api/reference.md, llms.txt, llms-full.txt`,
  );
}
