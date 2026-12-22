# Sepetak docs

The source of [docs.sepetak.com](https://docs.sepetak.com), in English and, under `/id`, in Indonesian: the products, each at its own address (today one: POS, `/pos`), and inside it how to connect a system to a shop (the Integration API, `/pos/integration`), build a storefront on one (`/pos/storefront`), and run one from an AI assistant (MCP, `/pos/ai`). Docusaurus for the guides, [Scalar](https://scalar.com) for the references at `/pos/integration/api` and `/pos/storefront/api` (rendered in the browser from the committed specs, pinned CDN version), static, deployed by Cloudflare Pages on every push to `main`.

## What is where

| Path                                                                                        | What                                                                                                                                                                                      | Edited by           |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `docs/index.md`, `docs/pos/index.md`, `docs/pos/conventions.md`                             | The home page (the products), POS's first page, and what its three APIs share                                                                                                             | hand                |
| `specs/<version>.json`                                                                      | The OpenAPI document per API version, copied from `https://sepetak.com/openapi.json`                                                                                                      | `npm run spec:sync` |
| `i18n/en/`                                                                                  | The same pages in English, one twin per page, kept alike by a test, and the menu words                                                                                                    | hand                |
| `docs/pos/integration/*.md`                                                                 | The Integration API guide                                                                                                                                                                 | hand                |
| `docs/pos/storefront/*.md`                                                                  | The storefront API guide                                                                                                                                                                  | hand                |
| `docs/pos/ai/*.md`                                                                          | The MCP guide                                                                                                                                                                             | hand                |
| `specs/merchant-v1.json`                                                                    | The Integration API's OpenAPI document, copied from `https://api.sepetak.com/merchant/v1/openapi.json`; until that is live, from `backend/internal/httpapi/openapi/` in the platform repo | `npm run spec:sync` |
| `docs/pos/storefront/changelog.md`                                                          | What each version changed (`info.x-changes`)                                                                                                                                              | `npm run generate`  |
| `build/**/*.md`, `build/llms.txt`, `build/**/llms-full.txt`, `build/pos/*/api/reference.md` | The site for machines: every page as Markdown at its route plus `.md`, plus the index agents read                                                                                         | `npm run build`     |

Nothing about the API's shape is written here by hand. The platform generates the spec from its own types; this repo renders it. If the reference is wrong, the fix is in the platform.

## Working on it

```sh
npm ci
npm start            # generates, then http://localhost:3000
npm run build        # what Cloudflare Pages runs; output in build/
npm test             # the scripts
npm run lint         # prettier + markdownlint on hand-written pages
```

When the platform releases, the `Spec sync` workflow opens a PR with the new specs (daily, or run it by hand). To do it yourself:

```sh
npm run spec:sync    # pulls every version sepetak.com serves into specs/
npm run generate     # regenerates the changelog
git add specs docs && git commit
```

CI fails when the changelog is stale, when a guide names a path, field, error code or sample the spec does not have, or when an operation has no description or example. It never asks the live API: a PR here must not depend on what the platform shipped.

Two checks need the platform and run by hand before a release:

```sh
SEPETAK_BACKEND=../sepetak-platform/backend npm test     # the limits and the MCP tools against the code
SEPETAK_API=http://localhost:8090/merchant/v1 SEPETAK_KEY=sak_... npm run samples   # every program in the guide
```

## Versions

`X-API-Version: YYYY-MM-DD`. Every served version is in the reference's document switcher at `/pos/storefront/api`, newest selected; a deep link carries the version in its hash (`/pos/storefront/api#2026-09-05/...`). See [Versions](https://docs.sepetak.com/pos/storefront/versions) and the [Changelog](https://docs.sepetak.com/pos/storefront/changelog).

## For AI agents

`https://docs.sepetak.com/llms.txt` is the index, with the rules to follow for each API; `/pos/integration/llms-full.txt`, `/pos/storefront/llms-full.txt` and `/pos/ai/llms-full.txt` are one API in one file; every guide page exists as Markdown at its URL plus `.md` (the home page is `/index.md`); `/pos/storefront/api/reference.md` is the whole current storefront API as plain Markdown; the same in Indonesian starts at `https://docs.sepetak.com/id/llms.txt`; the OpenAPI document itself is served by the platform at `https://sepetak.com/openapi.json`.

## License

MIT.
