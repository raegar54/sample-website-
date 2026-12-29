# Ember & Oak — café website concept

A single-page demo site. Plain HTML, CSS and JavaScript, with no build step.

## Preview
Run `python3 -m http.server` and visit http://localhost:8000. Opening `index.html` directly also works, but shows still photos instead of the moving tours, because browsers block those for local files.

## Adapting it for a client
- **Menu, prices, veg / egg / non-veg marks:** `menu.js`
- **Name, address, hours, headings:** `index.html`
- **Excuses, date ideas, occasions, rooms, closing notes:** the lists in `script.js`
- **Colours and fonts:** the `:root` block in `styles.css`
- **Photos and textures:** `assets/img/`, keeping the same names. Each photo with depth also has a grey depth map in `assets/img/depth/`; delete the map if you replace the photo and it will show flat.
- **The tours:** the places, words and ring positions are in `arrive.js` (services) and `tours.js` (couples and house). Positions are parts of the photo, from its top left corner, so adjust them when you change a photo.

## How it is built
- `arrive.js`: the walk in from the street, which plays by itself, and floating embers
- `tours.js`: places for couples and the corners of the house
- `walk.js`: draws those walks through photos, with depth, opening doors and coloured rings
- `auto.js`: moves the other sections on by themselves
- `motion.js`: if a device has animations turned off, offers a Play button instead
- `ride.js`: plays the whole page from top to bottom, again and again. Any touch stops it for 20 seconds (`REST`). What it shows in each section is listed at the end of `index.html`. Remove `Ride.start` there to switch it off
- `pair.js`, `pair.css`: ordering from the table. Shows the guest’s phone and the kitchen screen together, and opens full screen at `#table-7`. A sample: orders stay on the page. Its settings are near the end of `index.html`
- `photos.js`: photo depth. `smooth.js`: softer mouse-wheel scrolling
- With reduced motion, no WebGL or a data saver, everything falls back to still photos and plain layout.

## Before going live
- The brand, address, phone number, prices and services are placeholders. Replace them with what the café really offers, including parking, the smoking terrace and room sizes. Check local rules on smoking areas.
- Allergen and diet marks must be confirmed by the kitchen.
- The reservation form sends nothing. Connect it to a form service, booking system or WhatsApp.

## Credits
Photos from [Unsplash](https://unsplash.com/license) and [Pexels](https://www.pexels.com/license/). Fonts: Caprasimo, Figtree and Kalam (SIL Open Font License).
