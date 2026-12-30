---
title: Tools
description: All Sepetak MCP tools by job, and which ones ask for approval first.
sidebar_position: 4
---

# Tools

The assistant chooses its own tools. This list shows what you can ask for, and is for those who build their own assistant. **Read** is available with both kinds of access; **Change** only with **Baca & ubah** (Read & change).

The ⚠ mark means the tool overwrites or deletes something. Many apps ask for your approval before they run it.

## Shops and summary

| Tool                   | For                                                                     | Access |
| ---------------------- | ----------------------------------------------------------------------- | ------ |
| `list_shops`           | The connected shops and their access                                    | Read   |
| `get_business_summary` | A summary of all shops at once                                          | Read   |
| `get_shop_overview`    | The plan, payment methods, couriers, announcement and taxes of one shop | Read   |
| `list_outlets`         | Outlets, their time zone, opening hours and taxes                       | Read   |
| `set_announcement`     | The announcement in the online shop                                     | Change |

## Products

| Tool                                                         | For                                                                 | Access   |
| ------------------------------------------------------------ | ------------------------------------------------------------------- | -------- |
| `list_products`, `get_product`                               | Finding and reading products, also by code                          | Read     |
| `list_categories`                                            | Categories                                                          | Read     |
| `create_product`, `create_products`                          | New products, one or [up to 20](/pos/ai/products#add-many-products) | Change   |
| `update_product`, `update_variant`                           | Changing only what is sent, one product or one variant              | Change ⚠ |
| `change_prices`                                              | [Many prices](/pos/ai/products#change-many-prices), with a preview  | Change ⚠ |
| `set_variants`, `set_product_choices`                        | Replacing all variants, or all modifiers                            | Change ⚠ |
| `duplicate_product`                                          | Copying a product                                                   | Change   |
| `archive_product`                                            | Archiving                                                           | Change ⚠ |
| `restore_product`                                            | Restoring an archived one                                           | Change   |
| `open_photo_box`, `create_photo_upload`, `add_product_photo` | [Product photos](/pos/ai/products#product-photos)                   | Change   |
| `create_category`                                            | A new category                                                      | Change   |
| `update_category`, `delete_category`                         | Changing or deleting a category                                     | Change ⚠ |

## Stock

| Tool                                                   | For                                                                                                                              | Access   |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `get_stock`, `list_low_stock`                          | Stock per outlet, and what is almost out                                                                                         | Read     |
| `get_stock_history`                                    | Items in and out                                                                                                                 | Read     |
| `get_daily_stock`                                      | The **Stok hari ini** (Stock today) sheet of one outlet                                                                          | Read     |
| `list_transfers`                                       | The last 100 transfers between outlets                                                                                           | Read     |
| `list_productions`                                     | Today's **Catat produksi** (Record production)                                                                                   | Read     |
| `receive_stock`                                        | Items that arrive, also for a purchase order. Their purchase price becomes the cost, and `total` becomes **Belanja** (Purchases) | Change   |
| `record_waste`                                         | Damaged or lost items                                                                                                            | Change   |
| `adjust_stock`                                         | Setting the stock quantity                                                                                                       | Change ⚠ |
| `create_transfer`, `send_transfer`, `receive_transfer` | Moving items between outlets, or asking for them. Less than the draft can be sent                                                | Change   |
| `cancel_transfer`                                      | Cancelling. Items already sent go back to the sender                                                                             | Change ⚠ |
| `set_recipe`                                           | Replacing a recipe. Needs **Resep & bahan baku** (Recipes & ingredients)                                                         | Change ⚠ |
| `record_production`                                    | Recording production                                                                                                             | Change   |
| `cancel_production`                                    | Cancelling today's production, before the result is sold or moved                                                                | Change ⚠ |

## Suppliers and purchase orders

Needs **Pemasok & pesan barang** switched on, except `correct_received` on a transfer. Creating and changing a purchase order also needs the plan Tumbuh or Skala.

| Tool                    | For                                                        | Access   |
| ----------------------- | ---------------------------------------------------------- | -------- |
| `list_suppliers`        | Suppliers, and what is still owed                          | Read     |
| `list_purchase_orders`  | Purchase orders                                            | Read     |
| `save_supplier`         | Adding, changing or archiving a supplier                   | Change ⚠ |
| `create_purchase_order` | Creating a purchase order                                  | Change   |
| `update_purchase_order` | Changing its note or items                                 | Change ⚠ |
| `cancel_purchase_order` | Cancelling                                                 | Change ⚠ |
| `bill_purchase_order`   | Filling in the invoice total of a received purchase order  | Change   |
| `correct_received`      | Correcting what arrived, on a purchase order or a transfer | Change ⚠ |

A saved purchase order counts as ordered. The assistant sends nothing to the supplier: it gives you the text and a WhatsApp link to send yourself.

## Orders and customers

| Tool                                         | For                                                                             | Access   |
| -------------------------------------------- | ------------------------------------------------------------------------------- | -------- |
| `list_orders`, `get_order`                   | Online, Kasir (the till app) and table orders                                   | Read     |
| `list_reservations`                          | Reservations for one day, or up to 31 days                                      | Read     |
| `list_customers`, `get_customer`             | Customers                                                                       | Read     |
| `create_pay_link`                            | A bill with a pay link, also with a deposit. Needs **Link bayar** (Pay link)    | Change   |
| `ship_order`, `update_awb`, `complete_order` | Shipping with a tracking number, correcting the tracking number, and completing | Change   |
| `cancel_order`                               | Cancelling an order that has not been paid at all                               | Change ⚠ |
| `update_customer`                            | The customer's name only                                                        | Change   |

## Promotions

| Tool                                                          | For                              | Access   |
| ------------------------------------------------------------- | -------------------------------- | -------- |
| `list_promotions`                                             | Promotions and vouchers          | Read     |
| `create_promotion`, `restore_promotion`, `reorder_promotions` | Creating, restoring and ordering | Change   |
| `update_promotion`, `archive_promotion`                       | Changing or archiving            | Change ⚠ |
| `get_loyalty_settings`                                        | Points settings. Owner only      | Read     |

## Reports and money

| Tool                                                           | For                                                                                  | Access   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------- |
| `get_sales_summary`                                            | Sales and best-selling products                                                      | Read     |
| `get_profit_report`, `get_tax_report`, `get_commission_report` | Profit and loss, tax, and commission                                                 | Read     |
| `get_corrections_report`                                       | **Batal & diskon** (Cancellations & discounts), and who approved them                | Read     |
| `get_usage_report`                                             | **Pemakaian bahan** (Ingredient usage)                                               | Read     |
| `get_balance`, `list_balance_history`, `list_withdrawals`      | Saldo (the balance held by Sepetak) and withdrawals. The bank account is never shown | Read     |
| `list_expenses`, `get_expense`                                 | Expenses                                                                             | Read     |
| `record_expense`, `pay_expense`, `restore_expense`             | Recording, paying and restoring                                                      | Change   |
| `update_expense`, `delete_expense`                             | Changing or deleting                                                                 | Change ⚠ |

Most tools that overwrite something return the old content in `previous`, so it can be put back. `adjust_stock`, `set_variants` and `update_category` do not: ask the assistant to read the content first.
