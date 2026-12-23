---
title: Change prices and products
description: Send prices for 100 items at once, create and edit products, and add photos from your server.
sidebar_position: 21
---

# Change prices and products

Needs the right **Harga & produk** (Prices & products). For products with variants, the code, price and cost are on the variant.

## New product

`POST /shops/{shop}/products` creates one product.

```sh title="new-product.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{
    "name": "Kopi Susu Gula Aren",
    "status": "published",
    "category": "Kopi",
    "weight_grams": 350,
    "options": [{"name": "Ukuran", "values": ["Regular", "Large"]}],
    "variants": [
      {"options": {"Ukuran": "Regular"}, "sku": "KSG-R", "price": 18000},
      {"options": {"Ukuran": "Large"}, "sku": "KSG-L", "price": 23000}
    ]
  }'
```

- Without variants, write `sku` and `price` directly on the product and leave out `options` and `variants`.
- Without `status`, the product becomes a `draft` and is not on sale yet.
- `category` takes a name. The category is created if it does not exist. Do you already have its `key`? Use `category_key`.
- Stock starts at 0. The shop gets a reminder when 12 are left; change this with `min_stock`, where `0` means only when it runs out.
- Sold by the kg, liter or meter? The steps start at 0.1. To sell 1.25 kg, send `"qty_step": 0.25`. `qty_min` is the smallest quantity. Fill in `min_stock` too, because its default is only 0.012.

**`sku` is required, because it is what makes a retry safe.** Did the answer get lost on the way? Send it again. If the first one did succeed, the answer is `409 sku_taken` with `details.product_id`: that is your product. If `details.archived` is `true`, the code is on an archived product. Bring it back with `{"archived": false}`, do not create a second one.

Thousands of products at once? The Excel import in the backoffice is faster.

## Prices

`POST /shops/{shop}/prices` takes at most 100 items per call, by `sku` or by our ID. All of them are saved, or none.

```sh title="prices.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/prices" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"lines": [
        {"sku": "KSG-R", "price": 19000},
        {"sku": "KSG-L", "price": 24000, "cost": 9000}
      ]}'
```

- `price` is the price before promotions, and it applies at once in the online shop and in Kasir (the till app).
- `cost` needs the right **Harga modal & resep** (Cost & recipes). Fields you do not send do not change.
- One line is wrong? Nothing is saved. `details.lines` names the line and the reason ([Errors](/pos/integration/errors)).
- Sending the same body again changes nothing.
- A price that looks like a typing mistake is asked about first, the same as in the backoffice: it becomes Rp 0, is below Rp 100, drops to a fifth or less, or rises to five times or more. The answer is `409 confirm_needed`, and nothing is saved yet. `details.items` holds every question. If the price is really right, send the same body with `"confirm": true`. This also applies to new products and to **Edit a product**.

The shop owner can see the old and new prices in the backoffice, and gets an email if more than 20 items change.

## Edit a product

`PATCH /shops/{shop}/products/{id}` changes only the fields you send and answers with the whole product.

```sh title="edit-product.sh"
curl -s -X PATCH "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products/$SEPETAK_PRODUCT" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"description": "Espresso, susu segar, dan gula aren."}'
```

- `null` is only for clearing a field that may be empty, such as `description`. Other fields refuse it, so leave out what does not change.
- Do not send back the whole product you read: fields such as `images` and `created_at` are refused.
- You cannot delete a product. `{"archived": true}` archives it, `false` brings it back.
- Variants are added and deleted [at their own address](/pos/integration/variants). Variant prices go through `POST /shops/{shop}/prices`.

Variants without a code are filled in one by one with `PATCH /shops/{shop}/products/{id}/variants/{variant}`. `weight_grams` works too:

```sh title="variant-sku.sh"
curl -s -X PATCH "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products/$SEPETAK_PRODUCT/variants/$SEPETAK_VARIANT" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"sku": "KSG-R"}'
```

## Photos

Is the photo already on the internet? Send its address to `POST /shops/{shop}/products/{id}/images`. We fetch it once and keep a copy:

```json
{"url": "https://toko-anda.example/foto/kopi.jpg", "alt": "Kopi susu gula aren dalam gelas"}
```

The address must be `https`, open to the public, and point straight to the file. A Google Drive or Dropbox share link opens a web page, so the answer is `400 image_url_refused`. Send them one by one: each photo can take 12 seconds, and at most 120 per hour. Our server fetches two photos at a time for all shops, so `429` can come even if you have only sent one. Wait for `Retry-After`, then send again.

### Uploading a file

Three steps: ask for an upload address (`POST /shops/{shop}/image-uploads`), send the file, then add it to the product. This example uses `jq` to read the answers.

```sh title="photo.sh"
API="https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP"
AUTH="Authorization: Bearer $SEPETAK_KEY"

upload=$(curl -s "$API/image-uploads" -H "$AUTH" -d '{"content_type": "image/jpeg"}')

curl -sf --upload-file coffee.jpg -H 'Content-Type: image/jpeg' "$(echo "$upload" | jq -r .url)"

curl -s "$API/products/$SEPETAK_PRODUCT/images" -H "$AUTH" \
  -d "{\"upload_id\": $(echo "$upload" | jq .upload_id), \"alt\": \"Kopi susu gula aren dalam gelas\"}"
```

- JPEG, PNG or WebP, at most 10 MB. The first photo becomes the cover.
- The second step does not use the API key. Use `url` and `headers` as they are.
- `status` `processing` means the photo is already shown and its small sizes are being made. `refused` means the file cannot be used; `reason` says why.
- `sizes` holds the small sizes, ready to use, once `status` is `ready`.
- Order: `PUT /shops/{shop}/products/{id}/images/order` with all of the photo IDs; `details.missing` names the ones left out. Delete: `DELETE /shops/{shop}/products/{id}/images/{image}`.
