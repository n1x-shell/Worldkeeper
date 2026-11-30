# World maps, drawn

Status: **steps 1 and 2 done (1.1.1)**, 30 November 2026.

The owner asked for a world map "built from the ground up, as a procedural, customizable world map generator" that comes out "with the same style as" the Oros world map, which is a hand illustration.

## What was decided (30 November 2026)

Two trial maps were made by code and shown beside the Oros map. They share its manner (parchment, sepia ink, hatched mountains, drawn forests, a dark sea, red broken borders, cities on name plates) and are plainer: cities are symbols and there are no one-off landmarks. The owner chose:

1. **Build on the trial**, and keep improving the drawing as part of the work.
2. **As 1.1, now**, though 1.0.0 was the version the features stopped at.
3. **All four kinds of control:** the shape of the world; names from the world's records; changing a map by hand; landmark symbols to place.

No art from elsewhere is used: everything on a sheet is drawn by the app, and its lettering is the app's own two faces.

## Steps, one release each

| Step | Release | Status |
| --- | --- | --- |
| 1. The generator and its drawing: five shapes of world, sea, mountains, woods, realms and towns; draw another; picture, drawing, and a map in the Atlas | 1.1.0 | Done. Looked at as pictures; not printed, and not used by a GM |
| 2. Names from the world's records: each land, realm, city and the sea named and tied to a record; a world's records put on the map in one go; pins on the Atlas map that open them; a map kept with its choices and drawn again in place | 1.1.1 | Done. Tried against the Oros library (36 records placed, 12 that would not fit); not used by a GM |
| 3. Changed by hand: move and rename a city, redraw a coast or a border, clear a wood, raise a range | | To do |
| 4. Landmarks to place: a great tree, an arena, a floating isle, ruins, a tower, a port, each drawn in code; and a richer drawing of cities | | To do |

## Decided while building step 2

No question was put to the owner for these; each can be changed.

- **Naming a part does not move the map.** A made-up name is always drawn from the map's chances first, whether or not it is used, so a map by number is the same map with or without names.
- **At most 10 realms and 14 lesser towns on a sheet.** Oros has 13 regions and 35 settlements, so 12 of its records do not fit on one map; the page says so.
- **Where records go when put on in one go:** a realm on the land (continent) it belongs to; a city in the realm its record is kept under where that realm has a place, otherwise on its own land; never on a land that is another's by name.
- **Drawing another moves the land under the names.** A part keeps its number, not its place, so after "Draw another" a GM should look again at which name is where. The page says so when any part is a record.
- **Realms get a pin, not an outline.** The Atlas can hold a region's outline; this step does not draw one from the map's borders.

## What it cannot do

It will not make the Oros map. That sheet's great tree, its arena and its floating islands are single drawings by a hand; a generator repeats symbols. Step 4 narrows the gap and will not close it.

## Not verified

- A sheet printed on paper.
- The lettering in a saved drawing (SVG) opened in programs other than a browser.
- Use by a GM.
