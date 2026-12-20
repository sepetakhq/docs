import React, {type ComponentProps} from 'react';
import Head from '@docusaurus/Head';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import Layout from '@theme-original/DocItem/Layout';

// The merchant guide is Indonesian on an English site; screen readers and
// search engines go by the lang of the page.
export default function DocItemLayout(props: ComponentProps<typeof Layout>) {
  const {permalink} = useDoc().metadata;
  return (
    <>
      {/^\/merchant(\/|$)/.test(permalink) && (
        <Head>
          <html lang="id" />
        </Head>
      )}
      <Layout {...props} />
    </>
  );
}
