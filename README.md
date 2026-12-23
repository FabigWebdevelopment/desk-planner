# Desk Planner

Will two 27 inch monitors fit on a 120 cm desk? Drag them there and see. With a 2 cm gap between them they need 125 cm, so 2.5 cm stick out on each side.

**[Open the planner](https://fabigwebdevelopment.github.io/desk-planner/)** · [auf Deutsch](https://fabigwebdevelopment.github.io/desk-planner/?lang=de)

![Desk seen from above with a tape measure along two edges. Two monitors reach past the left and right edge and are outlined in red.](screenshot.png)

- Place up to 24 items on a desk of your size, in centimetres or inches, in English or German.
- See what reaches past an edge and what overlaps, and by how much.
- Mark a monitor as mounted on an arm. The space below it is then free for a keyboard or laptop.
- Move items by mouse, touch or arrow keys.
- Share a plan as a link or save the drawing as SVG. The plan sits behind the `#` of the address, which browsers do not send to the server.

There is no account, no tracking and no dependency.

## Measuring

Measure the outside of each case. The diagonal says little about the width a monitor needs, and the depth is that of the stand plus plugs. The monitor buttons start with the width of the visible panel plus 17 mm for the frame, which gives 61.5 cm for 27 inches at 16:9. Treat that as a first guess.

The planner compares rectangles seen from above. It knows nothing about load, clamps, screen height, viewing distance or legroom.

## Run it yourself

The page is plain HTML, CSS and JavaScript without a build step. It needs a web server because browsers do not load modules from `file://`.

```sh
git clone https://github.com/FabigWebdevelopment/desk-planner.git
cd desk-planner
python3 -m http.server 8000   # then open http://localhost:8000
node --test                   # Node.js 22 or newer
```

`planner.js` holds the geometry and the link format and has no DOM access, so you can use it on its own.

```js
import { example, problems } from "./planner.js";

problems(example());
// [ { type: 'edge', index: 0, side: 'left', mm: 25 },
//   { type: 'edge', index: 1, side: 'right', mm: 25 } ]
```

## Licence

The code is under the [MIT licence](LICENSE). The [Barlow](https://github.com/jpt/barlow) typeface in `fonts/` is under the [SIL Open Font License](fonts/OFL.txt).

## Who makes this

Ad for our own site. The planner comes from pcsetup24. As an Amazon Associate, pcsetup24 earns from qualifying purchases. Its [desk setups](https://pcsetup24.com/us?ref=creator) are parts lists sorted by budget, also [in German](https://pcsetup24.com/de?ref=creator).

There is also a [spreadsheet in German](https://docs.google.com/spreadsheets/d/1-TxHX3drfwX1zyM9Ok1X2UwJMvSjKsileABfVEIKmTY/copy) for the budget, the desk size and the yearly power cost. The link makes your own copy in Google Sheets.
