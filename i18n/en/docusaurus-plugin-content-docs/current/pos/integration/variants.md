---
title: Variants, toppings and categories
description: Add and delete variants, set toppings and other choices, and tidy up product categories.
sidebar_position: 22
---

# Variants, toppings and categories

Needs the right **Harga & produk** (Prices & products). The examples continue with the product from [Change prices and products](/pos/integration/edit-products).

## Add a variant

`POST /shops/{shop}/products/{id}/variants` adds one variant. The others do not change.

```sh title="new-variant.sh"
curl -s "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/products/$SEPETAK_PRODUCT/variants" \
  -H "Authorization: Bearer $SEPETAK_KEY" \
  -d '{"options": {"Ukuran": "XL"}, "sku": "KSG-XL", "price": 28000}'
```

- Fill `options` with one value for each option of the product. A value that does not exist yet, such as `XL`, is created.
- Its stock starts at 0. Fill it through [Change stock](/pos/integration/edit-stock).
- Only for products that already have variants. A product without variants answers `409 no_variants`: create a new product with variants, or add the first one in the backoffice.
- Sending the same body again is safe.

## Delete a variant

`DELETE /shops/{shop}/products/{id}/variants/{variant}` deletes it forever. Finished orders and reports still show its name.

It is refused while the variant still has stock (negative stock too), is used by an open order, a transfer or a recipe, or is the only one left. The code says which ([Errors](/pos/integration/errors#variants-categories-and-recipes)). Do you only want to stop selling it at one outlet? Set its stock to 0.

## Toppings and other choices

They are all in `modifier_groups` on the product, and are sent **whole** through `PATCH /shops/{shop}/products/{id}`. Anything you do not send is removed.

```python title="topping.py"
import sys
from sync import API, db, json, session, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
products = [json.loads(b) for (b,) in db.execute('SELECT body FROM copies WHERE list_path = ?', (shop + '/products',))]
coffee = next(p for p in products if any(v['sku'] == 'KSG-R' for v in p['variants']))

groups = [{'id': g['id'], 'name': g['name'], 'required': g['required'], 'max': g['max'],
           'options': [{'id': o['id'], 'name': o['name'], 'price': o['price']} for o in g['options']]}
          for g in coffee['modifier_groups']]                 # the ones already there, with their ids
if not any(g['name'] == 'Topping' for g in groups):
    groups.append({'name': 'Topping', 'max': 2, 'options': [
        {'name': 'Boba', 'price': 5000}, {'name': 'Keju', 'price': 6000}]})

r = session.patch(f"{API}{shop}/products/{coffee['id']}", json={'modifier_groups': groups}, timeout=30)
if r.status_code != 200:
    sys.exit(f'{r.status_code} {r.text}')
for g in r.json()['modifier_groups']:
    print(g['name'], [o['name'] for o in g['options']])
```

- **Send the `id` of the groups and options you keep.** Without an `id` it counts as new, and its recipe line is lost.
- `required` `true` means the buyer must choose. `max` is the most choices allowed, 1 by default.
- `price` is added to the product price.
- `sold_out` marks one option as sold out. Leave the field out if it does not change, so your nightly run does not turn back on what the cashier turned off.

## Where and when it is sold

You can send these fields when you create and when you edit a product:

| Field                           | What it does                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `sell_on`                       | `all`, `online` for the online shop only, or `in_store` for Kasir (the till app) and tables only |
| `not_sold_at`                   | The whole list of outlet IDs that do not sell it in Kasir and at tables                          |
| `on_sale_from`, `on_sale_until` | When it starts and stops being sold                                                              |

A product does not come again in the list when that time arrives, because only the clock changed it. Compare the times yourself.

## Categories

| Call                                    | What happens                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------------- |
| `POST /shops/{shop}/categories`         | Created, in last place. A name that already exists answers with the existing category |
| `PATCH /shops/{shop}/categories/{key}`  | Renamed. The `key` stays the same, so its products follow                             |
| `DELETE /shops/{shop}/categories/{key}` | Deleted. Its products stay, without a category, and come again in the product list    |

A category used by a promotion cannot be deleted: `409 category_in_use` names the promotion.
