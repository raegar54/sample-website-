# Zareen Mahal: palace hotel, restaurant and café concept

Plain HTML, CSS and JavaScript, no build step. Open `index.html`, or run `python3 -m http.server`.

| File | What it holds |
|---|---|
| `config.js` | Public address, table count, tax, Wi-Fi, social links |
| `menu.js` | Every dish: price, ingredients, allergens, spice, portion, pairing, photo |
| `styles.css` | Colours at the top; backgrounds near the end |
| `orders.js` | Carries orders between phones and the kitchen |
| `kitchen.js` | Staff screen, at `#kitchen` |
| `server.js` | Small server for real use: receives orders, protects the kitchen with a PIN |
| `cards.html` | Staff page: print QR cards, write NFC tags (Chrome on Android) |

## How table ordering works
Each table has its own address, `index.html#table-7`. The QR code contains that address and the NFC tag stores the same one, so either opens the table page with no app. Any NDEF tag works (NTAG213 is enough).

## Running it with real guests
Needs Node 18 or later. There is nothing to install.

    KITCHEN_PIN=choose-a-long-pin PUBLIC_URL=https://your-domain.com node server.js

- Guests open `/#table-7`, staff open `/#kitchen` and enter the PIN.
- `PORT` defaults to 8080. Put HTTPS in front of it, and set `TRUST_PROXY=1` if that is a proxy you control.
- Orders are appended to `data/orders.jsonl`, so they survive a restart. Use a host with a permanent disk and run a single copy.
- The server ignores prices sent by phones and works them out from `menu.js`. Restart it after editing the menu.

Without the server, the hosted preview shares orders only between people who may edit it, and a plain copy keeps them in one browser.

## Before going live
1. Choose the domain first, then print the cards: each QR code contains the address.
2. Anyone who has a table's address can open it from anywhere, so staff should glance at the table before cooking, and use Cancel if nobody is there.
3. Payment is not included. Guests ask for the bill and pay staff.
4. Replace the fictional name, menu, allergens, prices, links, Wi-Fi and photos. The kitchen must confirm all allergen information.

Photos: [Unsplash](https://unsplash.com/license). Fonts: Marcellus, Mulish, Rozha One (OFL). QR: qrcode-generator (MIT).
