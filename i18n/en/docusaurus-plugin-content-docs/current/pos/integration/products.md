---
title: Products and stock
description: Match your items with Sepetak products by SKU, save our IDs, then follow price and stock changes for each outlet.
sidebar_position: 20
---

# Products and stock

Products and stock are in two lists. Both use a [cursor in the same way as orders](/pos/integration/sales), and `sync.py` on that page already copies them.

| List                           | Comes again when                                     | Contents                                    |
| ------------------------------ | ---------------------------------------------------- | ------------------------------------------- |
| `GET /shops/{shop}/products`   | The name, price, photo, variants or modifiers change | One row per product                         |
| `GET /shops/{shop}/stock`      | There is a sale, incoming stock or a correction      | One row per product, with all outlets in it |
| `GET /shops/{shop}/categories` | Has no cursor; get all of it                         | The `key` and name of each category         |
| `GET /shops/{shop}/outlets`    | Has no cursor; get all of it                         | Outlets, including those turned off         |

## Matching items

1. Copy all products.
2. Match the Sepetak `sku` with your own item code. Products with variants use `variants[].sku`; you can ignore the `sku` of the product.
3. Save the pair of your code and the Sepetak ID: the product `id`, plus `variants[].id` if there are variants.
4. After that, use the ID, not the SKU. A SKU can be changed or cleared.

Many shops have not filled in their SKUs. For the empty ones, match by name and ask someone at the shop to check it once.

You can then fill in the codes through the API, [for variants too](/pos/integration/edit-products#edit-a-product).

## Reading products

Only one product? `GET /shops/{shop}/products/{id}`. Its photos: `GET /shops/{shop}/products/{id}/images`.

- Empty `variants` means the product itself is sold. If it has entries, only the variants are sold, and the product `price` is the price of the cheapest variant.
- `price` is the price before promotions.
- `cost` needs the right **Harga modal & resep** (Cost & recipes).
- This list has everything: `status` `draft` is not on sale yet, `ingredient` is an ingredient, and a filled `archived_at` means the product is archived.
- Modifiers such as toppings are in `modifier_groups`, and the [recipe](/pos/integration/recipes) is in `recipe`.
- `sell_on`, `not_sold_at`, `on_sale_from` and `on_sale_until` say [where and when the product is sold](/pos/integration/variants#where-and-when-it-is-sold).

## Reading stock

- `levels` has one row per outlet, or per outlet and variant. Replace all of it each time the product comes.
- An outlet that is not listed has never stored that product. Treat it as 0.
- `available` is what can still be sold. Online orders that have not been shipped are already subtracted, so there can be more items on the shelf.
- `available` can be negative if Kasir (the till app) sells more than the count, and `null` if stock is not counted. `stock_mode` tells you: `counted` and `daily` (made again each day) are counted; `unlimited`, `preorder` and `recipe` are not.
- A `sold_out_until` that has not passed means the outlet marked the item as sold out, whatever `available` says.

This program reads what `sync.py` saved and writes the stock per SKU to `stock.csv`:

```python title="stock.py"
import csv, json, sqlite3

db = sqlite3.connect('shop.db')
def copies(name):
    for (body,) in db.execute('SELECT body FROM copies WHERE list_path LIKE ?', ('%/' + name,)):
        yield json.loads(body)

products = {p['id']: p for p in copies('products')}
with open('stock.csv', 'w', newline='') as f:
    out = csv.writer(f)
    out.writerow(['sku', 'item', 'outlet_id', 'in_stock', 'sold_by'])
    for s in copies('stock'):
        p = products.get(s['id'])
        if not p or p['archived_at']:
            continue
        for level in s['levels']:
            if level['available'] is not None:
                out.writerow([level['sku'], p['name'], level['outlet_id'], level['available'], s['unit']])
print(sum(1 for _ in open('stock.csv')) - 1, 'rows in stock.csv')
```
