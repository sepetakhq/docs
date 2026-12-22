---
title: Payments
description: What to show for each payment method, fees the buyer pays, and what to do when a payment fails to open.
sidebar_position: 7
---

# Payments

## Choosing a payment method

Show `commerce.payment_methods` from `GET /storefront/config`, and send the `code` of the choice as `payment_method` in the draft.

- Show `name` as it is; the name of the shop's bank account is already complete, for example "Transfer SeaBank".
- `logo_url` is there for payment methods we know. Not there? Show the name.
- `min_order_total` and `max_order_total` are limits for the items plus shipping cost, after all discounts. `0` means no limit. Disable a choice that is outside the limits, and say why.

### Fees the buyer pays

If the shop passes the fee to the buyer, `fee_flat` or `fee_basis_pt` is more than 0. Show an estimate when the buyer chooses, so the total does not suddenly go up:

```js
const estimate = (payable, m) => m.fee_flat + Math.ceil((payable * m.fee_basis_pt) / 10000);
```

`payable` is the items plus shipping cost, after all discounts. The exact number is `payment_fee` in the draft, and it is already included in `total`.

## Showing the payment

The verify answer and `GET /orders/track/{token}` carry `payment`. **Look at `payment.kind`, not `payment.method`**: the same payment method can come in another form.

| `kind`            | Show                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| `qr`              | `qr_payload` as a QR code                                                                                             |
| `qr_image`        | The image at `qr_image_url`. Do not turn its address into a QR                                                        |
| `va`              | `va_bank` and `va_number`                                                                                             |
| `redirect`        | Take the buyer to `redirect_url`                                                                                      |
| `manual_transfer` | `manual_bank`, `manual_account_number` and `manual_account_holder`                                                    |
| `manual_qris`     | The image at `manual_qr_image_url`, and ask the buyer to type `amount`                                                |
| `manual_whatsapp` | A `wa.me` link to `manual_whatsapp_phone`, with a message you write yourself. The number is already in the form `62…` |
| Anything else     | A link to your order page                                                                                             |

**Show `payment.amount` exactly, to the last rupiah.** For `manual_transfer` and `manual_qris`, that number contains `order.unique_code`, and the shop recognises the transfer by it.

`expires_at` is the payment deadline, if there is one.

## The payment has not opened

An order can exist without a `payment`, or with an empty `kind`. Call `POST /orders/track/{token}/payment` with no body to open it again. If the old one can still be paid, that is what comes back. At most five times per order per hour.

## Manual transfer

For `manual_*`, the shop matches the money itself. Provide an "I have paid" button that calls `POST /orders/track/{token}/payment/claim` with no body. `buyer_claimed_at` is filled, and the deadline is extended once, by 24 hours. The status changes after the shop confirms.

Refusals and what to do are in [Errors](/pos/storefront/errors#payment).
