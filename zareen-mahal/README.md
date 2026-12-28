# Zareen Mahal: palace hotel, restaurant and café concept

Plain HTML, CSS and JavaScript, no build step. Open `index.html`, or run `python3 -m http.server`.

| File | What it holds |
|---|---|
| `config.js` | Public address, table count, tax, Wi-Fi, social links, order endpoint |
| `menu.js` | Every dish: price, ingredients, allergens, spice, portion, pairing, photo |
| `styles.css` | Colours at the top; backgrounds near the end |
| `cards.html` | Staff page: print QR cards, write NFC tags (Chrome on Android) |

## How table ordering works
Each table has its own address, `index.html#table-7`. The QR code contains that address and the NFC tag stores the same one, so either opens the table page with no app. Any NDEF tag works (NTAG213 is enough).

## Before going live
1. Host the folder and set `siteUrl` in `config.js`. Do this before printing cards.
2. Set `orderEndpoint` to a service that receives orders. Until then orders are a demo and go nowhere. That service must check prices, and confirm the guest is really at the table, because anyone with the address can open it.
3. Replace the fictional name, menu, allergens, prices, links, Wi-Fi and photos. The kitchen must confirm all allergen information.

Photos: [Unsplash](https://unsplash.com/license). Fonts: Marcellus, Mulish, Rozha One (OFL). QR: qrcode-generator (MIT).
