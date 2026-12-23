# unsolicited.world

UNSOLICITED. A film studio out of Leeds, UK. Static site, no build step.

## How it is put together

Everything served lives in `public/`:

- `index.html` is the shell: the words, the styles, the sections you scroll through.
- `js/films.js` is the manifest: Elouise, The Footballer (`next`), and the unnamed shapes in the river.
- `js/place.js` is where you are: the opening, the camera, what rises when, going into a film.
- `js/scenes.js` draws the three places: the ring, the valley, Elouise's world.
- `js/engine.js` is the WebGL2 underneath. One canvas. It keeps the picture smooth first and sharp second, and builds everything again if a phone or laptop takes the graphics away.
- `js/flow.js` is the course of the river and the colours of its heat.
- `js/loops.js` is the filmed version, for a machine that will not draw the place live. Each part is filmed by itself and it moves them from the scroll.
- `js/check.js` is the check panel, below.
- `js/sound.js` is the sound. It is put away for now: nothing loads it.
- `img/` holds the pictures, the rock (lit once for each light), the lava's skin, and a still of each place.
- `parts/` holds the filmed parts, in a wide cut and a tall one: the ring, the river, the slab, her world.

Nothing loads from anywhere else.

## The rule: the scroll is the hand

Where the camera is, how far the ring has opened and how far a title is out of the lava all come straight from the scroll position. No easing, no speed limits, no clips that play through. Stop anywhere and it stays there, still burning. Only two things run by themselves: the opening, if nobody touches it, and a title cooling once it is clear.

Before the end, whatever is standing goes back down into the lava. The last view is the volcano and the river, with no words but the name at the top.

## Who gets what

- **Live**: anything with working WebGL2.
- **Filmed**: no WebGL2, graphics that are only being imitated, or a machine that cannot keep up at the smallest size. The same place and the same scroll, made of filmed parts. AV1 in ten bits, or H.264 (`-h264`) where a browser cannot play that.
- **Calmer**: a computer set to reduce motion gets the live version at 0.6 speed, and dissolves through the ring where everybody else walks.

If the wall, the camera, the river, Elouise's frame or the shin pads change, the films and stills need taking again.

## When somebody says it looks wrong

Open `unsolicited.world/?check` on that machine. A panel in the corner says whether it is live or filmed and why, which graphics card, whether motion is reduced, the frame rate, and the sharpness.

`unsolicited.world/?live` shows the live version in full, whatever the computer asks for.

## How far up a title has come

Each entry in `js/films.js` has `risen`, from 0 (under the lava) to 1 (clear of it). Elouise is at 0.9. The Footballer is at 0.66: it has no frame, the shin pads themselves stand in the river.
The unnamed shapes climb a little every day by themselves, up to `most`.

One named film stands at the front for now. A second needs its own slab and its own world.

## The way back

At the end of the river somebody can leave a mark: an email address, for word when something rises. It posts to the Formspree address in `word`, at the top of `js/films.js`. While that is empty nobody sees it. `unsolicited.world/?mark#sky` shows it anyway, and sends nothing.

## See it locally

    python3 -m http.server --directory public

## Deploy

Every push to `main` goes live. Cloudflare Workers static assets, Worker name `unsolicited`. `wrangler.jsonc` serves `public/`.
It also lists both addresses, with and without www; Cloudflare makes the DNS records from that list, so keep both there.
The `?v=` on the scripts in `index.html` changes with them, so nobody gets half of one version and half of another. Change it when you change a script.
There is no build command. The deploy command is `npx wrangler deploy`.
