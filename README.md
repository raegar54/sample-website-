# Ember & Oak — café website concept

A single-page demo site. Plain HTML, CSS and JavaScript, with no build step.

## Preview
Run `python3 -m http.server` and visit http://localhost:8000. Opening `index.html` directly also works, but without the 3D model and photo depth, because browsers block those for local files.

## Adapting it for a client
- **Menu, prices, veg / egg / non-veg marks:** `menu.js`
- **Name, address, hours, headings:** `index.html`
- **Excuses, date ideas, occasions, rooms, closing notes:** the lists in `script.js`
- **Colours and fonts:** the `:root` block in `styles.css`
- **Photos and textures:** `assets/img/`, keeping the same names. Each photo with depth also has a grey depth map in `assets/img/depth/`; delete the map if you replace the photo and it will show flat.
- **The 3D café:** `house.js`

## How it is built
- `arrive.js`: the oak doors, the scroll from street to room, floating embers
- `house.js`: the 3D model that tours the rooms (three.js, in `assets/vendor/`)
- `photos.js`: photo depth. `smooth.js`: softer mouse-wheel scrolling
- With reduced motion, no WebGL or a data saver, everything falls back to still photos and plain layout.

## Before going live
- The brand, address, phone number, prices and services are placeholders. Replace them with what the café really offers, including parking, the smoking terrace and room sizes. Check local rules on smoking areas.
- Allergen and diet marks must be confirmed by the kitchen.
- The reservation form sends nothing. Connect it to a form service, booking system or WhatsApp.

## Credits
Photos from [Unsplash](https://unsplash.com/license) and [Pexels](https://www.pexels.com/license/). Fonts: Caprasimo, Figtree and Kalam (SIL Open Font License). 3D: [three.js](https://threejs.org) (MIT).
