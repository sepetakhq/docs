---
title: Recipes and production
description: Send recipes from your kitchen system, record what was made today, and read ingredient use.
sidebar_position: 24
---

# Recipes and production

For a central kitchen or a bakery plant. The shop must turn on Resep & bahan baku (Recipes & ingredients).

There are two kinds of products with a recipe, told apart by `at_sale`:

| `at_sale` | Example            | Ingredients go down when it is          | Stock of the product                |
| --------- | ------------------ | --------------------------------------- | ----------------------------------- |
| `false`   | Bread, ready sauce | Made, through [production](#production) | Counted                             |
| `true`    | Coffee, fried rice | Sold                                    | None; `stock_mode` becomes `recipe` |

## Recipes

`PUT /shops/{shop}/products/{id}/recipe` replaces the whole recipe. It needs the rights **Harga & produk** (Prices & products) and **Harga modal & resep** (Cost & recipes). Ingredients are products too, with `status` `ingredient`.

This program creates the ingredient and the product if they do not exist yet, sends the recipe, then records today's production:

```python title="production.py"
import sys
from datetime import date
from sync import API, get, session, shops  # the file from /pos/integration/sales; copies first

shop = f'/shops/{shops[0]}'
def send(method, path, body, **header):
    r = session.request(method, API + shop + path, json=body, headers=header, timeout=30)
    if r.status_code == 409 and r.json()['error']['code'] == 'sku_taken':
        return {'id': r.json()['error']['details']['product_id']}         # created before
    if r.status_code not in (200, 201):
        sys.exit(f'{r.status_code} {r.text}')
    return r.json()

send('POST', '/products', {'name': 'Tepung protein tinggi', 'sku': 'TPG', 'price': 0, 'cost': 14000,
                           'unit': 'kg', 'status': 'ingredient'})
bread = send('POST', '/products', {'name': 'Roti Tawar', 'sku': 'RTW', 'price': 18000, 'status': 'published'})

send('PUT', f"/products/{bread['id']}/recipe", {
    'yield': 10, 'at_sale': False,                            # 10 loaves from 3.5 kg of flour
    'lines': [{'sku': 'TPG', 'qty': 3.5}]})

outlet = next(o['id'] for o in get(shop + '/outlets')['data'] if o['active'])
result = send('POST', '/stock/productions', {'outlet_id': outlet, 'note': 'Morning batch', 'lines': [{'sku': 'RTW', 'qty': 20}]},
              **{'Idempotency-Key': f'dapur-{date.today()}-pagi'})
print('Made', [(i['qty'], i['available']) for i in result['made']])
print('Used', [(i['name'], i['qty'], i['unit'], i['available']) for i in result['used']])
```

- The ingredient quantity uses the unit of the ingredient: `0.018` for 18 grams of an ingredient measured per kg.
- `for_variant_id` makes a line apply to that variant only, `for_option_id` to one topping only.
- Sales that already happened keep the old cost.
- Changing to `at_sale` `true` is refused while the product still has stock: `409 stock_held`.

## Production

`POST /shops/{shop}/stock/productions` adds stock of the finished item and subtracts its ingredients. It needs the right **Stok** (Stock).

- **Ingredients can go negative.** What was used has been used.
- The cost of the finished item follows the recipe, if the cost of all its ingredients is filled in.
- Products with daily stock are recorded by the shop in the morning list, not here. Their line answers `daily_stock`.

Recorded by mistake? `POST /shops/{shop}/stock/productions/{id}/cancel`, only on the same day and while everything made is still there. Otherwise, correct it with a [stock count](/pos/integration/edit-stock#count-results). The cost does not go back.

## Ingredient use

`GET /shops/{shop}/reports/usage` lists each ingredient: opening stock, in, used, wasted, count difference, and what is left. It works the same way as the [other reports](/pos/integration/reports).
