# Zareen Mahal: palace hotel, restaurant and café concept

Plain HTML, CSS and JavaScript, no build step. Run `python3 -m http.server` and open the address it shows. Opening `index.html` directly also works, but shows the flat table card, because browsers block 3D files opened from disk.

| File | What it holds |
|---|---|
| `config.js` | Public address, table count, tax, Wi-Fi, social links |
| `menu.js` | Every dish: price, ingredients, allergens, spice, portion, pairing, photo |
| `styles.css` | Colours at the top; backgrounds near the end |
| `orders.js` | Carries orders between phones and the kitchen |
| `pay.js` | The bill and ways to pay |
| `kitchen.js` | Staff screen, at `#kitchen` |
| `server.js` | Small server for real use: receives orders, protects the kitchen with a PIN |
| `depth.js` | The walk in: gate, palace, golden door and courtyard services. Turning photos |
| `walk.js` | Draws that walk through real photos, with depth, water and opening doors |
| `auto.js` | Moves the sections on by themselves |
| `motion.js` | If a device has animations turned off, offers a Play button instead |
| `ride.js` | Plays the whole page from top to bottom, again and again. Any touch stops it for 20 seconds (`REST`). The plan is at the end of `index.html`; remove `Ride.start` there to switch it off |
| `pair.js`, `pair.css` | The guest’s phone and the kitchen screen together on the main page. A sample that plays itself and sends nothing |
| `scene.js` | The 3D table card and phone (three.js) |
| `photos.js` | Real depth in every photo. Uses the maps in `img/depth/` |
| `hall.js` | The kitchen tour: moves by itself and lights up what each line describes |
| `site.js` | Rooms, occasions, menu filters, booking form |
| `smooth.js` | Softer mouse-wheel scrolling |
| `forms.js` | Shapes shared by the 3D table and hall |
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

### When guests pay
`payFirst` in `config.js` sets the style for the whole site:

- `false`: the guest picks **Pay now and order** or **Order now, pay later**.
- `true`: the kitchen receives an order only once it is paid. The server enforces this.

To present the pay-first style without changing settings, use a table address ending in `-prepay`, such as `#table-7-prepay`. The switch in the "Order at table" section does this for you.

If a paid order is cancelled, the kitchen screen shows a refund notice. Refund it in Razorpay or in person.

### Payments
Cash, card machine and charge-to-room work as soon as the server runs: staff see the request and press **Mark paid**. Staff must check the room number and surname against the booking before accepting a room charge.

UPI, cards, net banking and wallets need the business's own Razorpay account:

1. Get API keys from the Razorpay dashboard and start the server with `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Use the `rzp_test_` keys first.
2. Add a webhook to `https://your-domain.com/api/razorpay` for `payment.authorized` and `payment.captured`, and set the same secret as `RAZORPAY_WEBHOOK_SECRET`. It records payments even if the guest's phone loses signal.
3. Make a test payment and a small real one, then refund it, before opening to guests.

Keep the keys out of the code and out of git. Refunds are made in the Razorpay dashboard. Each bill covers the orders sent from one phone.

Without the server, the hosted preview shares orders only between people who may edit it, and a plain copy keeps them in one browser.

## Before going live
1. Choose the domain first, then print the cards: each QR code contains the address.
2. Anyone who has a table's address can open it from anywhere, so staff should glance at the table before cooking, and use Cancel if nobody is there.
3. The bill on the phone is not a GST tax invoice. Issue that from the billing system, and set the right `taxRate` with the client's accountant.
4. The safety and insurance section is sample text. Publish only what the hotel really provides, with its insurer's name, limits and terms. The same goes for free stays, transfers and wedding capacities.
5. Replace the fictional name, menu, allergens, prices, links, Wi-Fi and photos. The kitchen must confirm all allergen information.

Photos: [Unsplash](https://unsplash.com/license) and [Pexels](https://www.pexels.com/license/). Fonts: Marcellus, Mulish, Rozha One (OFL). QR: qrcode-generator (MIT). 3D: three.js (MIT). Depth maps: made with Depth Anything V2 Small (Apache 2.0). The 3D parts switch off for visitors who ask for reduced motion or data saving, and on devices without WebGL 2. The table page never loads them.

## Changing a photo

Each photo in `img/` has a depth map with the same name in `img/depth/` (white is near, black is far). If you replace a restaurant photo, also adjust the `NOTICE` positions at the top of `hall.js`, which say where the light falls. The same goes for `SPOT` in `depth.js` and the courtyard photo. If you replace any photo, make a new depth map with any depth-estimation tool and save it under the same name. A photo without a map shows flat. The three restaurant photos must have one, or the hall falls back to normal photos.
