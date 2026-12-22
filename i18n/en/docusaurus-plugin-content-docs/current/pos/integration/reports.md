---
title: Reports
description: Figures for sales, profit and loss, tax, best sellers, ingredient usage and corrections, the same as on the Laporan page, as JSON or CSV.
sidebar_position: 12
---

# Reports

If you only need the figures, you do not have to copy the orders. These reports are calculated by the same code as the **Laporan** (Reports) page in the backoffice.

| Address                                 | Same as                                              | Right                                                                      |
| --------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------- |
| `GET /shops/{shop}/reports/sales`       | Laporan › Penjualan (Sales)                          | None needed                                                                |
| `GET /shops/{shop}/reports/profit`      | Laporan › Laba-rugi (Profit and loss)                | **Harga modal & resep** (Cost & recipes)                                   |
| `GET /shops/{shop}/reports/tax`         | Laporan › Pajak (Tax)                                | None needed                                                                |
| `GET /shops/{shop}/reports/products`    | Laba-rugi › Per produk (By product)                  | None needed; cost and profit need **Harga modal & resep** (Cost & recipes) |
| `GET /shops/{shop}/reports/corrections` | Laporan › Batal & diskon (Cancellations & discounts) | None needed                                                                |
| `GET /shops/{shop}/reports/usage`       | Laporan › Pemakaian bahan (Ingredient usage)         | None needed                                                                |
| `GET /shops/{shop}/reports/commission`  | Laporan komisi (Commission report)                   | **Data kru** (Staff data)                                                  |

`from` and `to` are required, in the form `YYYY-MM-DD`, and `to` is included. One report covers at most 366 days. Add `outlet_id` for one outlet only.

## Download CSV

```sh title="report.sh"
curl -s -o sales.csv \
  "https://api.sepetak.com/merchant/v1/shops/$SEPETAK_SHOP/reports/sales?from=2026-12-14&to=2026-12-20&format=csv" \
  -H "Authorization: Bearer $SEPETAK_KEY"
cat sales.csv
```

```csv
"from","to","order_count","sale_total","online_order_count","online_sale_total","in_store_order_count","in_store_sale_total","discount_amount"
"2026-12-14","2026-12-14",2,105050,0,0,2,105050,5000
"2026-12-15","2026-12-15",2,143000,0,0,2,143000,0
```

The file is UTF-8, with commas between columns and a point for decimals. In Excel set to Indonesian, open it with **Data › From Text/CSV** so the columns are separated.

A CSV holds one table only: per period for sales, per outlet for profit and loss, per day and outlet for tax. The other reports have one row per product, ingredient, correction or person. JSON holds everything, including the totals. Read columns by name, because the tax report has two columns for each tax.

## Good to know

- **Past days can change**, because offline sales arrive late and sales get cancelled. Fetch the last few days again, not only yesterday.
- The sales report can be grouped with `interval`: `day`, `week`, `month` or `none`. Days without sales do not appear.
- A deposit only counts when its order is fully paid. `deposits_held` shows the deposits being held.
- The tax report covers only Kasir (the till app) and tables, without online orders.
- In profit and loss, `gross_profit` and `net_profit` are `null` as long as any item sold has no cost. `missing_costs` names those items.
- The product and corrections reports hold at most 5,000 rows. Anything larger is refused, `400 report_too_large`, not cut off: use fewer days, or choose one outlet.
- Corrections show who made them (`staff_name`) and who approved them (`approver_name`). `reason` needs the right **Data pelanggan** (Customer data).
- `history_from` is the history limit of the shop's plan. `from` in the answer is the first day that was really counted, so compare it with what you asked for.
