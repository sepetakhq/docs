import React, {useState, type ComponentProps} from 'react';
import Head from '@docusaurus/Head';
import Translate, {translate} from '@docusaurus/Translate';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Content from '@theme-original/DocItem/Content';

const SITE = 'https://docs.sepetak.com';

// Every page has a Markdown copy at its route plus .md (scripts/postbuild.mjs).
// These hand it to a person's AI assistant, and the head links tell a crawler.
export default function DocItemContent(props: ComponentProps<typeof Content>) {
  const {metadata, frontMatter} = useDoc();
  const {permalink} = metadata;
  // Home and a product's first page only point the way: nothing there to copy.
  const landing = frontMatter.hide_table_of_contents;
  // The home page is / or /id/.
  const home = useBaseUrl('/');
  const md = permalink === home || `${permalink}/` === home ? `${home}index.md` : `${permalink}.md`;
  const idle = translate({id: 'docs.copyPage', message: 'Salin halaman'});
  const [label, setLabel] = useState(idle);
  const ask = encodeURIComponent(
    translate({id: 'docs.ask', message: 'Baca {url} lalu bantu saya memakainya.'}, {url: SITE + md}),
  );

  async function copy() {
    try {
      // The promise goes inside: Safari allows a write only within the tap.
      const text = fetch(md).then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return new Blob([await r.text()], {type: 'text/plain'});
      });
      await navigator.clipboard.write([new ClipboardItem({'text/plain': text})]);
      setLabel(translate({id: 'docs.copied', message: 'Tersalin ✓'}));
    } catch {
      setLabel(translate({id: 'docs.copyFailed', message: 'Gagal menyalin'}));
    }
    setTimeout(() => setLabel(idle), 2000);
  }

  return (
    <>
      <Head>
        <link rel="alternate" type="text/markdown" href={`${SITE}${md}`} />
      </Head>
      {!landing && (
        <div className="pageActions">
          <button type="button" onClick={copy} aria-live="polite">
            {label}
          </button>
          <a href={`https://chatgpt.com/?q=${ask}`} target="_blank" rel="noopener noreferrer">
            <span>
              <Translate id="docs.openIn">Buka di</Translate>&nbsp;
            </span>
            ChatGPT
          </a>
          <a href={`https://claude.ai/new?q=${ask}`} target="_blank" rel="noopener noreferrer">
            <span>
              <Translate id="docs.openIn">Buka di</Translate>&nbsp;
            </span>
            Claude
          </a>
        </div>
      )}
      <div className={landing ? 'landing' : undefined}>
        <Content {...props} />
      </div>
    </>
  );
}
