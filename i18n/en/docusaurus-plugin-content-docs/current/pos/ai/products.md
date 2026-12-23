---
title: Photos and many products
description: Adding photos through an AI assistant, adding 20 products at once, and changing many prices with a preview.
sidebar_position: 3
---

# Photos and many products

## Product photos

Just ask: "add photos to my products".

| Where                                          | How                                                                                                                                           |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude in a browser, ChatGPT                   | `open_photo_box` shows a box in the chat. Choose a photo for each product, then tap **Simpan** (Save).                                        |
| Claude Code, Codex, and others with a terminal | `create_photo_upload` gives an address to upload one file with `PUT`, valid for 15 minutes. Then `add_product_photo` with its `upload_key`.   |
| Any app                                        | `add_product_photo` with `photo_url`: a public `https` link straight to the image. Google Drive or Dropbox sharing links are usually refused. |
| The box does not appear                        | Open the product page in the backoffice. `open_photo_box` gives the link.                                                                     |

- JPEG, PNG or WebP, at most 10 MB.
- Your first photo replaces the **foto contoh** (sample photo). After that, old photos stay, and a new one becomes the cover through the box or `cover: true`.
- The number of photos per product depends on the plan. When it is full, the answer is `plan_limit`.
- A photo attached in the chat can be used directly in ChatGPT. Claude does not pass it on, so choose it through the box.

## Add many products

`create_products` creates 1 to 20 products at once, complete with variants, opening stock, cost and modifiers. The answer is per product:

| Result       | Meaning                                                     |
| ------------ | ----------------------------------------------------------- |
| `created`    | Created                                                     |
| `exists`     | The name already exists, not changed                        |
| `incomplete` | Still a draft without its variants. Fix it, then send again |
| `refused`    | Refused, with the reason                                    |
| `not_tried`  | Not tried yet                                               |

Sending the same list twice is safe. New products become drafts, unless `publish` is `true`.

## Change many prices

`change_prices` selects products with `category_key`, `product_ids` or `all`, plus `percent` or `amount`. It also takes `prices`, a list of exact prices. At most 100 prices.

1. The first call changes nothing. It returns all the old and new prices, and a `confirm` code.
2. The second call, with the same input and that code, changes all of them or none.

Did a price change between the two, or was the change already made? The answer is `price_moved`, so an increase never happens twice. A `prices` list that is already in effect answers `already_applied`.
