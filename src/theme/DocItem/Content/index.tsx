import React, {useState, type ComponentProps} from 'react';
import Head from '@docusaurus/Head';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import Content from '@theme-original/DocItem/Content';

const SITE = 'https://docs.sepetak.com';

// Every page has a Markdown copy at its route plus .md (scripts/postbuild.mjs).
// These hand it to a person's AI assistant, and the head links tell a crawler.
export default function DocItemContent(props: ComponentProps<typeof Content>) {
  const {permalink} = useDoc().metadata;
  const md = `${permalink === '/' ? '/index' : permalink}.md`;
  const [label, setLabel] = useState('Salin halaman');
  const ask = encodeURIComponent(`Baca ${SITE}${md} lalu bantu saya memakainya.`);

  async function copy() {
    try {
      // The promise goes inside: Safari allows a write only within the tap.
      const text = fetch(md).then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return new Blob([await r.text()], {type: 'text/plain'});
      });
      await navigator.clipboard.write([new ClipboardItem({'text/plain': text})]);
      setLabel('Tersalin ✓');
    } catch {
      setLabel('Gagal menyalin');
    }
    setTimeout(() => setLabel('Salin halaman'), 2000);
  }

  return (
    <>
      <Head>
        <link rel="alternate" type="text/markdown" href={`${SITE}${md}`} />
      </Head>
      <div className="pageActions">
        <button type="button" onClick={copy} aria-live="polite">
          {label}
        </button>
        <a href={`https://chatgpt.com/?q=${ask}`} target="_blank" rel="noopener noreferrer">
          <span>Buka di&nbsp;</span>
          ChatGPT
        </a>
        <a href={`https://claude.ai/new?q=${ask}`} target="_blank" rel="noopener noreferrer">
          <span>Buka di&nbsp;</span>
          Claude
        </a>
      </div>
      <Content {...props} />
    </>
  );
}
