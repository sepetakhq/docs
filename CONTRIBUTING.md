# Contributing

## Adding or changing a guide page

1. Add `docs/<guide|merchant|mcp>/<name>.md` with front matter: `title`, `description` (one sentence; it lands in `llms.txt` and search), `sidebar_position`.
2. Add its id to that API's sidebar in `sidebars.ts`, in reading order.
3. Link with site-absolute paths (`/guide/errors`), not relative files; the build fails on a broken link.
4. Write in Indonesian and say Anda, with the words of the backoffice. Field names, error codes and the reference stay English.
5. Write the same page in English at the same path under `i18n/en/docusaurus-plugin-content-docs/current/`. A test compares the two: same headings, lists, tables, numbers, links, API words and programs. Backoffice labels stay Indonesian there, with the English in brackets.
6. One job per page, the example first. What is true for more than one API goes on `/konvensi` once; link to it.
7. `npm run lint && npm test && npm run build`.

An address that was public stays: a moved page gets a line in `static/_redirects` for the page and one for its `.md`, and the old address goes in the test.

A code block with a `title` in `docs/merchant/` is a whole program that `npm run samples` runs (`DOCS=en` for the English ones); add its name to the test. A new limit gets a row in `LIMITS` in `scripts/scripts.test.mjs` with the file it comes from. A new MCP tool gets a row in `docs/mcp/alat.md`.

The rules an AI must follow, per API, are in `scripts/postbuild.mjs` (`APIS`), in English. Keep them short: only what a model gets wrong without being told.

## When the API changes

The platform is the source of truth. The `Spec sync` workflow opens a PR within a day; by hand:

```sh
npm run spec:sync && npm run generate
```

Review the diff in `specs/`; that diff is the change. Commit it. When the platform cut a new version, `docs/changelog.md` gains a section from the version's `x-changes`, with nothing to write by hand.

Wording of an operation (its title, sentence, group) comes from the platform's generator, not from this repo. Fix it there.

## Rules

- Never edit `changelog.md` in either language: regenerated on every build. The reference has no source here at all; it is `specs/` rendered by Scalar, pinned by version in `docusaurus.config.ts`.
- Never hand-write a schema. If the reference is wrong, the spec is wrong.
- Components stay on the first page of each API. Every other page is plain Markdown so its `.md` mirror reads cleanly for agents.
- `main` deploys. Open a PR; CI is the gate.
