# unsolicited.world

UNSOLICITED. is a film studio out of Leeds, UK. Static site, no build step.

## How it is put together

Everything served lives in `public/`:

- `index.html` is the shell: the words, the styles, the sections you scroll through.
- `js/films.js` is the manifest: Elouise, and the unnamed shapes in the river.
- `js/place.js` is where you are: the opening, the camera, what rises when, going into a film.
- `js/scenes.js` draws the three places: the ring, the valley, Elouise's world.
- `js/engine.js` is the WebGL2 underneath, and what happens when a phone takes it away.
- `js/flow.js` is the course of the river and the colours of its heat.
- `js/sound.js` is the sound. It never starts without a tap.
- `img/` holds the pictures, the rock (lit once for each light), the lava's skin, and the stills used where WebGL is missing.

Nothing loads from anywhere else.

## How far up a title has come

Each entry in `js/films.js` has `risen`, from 0 (under the lava) to 1 (clear of it). Elouise is at 0.9.
The unnamed shapes climb a little every day by themselves, up to `most`.

One named film stands at the front for now. A second needs its own slab and its own world.

## See it locally

    python3 -m http.server --directory public

## Deploy

Cloudflare Workers static assets, Worker name `unsolicited`. `wrangler.jsonc` serves `public/`.
It also lists both addresses, with and without www; Cloudflare makes the DNS records from that list.
There is no build command. The deploy command is `npx wrangler deploy`.
