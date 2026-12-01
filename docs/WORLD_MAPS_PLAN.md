# World maps, drawn

Status: **all four steps done (1.1.3)**, 30 November 2026; the map of Oros and the page worked over since, and every map drawn with engravings (1.1.5, 1 December 2026).

The owner asked for a world map "built from the ground up, as a procedural, customizable world map generator" that comes out "with the same style as" the Oros world map, which is a hand illustration.

## What was decided (30 November 2026)

Two trial maps were made by code and shown beside the Oros map. They share its manner (parchment, sepia ink, hatched mountains, drawn forests, a dark sea, red broken borders, cities on name plates) and are plainer: cities are symbols and there are no one-off landmarks. The owner chose:

1. **Build on the trial**, and keep improving the drawing as part of the work.
2. **As 1.1, now**, though 1.0.0 was the version the features stopped at.
3. **All four kinds of control:** the shape of the world; names from the world's records; changing a map by hand; landmark symbols to place.

No art from elsewhere was used: everything on a sheet was drawn by the app, and its lettering is the app's own two faces. **The owner changed this on 1 December 2026** (Engravings, below): a sheet is now made of engravings from public-domain sets, and the app draws only what they do not cover.

## Steps, one release each

| Step                                                                                                                                                                                                                                     | Release | Status                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| 1. The generator and its drawing: five shapes of world, sea, mountains, woods, realms and towns; draw another; picture, drawing, and a map in the Atlas                                                                                  | 1.1.0   | Done. Looked at as pictures; not printed, and not used by a GM                                                |
| 2. Names from the world's records: each land, realm, city and the sea named and tied to a record; a world's records put on the map in one go; pins on the Atlas map that open them; a map kept with its choices and drawn again in place | 1.1.1   | Done. Tried against the Oros library (36 records placed, 12 that would not fit); not used by a GM             |
| 3. Changed by hand: move a city or a piece of lettering; paint land and sea, heights and lowland, woods and open ground, and a realm's ground; add a town or take one away; undo and redo                                                | 1.1.2   | Done. Tried in a browser with a mouse and with the keyboard; not with a pen or a finger, and not used by a GM |
| 4. Landmarks to place: twenty-two kinds (the six the plan named, four more, and twelve the owner asked for from the Oros worldbook's places), each drawn in code, named, tied to a record and pinned; and a richer drawing of cities     | 1.1.3   | Done. Looked at as pictures and tried in a browser; not used by a GM                                          |

## Decided while building step 2

No question was put to the owner for these; each can be changed.

- **Naming a part does not move the map.** A made-up name is always drawn from the map's chances first, whether or not it is used, so a map by number is the same map with or without names.
- **At most 10 realms and 14 lesser towns on a sheet.** Oros has 13 regions and 35 settlements, so 12 of its records do not fit on one map; the page says so.
- **Where records go when put on in one go:** a realm on the land (continent) it belongs to; a city in the realm its record is kept under where that realm has a place, otherwise on its own land; never on a land that is another's by name.
- **Drawing another moves the land under the names.** A part keeps its number, not its place, so after "Draw another" a GM should look again at which name is where. The page says so when any part is a record.
- **Realms get a pin, not an outline.** The Atlas can hold a region's outline; this step does not draw one from the map's borders.

## Decided while building step 3

No question was put to the owner for these; each can be changed.

- **The first change by hand fixes the map.** Every city and every piece of lettering is written down where it stands, and every name as it reads, so that painting moves and renames nothing. The cost: from then on the choices at the side, "Draw another" and "Put its records on the map" are held, since each would make the land anew under what was placed. "Start again from the choices" gives up the changes and keeps the names.
- **A coast and a border are painted, not drawn as lines.** The owner's words for this step were "redraw a coast or a border". A brush that raises or sinks land, and one that gives ground to a realm, do both, and keep the engraving's own way of drawing a shore. Dragging the points of a line was not built.
- **A brush changes what the map is made from, not the picture.** So rivers, roads, borders and the mountains and trees themselves are made again after each stroke, and may change near it. Rivers and roads cannot be drawn by hand.
- **A chief city can be moved but not taken away**, and realms cannot be added or removed by hand: their number is as it was when the changes began. Lesser towns can be added (to 14) and taken away.
- **Lettering can be moved, not added.** A land raised from the sea has no name of its own.
- **A map keeps its newest 800 touches of the brush**; older ones are dropped. With that many, a map takes about three times as long to make (about 0.7 s where a plain one took 0.2 s).
- **Undo is the last thirty changes by hand**, on the page only: it is not kept with the map, and it takes back names changed since the change it undoes.
- **Painting needs a pointer.** Moving a city or lettering, and taking a town away, work from the keyboard; painting and adding a town do not.

## Decided while building step 4

No question was put to the owner for these; each can be changed.

- **Ten landmarks at first, not six.** The six the plan named, and four more that cost little and are asked of most maps: a castle, standing stones, a lighthouse, a burning mountain.
- **Twelve more, at the owner's word (30 November 2026).** The owner asked which kinds of place in the Oros worldbook had no landmark. Its place records were read and sorted by kind, twelve kinds had none, and the owner said to add all of them: a battlefield, a rift, a great gate, a tomb, a vault door, a great skeleton, a cathedral, a sunken city, sea stacks, a dead wood, a forge and a lone house. Twenty-two in all.
- **A landmark is a change by hand.** Putting one down fixes the map as moving a city does, so "Draw another" cannot move the land from under it.
- **One drawing for each kind.** Two great trees on a sheet are the same tree. This is the gap with the Oros map that stays: its landmarks are each a drawing of their own.
- **Three sizes and up to 80 on a sheet, at the owner's word (30 November 2026).** It was 24 and one size. The owner saw a sheet of twenty-two with fourteen towns, found it crowded, and asked for the limit raised and the size made changeable. Each landmark is small (0.55), medium or large (1.45); all can be set at once. Eighty was my choice of number: Oros has about 65 such places.
- **Its name is written under it, and it may have none.** Its pin in the Atlas is on the landmark, not on its name.
- **Cities are drawn richer for every map,** old ones too: a map by number has the same land, cities and names as before, and its cities now have gatehouses and wall towers. A picture saved before is not changed; one drawn again is.

## Regions, not realms (30 November 2026)

The owner said the map's "Realms" should be regions. Everything a GM reads on the page and in the guide says region from 1.1.4. In the code and in what is kept with a map the lists are still named `realms`, so that maps kept by 1.1.1 to 1.1.3 open unchanged; the earlier sections of this document keep the word they were written with.

## Oros as the page's first map, a clear button, and the page made over (30 November 2026)

The owner asked for three things together: a replica of the Oros world map made in the maker "as if you manually placed each thing and shaped the map with the paint tool", as close as possible, and made the page's default; a clear button that removes everything except the water; and the interface refined, "especially where you name lands and landmarks, towns", because it felt clunky.

**The replica** (`shared/world/oros.ts`, made by a script and kept as a map changed by hand):

- **Shores:** the painted sheet in `packs/worldkeeper/maps` was read for its dark sea, and land and sea touches were laid wherever the map was not yet that shape, pass after pass, until none was wrong on a 16-unit lattice. About 2,100 touches. The frame hides the sea at the top and bottom of the painted sheet; it is carried to the edge.
- **Cities and landmarks** stand where that map's pins are. The six regions of Aetheris have their chief cities; every other settlement with a pin is a lesser town (25 of them).
- **Regions:** each region's ground is painted to the outline kept with that map (about 1,300 touches).
- **Heights and woods** are painted by eye from the sheet, about 80 touches.

Decided without asking, each of which can be changed:

- **All Kaelmar is one region, not lettered,** with Kaelholm its chief city. The painted sheet letters no region of Kaelmar and draws no border there, though the lore has six.
- **Every settlement with a pin is on it,** named, though the painted sheet letters only Ashvale, Kaelholm and Hollow Refuge. The west of Kaelmar and the Hollow Marches are crowded for it.
- **Thirteen landmarks from the pins,** small, and five more without names for what the sheet draws: the great tree by the Rootspire, the arena by Varkhaal, and three floating isles.
- **Lettering was moved off its place on the sheet** where it sat on something: the Hollow Marches, the Tyrant's Dominion, the Fractured Nexus and Kaelmar.
- **It names its parts and does not say which records they are.** App code holds no record of the bundled world by its id (a test guards that). The app's page ties each part to the record of that name in the library, where there is exactly one.
- **It is not the painted sheet.** The Rift is one symbol, not a canyon across the north-west; the cities are the app's cities; there are no clouds, no fens and no drawn roots.

**What had to change to make it possible:** a map worked by hand now takes 6,000 touches of the brush (it was 800) and they are looked up by place, so a map with thousands is made as quickly as one with none; 40 lesser towns (it was 14); a chief city and its region can be added and taken away; a land's name and the sea's can be added and taken away; and a map may have no city at all.

**Clear** (`cleared`): every city, piece of lettering, landmark and region goes, and the land is swept bare of heights and woods (`changes.bare`); the land and sea touches stay. Rivers stay too, being water.

**The page made over** (`client/src/components/WorldMapStudio.tsx`, which the app's page and the page for trying it both are): a thing is picked on the sheet and named in a bar above it; the list beside the sheet is one line a thing, in four tabs; four tools instead of eleven buttons; names are given when the typing stops, so the map is not made again at every letter. Decided without asking: **"Make a new world from the choices" drops the names**, where "Start again from the choices" kept them, since a new world under Oros's names made no sense.

## The replica compared with the painted sheet, and worked over (1.1.5, 1 December 2026)

The owner asked for the world map to be analysed and compared, and then made better. The painted sheet and the replica were set side by side at the same size, in six parts, and gone through. Both are below, the painted sheet above.

![The painted map of Oros above, and the app's map of it below](images/world-map-oros-compare.jpg)

**One measure:** taken every eight units of the sheet within the frame (31,200 places), the replica is land or sea as the painted sheet is at 97.3% of them. The rest is at the shores, which the replica draws rounder, and among the smallest islands.

| What the painted sheet has                                                                                            | The replica before                                                                                  | What was done                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| The Rift: a canyon across the north-west of Kaelmar, with Ashvale on its lip and a crack running on to the north-east | One symbol of a rift beside Ashvale                                                                 | A **chasm brush**: the canyon and the crack are painted, with a lit and hatched far wall and a dark floor. Its name is a **name alone** |
| Many small mountains, in ranges with gaps                                                                             | A few very large peaks, crossing the frame                                                          | **Drawn fine**: peaks about half the size and closer; ranges painted as many small strokes                                              |
| The Ash Barrens, stippled                                                                                             | Open ground                                                                                         | A **barrens brush**                                                                                                                     |
| The fens of the south-west: reeds, two lakes, winding rivers                                                          | Open ground; rivers ruled straight to the bottom of the sheet                                       | A **marsh brush**; two lakes painted as sea; on land swept bare, rivers wander and run only to seas on the sheet                        |
| Pines down the east of Kaelmar; the Verdant Rebirth all broad-leaved                                                  | Both a mixture, by latitude: a wedge of pines in the Verdant Rebirth                                | A **pines brush**; woods painted are broad-leaved                                                                                       |
| Lettering small and light, clear of what is drawn                                                                     | Lettering half as large again, lying on cities and landmarks, and moved from its place to make room | **Drawn fine**: lettering about three quarters the size, put back where the painted sheet has it                                        |
| Three towns and two landmarks lettered by name                                                                        | Some forty small names, many on top of one another                                                  | **Small names find room**: beneath, or beside, or above                                                                                 |
| A clean frame with a margin                                                                                           | The land running under the frame                                                                    | The map is cut at its frame                                                                                                             |
| A light on the point at Kaelholm; the Bloom spreading in the middle of Kaelmar; small islands in the Black Tides      | None                                                                                                | A lighthouse by Kaelholm; a great tree in the Bloom country; islands down to three squares kept                                         |

**What is still unlike, and was left:**

- **The drawing itself.** The painted sheet is a hand illustration: Varkhaal is a ringed fortress, Noctis a city of masks, the Rootspire a tree with a city in it, Zepharyos stands in a storm. The replica has the app's cities with the nearest landmark beside them.
- **The edges.** The painted sheet fades to mist and bare paper toward its frame, and ice in the far north. The replica's land now fades into the paper toward the frame; it has no ice.
- **Shores.** The painted sheet has broken cliffs and a plain dark sea; the replica has rounded shores with the engraving's lines round them, which the owner chose with the first trial.
- **Roads.** The painted sheet has one dotted way, from the Rift across Kaelmar, over the Black Tides and into the Hollow Marches. The replica's roads join each town to its nearest. Roads cannot be drawn by hand.
- **Rivers and waterfalls** are where the app sends them, not where the sheet has them.
- **Twenty-nine settlements and eleven landmarks are on the map that the painted sheet does not name.** They are from the Atlas map's pins. Their names are now left off the sheet (below), so only Ashvale, Kaelholm, Hollow Refuge, the Rift and the Bloodmarked Fields are lettered, as on the painted sheet; the places themselves are still drawn.
- **Kaelmar is one unlettered region**, as on the painted sheet.

**Decided without asking**, each of which can be changed:

- **Woods painted with the Woods brush are always broad-leaved** from 1.1.5. Before, a painted wood was pine or broad by where it lay. A map kept by 1.1.2 to 1.1.4 with woods painted in its north will show them broad-leaved when next drawn.
- **Fine drawing is a choice of the sheet, off unless chosen.** Oros has it on. A new world from the choices has it off.
- **The margin and the placing of small names are for every map**, so a map drawn again differs a little from its earlier picture; the map itself is the same.
- **Open ground clears marsh and barrens too**, and **Lowland closes a chasm**. There is no separate brush for either.
- **"The Rift" was lettered level** in the first of these changes, where the painted sheet letters it along the canyon. A name alone can now be turned, and the Rift's is, by 33 degrees.

## Engravings (1.1.5, 1 December 2026)

Shown the comparison above, the owner asked of the Kaelmar half, "Is this really the best we can do?" It was not. The app's own mountains, trees and cities were a few strokes each, and no amount of them reads as a hand's work. The owner then said how such a sheet is made: an "antique oblique (2.5D) ink-and-parchment" map is thousands of small hand-inked stamps layered over a textured base, and there are sets of such stamps that anyone may use. That is what 1.1.5 now does.

![The Kaelmar half of the painted map of Oros above, and the app's map of it below, drawn with engravings](images/world-map-oros-kaelmar.jpg)

**The decision this reverses.** On 27 November 2026 the owner chose that no other artist's pack be bundled (docs/BETA_PLAN.md, 7), and the first plan for world maps said the same. The owner's words on 1 December were to "stick to CC0, CC-BY, or MIT assets if you plan to bundle sprites into your app", and to avoid packs that are free for personal use but forbid commercial use or redistribution. So art from elsewhere is now bundled, on that condition. It applies to world maps; plans of places are as they were.

**What was taken, and on what terms.** Only K. M. Alexander's sets, which each say on their own page that they are distributed under "a Creative Common, No Rights Reserved License (CC0)", free for commercial work and for distributing adaptations, with no attribution required. The pages were read and the PNG packs taken from kmalexander.com on 1 December 2026. Eleven sets were looked through; seven are used:

| Set                | Made after                                                                                                                  | What is used from it                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Vischer            | The _Archiducatus Austriae inferioris_, Georg Matthäus Vischer, 1697                                                        | Forests, single trees, scrub, cities, towns, reeds; castles, a tower and a fort, churches, ruins, houses, rocks         |
| Walser             | Gabriel Walser's map of the Canton of Lucerne, 1763                                                                         | Mountains, hills, firs                                                                                                  |
| Janssonius         | Johannes Janssonius's chart of the Bay of Bengal, 1650                                                                      | Three ships, the compass                                                                                                |
| Donia              | The _Isola di Malta_, Francesco Donia, 1686                                                                                 | A ship; beacon towers, used for a lighthouse                                                                            |
| Hogenburg          | _Ierusalem_, the view of Jerusalem engraved by Frans Hogenberg in volume IV of the _Civitates Orbis Terrarum_, 16th century | A great tree, an arena, shrines on crags (for a floating isle), gates, tombs, caves, fallen figures, rocks, a bare tree |
| Braun              | City views in Georg Braun's _Civitates orbis terrarum_, 16th century                                                        | Bare trees, a gatehouse                                                                                                 |
| de Fer Battlefield | Nicolas de Fer's _Le Combat de Leuze ou de la Catoire_, a map of the battle of 1691                                         | Battles, clouds of smoke                                                                                                |

Not used, though looked at: Hyacinth (its mountains are seen from above), Müller (its cities are plans), Widman and Zatta (not needed). **Nothing was taken from Star Raven's Sketchy Cartography Brushes**, which the owner named as CC BY 3.0: the sets above were enough, and its terms were not read on its own page. Nothing was taken from the British Library or Old Book Illustrations either. No code was taken from Azgaar's generator or Watabou's; they were named as examples of the method.

**What was done to them.** A script (not in the repository) cut 135 stamps, made each smaller, turned its ink from black to the sheet's brown, and put the paper's colour under the whole of its shape. They are `client/src/assets/world/*.png`, 610 KB together, with `stamps.json` (what each shows and its size) and `SOURCES.md` (which stamp of which set each was cut from). A test checks that every picture is listed there and that nothing else is in the folder.

**The owner's four rules, and how each is kept:**

| Rule                                                                                    | How                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| An opaque mask in the paper's colour under every stamp, so overlaps do not show through | Baked into each picture: everything from the top edge of its ink down to the line its foot stands on is paper. For a ship, only above its waterline, and the strokes of the sea below are pale on the dark                                                                                                                                                                                                   |
| Strictly north to south                                                                 | Everything that stands on the land is sorted by where its foot is and drawn in that order, engravings and the app's own drawings together                                                                                                                                                                                                                                                                    |
| Clumps spaced as leaves fall, jittered, turned by chance, a tenth larger or smaller     | A wood's trees are gathered into clumps: one is put only where the wood is whole under all of it and none of its size is too near, first large and then small; what is left stands as single trees. Each clump or tree faces either way and is 0.9 to 1.1 of its size, by a number its place always gives. **Mountains are sized so but never turned**, so that the light falls on all of them from one side |
| Ink multiplied over stained parchment; coloured accents on top, not multiplied          | The sheet is drawn on flat paper; then the tones of the land, and last the stains, grain and burnt edges of the paper, are laid over everything with a multiply blend, which is the same picture as ink multiplied over stained paper and lets the masks be flat. The red lines between regions are drawn over the engravings in their own colour                                                            |

**One departure from the fourth rule:** the red lines are under the lettering and under the paper's stains, not above them. Above the lettering they would cross the names of the lands; and the stains darken them very little. They are above every engraving and every tone of the land, which is what keeps them red.

**What the app still draws itself:** the shores, rivers, pools, chasms, roads, the stipple of barrens, the lettering, the frame and the title; and a rift put down as a landmark, which is drawn as a chasm is. **No landmark is the app's earlier drawing.** At first fourteen kinds were left as they had been, hatched to sit with the engravings; the owner, shown the sheet, said they did not match and asked for them to be removed. Three more sets were taken for them, and each kind is now an engraving or is put together of several (docs/FEATURES.md lists which).

**Also changed with this:** a chasm's walls are broken rock; a pool shut within the land is grey and ruled, where it was the black of the sea; marsh is scattered clumps of reed; the sea is ruled with fine lines; the land fades into the paper toward the frame; the paper is lighter and warmer, nearer the painted sheet's; a city or landmark can be left on the map with its name off the sheet; a name alone is in capitals and can be turned.

**Still unlike the painted sheet:**

- Its forests are single firs and single broad trees, each drawn; the replica's are an engraver's masses of forest. Its mountains are finer and more of them.
- Its great cities are portraits (Varkhaal ringed, Noctis masked, the Rootspire in its tree); the replica's are a Lower Austrian town each, with the ring that marked its place in 1697.
- Its great trees are single enormous drawings with boughs; the replica's is a thicket on a trunk.
- Its shores are broken cliffs. The replica's are a line.
- Its one dotted road, and its rivers and waterfalls, are where a hand put them.

**Decided without asking**, each of which can be changed:

- **Every world map is drawn with the engravings**, not only Oros, and there is no choice to turn them off. The app's drawing by lines remains in the code: it is what a sheet is drawn with if the pictures cannot be had, and what the tests of the drawing are run on.
- **The rings on the cities are left.** Many of Vischer's towns carry the ring that marked the place itself. They are part of the engraving and were not painted out.
- **Chief cities take the ten cities in order**, so that no two on a sheet are the same; lesser towns take one of twelve by their place.
- **Where no old sheet has the thing, a landmark is the nearest they have:** a lighthouse is a beacon tower with its smoke, a floating isle a shrine on a crag, a vault door a cave mouth, a sunken city the spires of one, and **a great skeleton a fallen figure**, which is the loosest of them.
- **Names are left off Oros's lesser places**, as on the painted sheet. Every one can be lettered again from the lists.
- **The comparison picture above was made again** with the engravings, so the table beside it describes an earlier drawing than the picture shows.

**Not verified:**

- Taking a picture (PNG) away in a browser other than Chromium. The pictures inside the drawing must be read before it is put on a canvas; the code waits for that, and it was tried only in Chromium. On macOS and Linux the desktop app uses WebKit, where it was not tried.
- The multiply blend in WebKit. Without it the tones and stains are laid on in the ordinary way, which is a little flatter and not wrong.
- The likeness, other than by eye.

## What it cannot do

It will not make the Oros map. That sheet's great tree, its arena and its floating islands are single drawings by a hand; a generator repeats symbols. Step 4 narrowed the gap and did not close it: a GM can now put a great tree, an arena and a floating isle where Oros has them, and each will be the app's drawing of such a thing, not that sheet's.

## Not verified

- The tools for changing a map by hand used with a pen or a finger (they were tried with a mouse and the keyboard).

- A sheet printed on paper.
- The lettering in a saved drawing (SVG) opened in programs other than a browser.
- Use by a GM.
