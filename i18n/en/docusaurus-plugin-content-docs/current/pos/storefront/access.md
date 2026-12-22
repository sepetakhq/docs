---
title: Access
description: The Storefront API has no key. A server may call everything; a web page must run on a domain attached to the shop.
sidebar_position: 2
---

# Access

There is no key. The shop is known from the address you call.

| From       | Rule                                                                                                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| A server   | Every endpoint is open. Do not forward the browser's `Origin` header. All its calls count as one visitor ([Limits](/pos/storefront/limits)). |
| A web page | The page's domain must be attached to that shop.                                                                                             |

## Attach a domain

The shop owner attaches your site's domain in **Pengaturan › Domain & API › Domain** (Settings › Domain & API › Domain). Mula, Tumbuh and Skala include own domains. On Gratis, first buy the **Domain sendiri** (Own domain) add-on, one for each domain name.

Only the domain name is matched. `http` or `https` and the port number make no difference.

## While developing on your own computer

`localhost` and IP addresses cannot be attached, and are refused when they call directly. Send the calls through a proxy in your development server, and remove the `Origin` header. With Vite:

```js title="vite.config.js"
export default {
  server: {
    proxy: {
      '/api': {
        target: 'https://bakery.sepetak.com', // our sample shop; replace it with your shop
        changeOrigin: true,
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
};
```

## Calling from a web page

- Use `credentials: 'omit'` on every call. The browser refuses a call that asks for cookies from another domain. That is why `otp_required` is always `true` ([Checkout](/pos/storefront/checkout)).
- Headers you may send besides `Content-Type`: `X-API-Version`, `Idempotency-Key` and `X-Request-ID`. Any other header makes the browser refuse the call, so turn off tracing headers such as `traceparent`, `baggage` and `sentry-trace`.
- Headers you can read from an answer: `X-Request-ID`, `Retry-After`, `Idempotent-Replay`, `X-API-Version`, `Deprecation` and `Sunset`. You cannot read `Date`.

## What you see when a call is refused

| The page's domain                     | The answer                                                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Attached to another Sepetak shop      | `403 forbidden`, and your page can read it.                                                           |
| Not attached to any shop, `localhost` | The browser reports a CORS or network error, with no body. Attach the domain, or use the proxy above. |
