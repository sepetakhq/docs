---
title: Versions
description: Each version is a date. Old versions are still served, and X-API-Version chooses one of them.
sidebar_position: 11
---

# Versions

Each version is a date, and old versions are still served. Choose one with a header:

```text
X-API-Version: 2026-10-20
```

- Without the header, you get the first version, `2026-09-05`.
- Within one version, fields are not removed and do not change name or type. New fields can appear; ignore the ones you do not know.
- A change of shape always gets a new date.
- A date that does not exist, and also `latest`, answers `400 unsupported_api_version`.
- A version that will be stopped carries the `Deprecation` and `Sunset` headers. Today there are none.

One exception: since 2026-09-09, `POST /checkout/draft` requires `phone` in all versions. Without it the answer is `400 bad_request`.

- [Changelog](/pos/storefront/changelog): what is in each version
- [Reference](/pos/storefront/api): the latest version opens first; choose older ones there
- The spec of one version: `https://sepetak.com/openapi.json?version=2026-10-20`
