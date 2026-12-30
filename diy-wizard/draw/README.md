# Cabinet drawings

Our own drawing of every cabinet in the DIY shop, always in white, so the picture is about the layout and not the color.

- `../draw.js` builds a cabinet from its catalog facts (item number, sizes, doors, drawers) for each of the four lines.
- The folders here hold still pictures it made: `<line>/<product id>.webp` closed, `-in.webp` open. `cnc5` is Luxor with 5-piece drawer fronts.
- `make.py` makes them. Run it after changing `draw.js` or adding cabinets to the catalog.
- "More information" on the page loads three.js and `draw.js` to turn and open the same cabinet. No sizes or line drawings on the picture: Corbin does not want the site to make technical drawings.

Layouts come from the CNC spec book and the STRUCTURE|3 catalog. Where a maker doesn't give a shelf count, `shelves()` in `draw.js` marks it `sure: 0` and the page says the layout is typical.
