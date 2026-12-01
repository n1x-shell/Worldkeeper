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
- **A brush changes what the map is made from, not the picture.** So rivers, roads, borders and the mountains and trees themselves are made again after each stroke, and may change near it. Rivers and roads cannot be drawn by hand (they can from 1.1.8: step 3 of the six, below).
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

**What was taken, and on what terms.** Only K. M. Alexander's sets, which each say on their own page that they are distributed under "a Creative Common, No Rights Reserved License (CC0)", free for commercial work and for distributing adaptations, with no attribution required. The pages were read and the PNG packs taken from kmalexander.com on 1 December 2026. Eleven sets were looked through; eight are used:

| Set                | Made after                                                                                                                  | What is used from it                                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Vischer            | The _Archiducatus Austriae inferioris_, Georg Matthäus Vischer, 1697                                                        | Forests, single trees, scrub, cities, towns, reeds; castles, a tower and a fort, churches, ruins, houses, rocks                 |
| Walser             | Gabriel Walser's map of the Canton of Lucerne, 1763                                                                         | Mountains, hills, firs                                                                                                          |
| Janssonius         | Johannes Janssonius's chart of the Bay of Bengal, 1650                                                                      | Three ships, the compass                                                                                                        |
| Donia              | The _Isola di Malta_, Francesco Donia, 1686                                                                                 | A ship; beacon towers, used for a lighthouse                                                                                    |
| Hogenburg          | _Ierusalem_, the view of Jerusalem engraved by Frans Hogenberg in volume IV of the _Civitates Orbis Terrarum_, 16th century | Single trees, an arena, shrines on crags (for a floating isle), gates, towers, tombs, caves, fallen figures, rocks, a bare tree |
| Widman             | The _Alta Lombardia_ map of northern Italy, engraved by Giorgio Widman, 1680                                                | Groves                                                                                                                          |
| Braun              | City views in Georg Braun's _Civitates orbis terrarum_, 16th century                                                        | Bare trees, a gatehouse                                                                                                         |
| de Fer Battlefield | Nicolas de Fer's _Le Combat de Leuze ou de la Catoire_, a map of the battle of 1691                                         | Battles, clouds of smoke                                                                                                        |

Not used, though looked at: Hyacinth (its mountains are seen from above), Müller (its cities are plans) and Zatta (not needed). **Nothing was taken from Star Raven's Sketchy Cartography Brushes**, which the owner named as CC BY 3.0: the sets above were enough, and its terms were not read on its own page. Nothing was taken from the British Library or Old Book Illustrations either. No code was taken from Azgaar's generator or Watabou's; they were named as examples of the method.

**What was done to them.** A script (not in the repository) cut 409 stamps, made each smaller, turned its ink from black to the sheet's brown, and put the paper's colour under the whole of its shape. With the two great trees (below) they are `client/src/assets/world/*.png`, 411 pictures and 1.7 MB together, with `stamps.json` (what each shows and its size) and `SOURCES.md` (which stamp of which set each was cut from). A test checks that every picture is listed there and that nothing else is in the folder.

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
- Its great tree has a city built into it, on viaducts among its roots, and a waterfall; the replica's is a great oak with the Rootspire standing beside it.
- Its shores are broken cliffs. The replica's are a line.
- Its one dotted road, and its rivers and waterfalls, are where a hand put them.

**Decided without asking**, each of which can be changed:

- **Every world map is drawn with the engravings**, not only Oros, and there is no choice to turn them off. The app's drawing by lines remains in the code: it is what a sheet is drawn with if the pictures cannot be had, and what the tests of the drawing are run on.
- **The rings on the cities are left.** Many of Vischer's towns carry the ring that marked the place itself. They are part of the engraving and were not painted out.
- **Chief cities take the 23 cities in order**, so that no two on a sheet are the same; lesser towns take one of 38 by their place. Either can be chosen instead.
- **Where no old sheet has the thing, a landmark is the nearest they have:** a lighthouse is a beacon tower with its smoke, a floating isle a shrine on a crag, a vault door a cave mouth, a sunken city the spires of one, and **a great skeleton a fallen figure**, which is the loosest of them.
- **Names are left off Oros's lesser places**, as on the painted sheet. Every one can be lettered again from the lists.
- **The comparison picture above was made again** with the engravings, so the table beside it describes an earlier drawing than the picture shows.

## What the owner asked next, and what was done (1.1.5, 1 December 2026)

Shown the first sheets drawn with engravings, the owner asked for more, a message at a time. Each is here with what was done.

| The owner's words                                                                                                                                                                                                                                                                                                                       | What was done                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Can you remove the old stamps they don't match the new style"                                                                                                                                                                                                                                                                          | The fourteen kinds of landmark still drawn by the app were replaced with engravings, or put together of several (above). Three more sets were taken for them                                                                                                                                                                                                                                                                                                                     |
| "there's no big tree in Kaelmar, just Aetheris"                                                                                                                                                                                                                                                                                         | The great tree in Kaelmar was taken off the map of Oros. The painted sheet has one, by the Rootspire                                                                                                                                                                                                                                                                                                                                                                             |
| Of the great tree: "I'm not sure the style will really match, so go with an artistic representation that matches the vibe of the original world map"; and then, shown a tree drawn by the app with a city on viaducts at its foot, "I hate the look of the great tree, is there not a stamp out there that matches the original better" | The drawn tree was thrown away. A great tree is now an etching of one, cut out of its plate: **the Beggar's Oak** or **the Tutbury Wych Elm**, from Jacob George Strutt's _Sylva Britannica_ (1826). It is three times the breadth of a castle, as the painted tree is, and the wood stands under its boughs. Oros has the Beggar's Oak                                                                                                                                          |
| "Make sure no overlapping town stamps"                                                                                                                                                                                                                                                                                                  | Cities and towns that would lie on one another, or on a landmark, are moved apart on the sheet, and made smaller if there is still no room (below)                                                                                                                                                                                                                                                                                                                               |
| "please make it look real and grounded"                                                                                                                                                                                                                                                                                                 | A little shade lies on the ground at the foot of every city and under a great tree. This is the least of the answers here: more could be done                                                                                                                                                                                                                                                                                                                                    |
| "use as many variations on stamps as you can"                                                                                                                                                                                                                                                                                           | 411 engravings where there were 135: every usable mountain, hill, city, town, tree, castle and ship of the sets, not a chosen few                                                                                                                                                                                                                                                                                                                                                |
| "make sure the UI allows you to easily make this map by hand or generate one"                                                                                                                                                                                                                                                           | **Begin with**, over the sheet: a world made for you, a bare land by hand, or the map of Oros                                                                                                                                                                                                                                                                                                                                                                                    |
| "have the stamp for towns or trees or whatever have selectable variants"                                                                                                                                                                                                                                                                | **Drawn as**: every engraving of a picked thing's kind in a row, to click; and the same row under Add, to choose before a thing is put down. And the country itself can now be put down a piece at a time (a mountain, a range, a hill, a wood, a pine wood, a grove, a tree, a ship), each with its engraving chosen                                                                                                                                                            |
| "Can you categorize the stamps"                                                                                                                                                                                                                                                                                                         | The kinds under Add are in groups (the land; woods and trees; dwellings; strongholds; sacred and old places; wonders; the sea), and `SOURCES.md` lists every engraving under the same headings                                                                                                                                                                                                                                                                                   |
| "I want this world map maker to be more than just a simple map maker, it's the foundation of the whole Worldkeeper experience"                                                                                                                                                                                                          | Taken as where this is going, not as something this release finishes. What a map is to the rest of the app is unchanged here: its parts can be records, and kept in the Atlas each record has a pin. Nothing else of the app is yet built on a drawn map (journeys, the party's place, what the players have found are on Atlas maps, which a drawn map becomes when kept). What should be built on it is the owner's to say                                                     |
| A list of 1,000 town names and 500 region names: "analyze the list and make sure there's no duplicates or names that are too same-same, then make sure the generators for both the world map and battle maps use this list, make it easily expandable, and also make sure the context / category matches what its generated for"        | 118 names were left out (the same twice, a letter or two apart, places of Oros, names from other people's books and games) and 1,382 kept as data. A new world's towns, regions and lands are named from them by the ground each stands on, with a manner if one is chosen, and none alike on a sheet; a plan drawn for no record can have a name suggested to suit its kind. docs/PLACE_NAMES.md has the analysis, every name left out and why, the rules, and how to add names |

![The great tree of the painted map of Oros, and beside it the app's: the Beggar's Oak, etched by J. G. Strutt in 1826](images/world-map-oros-tree.jpg)

**The great trees, and their terms.** They are not from a brush set and not CC0. Strutt died in 1867 and the book is of 1826, so the etchings are in the public domain everywhere by age. The pictures were taken from Old Book Illustrations, which the owner had named as a source; its terms say "We don't limit the use of the illustrations available on our site", and that whoever uses one must see that their use is lawful where they live. Its copies are from the Lloyd Library and Museum's book by way of the Internet Archive. The owner's rule was "CC0, CC-BY, or MIT"; a work old enough to need no licence is within its purpose, and is said here so that the owner can judge. Wikimedia Commons was tried first for the same plates and refused the requests as too many.

**How cities are kept apart.** Each city and each landmark that is built has the room of its engraving. Where two rooms overlap, both are pushed apart the shorter way, a chief city giving way a third as much as a town and a landmark not at all; after thirty rounds, what still overlaps is also drawn smaller, to six tenths at the least; nothing is moved more than 120 units from where it was put. Only the drawing moves: a city's place in the map, its pin in the Atlas and its handle on the sheet are where the GM put it. So a town's handle can be a little off its picture where towns are crowded.

**Decided without asking**, each of which can be changed:

- **The pieces of country are landmarks.** A mountain or a tree put down by hand is in the Landmarks list, counts toward the sheet's landmarks, and can be named and tied to a record like any other. So that they have room, **a sheet takes 200 landmarks**, where it took 80.
- **A piece of country keeps only its own ground**, where a castle clears a castle's. A great tree keeps only the ground about its trunk.
- **A great tree is one size larger than everything else:** 236 units across at its middle size, 342 at its largest. There is no city in it; a GM who wants one puts towns at its foot.
- **A great tree's two etchings each have a little of their plate's ground** (and the elm a figure under an umbrella and a bush). They were left: cut closer, the trunks lost their feet.
- **A chief city gives way a third as much as a town**, and a landmark not at all.
- **The engravings are now a large part of the app:** 1.7 MB of pictures, a part of the page of 2.3 MB (1.7 MB compressed) that is fetched only when a world map is first drawn. A drawing taken away carries only those it uses: Oros is about 2 MB as an SVG.
- **"Begin with: a bare land" makes a new land** from the choices and clears it; it does not clear the map that is there (Clear does that).
- **A map draws on the name lists only if it says so**, so that maps kept before keep their names. New worlds made on the page say so; the map of Oros says so too, for what is added to it, and its own names are as they were.
- **Names I recognised from other people's books and games were left out** of the lists, and the names of places in Oros. That screen is by my recognition and is no clearance.
- **The lists have three seas and no ships:** the sea is mostly named as before, and a ship is called as an inn's sign is.

**Not verified:**

- **Whether the owner likes the great tree now.** The first was hated; this one was shown and not yet answered.
- Towns kept apart on a crowded map made by a GM: it was tried on Oros and in a test of five put on one another.
- Taking a picture (PNG) away in a browser other than Chromium. The pictures inside the drawing must be read before it is put on a canvas; the code waits for that, and it was tried only in Chromium. On macOS and Linux the desktop app uses WebKit, where it was not tried.
- The multiply blend in WebKit. Without it the tones and stains are laid on in the ordinary way, which is a little flatter and not wrong.
- The likeness, other than by eye.

## Six steps more (from 1.1.6)

After 1.1.5 the owner asked for an analysis: three improvements to the map of Oros against the painted sheet, and three to the map maker. Six were proposed, and the owner's answer was "Do it all". They are done in the order proposed, each its own release and pull request.

| Step | Version | What                                                                                                    | State |
| ---- | ------- | ------------------------------------------------------------------------------------------------------- | ----- |
| 1    | 1.1.6   | The chief places drawn large, each as itself                                                            | Done  |
| 2    | 1.1.7   | The map as the way down into the world: a town's plan, a region drawn closer, records made from the map | Done  |
| 3    | 1.1.8   | A pen for rivers, roads, sea ways and walls                                                             | Done  |
| 4    | 1.1.9   | The ground between places, and the far north of Oros put right                                          | Done  |
| 5    | 1.1.10  | Shores, sea and the Rift given relief                                                                   | Done  |
| 6    | 1.1.11  | Zoom, and remaking only a part                                                                          | Done  |

### Step 1: the chief places (1.1.6)

**What was wrong.** On the painted sheet each chief city is the largest thing in its region and is like no other: Varkhaal's ring is an eighth of the sheet across, Noctis has its masks, Kaelholm its piers, the Rootspire sits in its tree. The map maker drew all seven as the same kind of Austrian town, a third of that size, and the mountains outweighed them.

**What was done.**

- **Eight great places**, lifted from the painted map itself: the seven chief cities and the gate of light. The proposal had named this as the only exact route and as untested. It was tested first: three places were cut out, their wash turned to the engravings' ink on the paper's colour, and put on the map among the engravings. They sat well, so all eight were made that way. The script that makes them is not in the repository; `client/src/assets/world/SOURCES.md` says what each is.
- **Any map can use them.** A chief city, a town or a landmark (a new kind, A great place) can be drawn as any of the eight. None is given by chance.
- **Sizes.** Every city has a size, and a chief city is a third larger at its middle size than it was. Drawn large, an engraved city has two lesser towns before it.
- **Oros.** Each chief city is its own great place and stands where the painted map has it. The great tree, the arena, the larger floating isle and the light at Kaelholm were landmarks standing in for parts of those cities; they are gone, being in the pictures.

![Aetheris on the painted map and as the map maker draws it: the storm over Zepharyos, the citadel in the air, the gate of light, the walled city of Varkhaal and the ruins of Hollow Refuge](images/world-map-oros-cities.jpg)

**Decided without asking.**

- **The painted map's own pictures, not compositions of engravings.** The proposal offered both. The sets have no walled city seen from above, no masks and no gate of light; the painted map has all of them, and it is the project's own picture.
- **Offered on every map, not kept to Oros.** They are the app's pictures; a GM making another world may want a walled city or a harbour. The cost is that another world's capital can look like Varkhaal.
- **Composing from engravings is only the quarters of a large city.** The proposal spoke of a wall ring, piers and ships put together from engravings. The sets' walled cities are small rough marks (looked at and left), so a wall ring and piers are had by choosing the great places that have them.
- **The harbour city's name plate.** The painter's plate lay across the middle of Kaelholm. Its letters could not be kept (the city may have any name), so the plate was taken out, what it hid filled from the city's own rows of houses, and the app writes the name on its own plate in the same place.
- **A chief city is larger on every map**, also those kept before. Nothing moves; the drawing is larger.
- **The Strutt great trees stay** as the landmark A great tree. The owner has not yet said whether that etching is what was wanted; the tree with a city in it is now there beside it.

**Not verified.** That the great places read as of one hand with the engravings, other than by eye in pictures; a picture 4,000 pixels across; WebKit; a GM using it.

### Step 2: the way down (1.1.7)

**What was asked.** "The map as the way down into the world": from a town, its plan, set up for its ground and under the same name; from a region, a closer sheet of its own, filed under the world map; and records made in one step for whatever on the map has none, with terrain from the ground.

**What was done.** All three (docs/FEATURES.md, "The way down from a map").

![The map of Oros with a part marked, and that part drawn four times closer](images/world-map-closer.jpg)

**One thing proposed was checked and holds.** The proposal said that regions made records with their terrain would have encounter tables at once, and that this had not been checked against the code. It has been: a place's terrain is read from its record's Terrain fact (`shared/places.ts`, `server/src/repo/places.ts`), and the words written here (coast, mountains, forest, marsh, barrens, frozen, plains) are all words it reads.

**Decided without asking.**

- **Closer by a number of times, not "fit the region".** The first version fitted the window to the region. On a sheet of seven regions that brought a region less than twice as close, and four of the seven not at all. So the GM chooses two, three, four or six times, and the window is about the region's middle or about a city.
- **A part is a copy, not a view.** It is made from the larger map once and is then its own map. Keeping the two as one world seen at two scales was considered: every change by hand would have had to be turned from one sheet's places to the other's, and the larger map would change under a GM working on a part.
- **The larger map's rivers, roads and borders go with a part as lines.** A map finds its rivers on its squares, and a part has other squares, so found again they would not be the same rivers. This needed lines laid on a map as data, which step 3 (the pen) is to draw by hand: the data is in this step, the drawing of them by hand in the next.
- **The regions about a part are names alone**, not regions of the part: the part has one region (or none).
- **Records are for the GM only** when made, as records made from a plan are.
- **The north of a sheet is "frozen".** The lists of names already treat the top fifth of a sheet as the cold north, and the terrain follows them; on a map where the north is not cold the Terrain of those records wants changing.
- **Lands are not made records.** A land is a world or a realm in the app.
- **The pins on an Atlas map are changed from the page only while nothing else is unkept**, since they are placed by the map as it was kept.

**Not verified.** A GM using it; more than the two parts of Oros and one of a made world that were looked at.

### Step 3: the pen (1.1.8)

**What was asked.** "A pen for rivers, roads, sea ways and walls. Today these find their own way and are redrawn after every brush stroke. Click points to lay one down, then drag the points to change it. Drawn roads would carry into the Atlas as routes with their miles and days."

**What was done.** All of it (docs/FEATURES.md, "Draw" and "Lines, once drawn"), and Oros has the painted sheet's one dotted way.

![The map maker with a road picked: its three points, each with a handle, and the bar that says what the line is](images/world-map-pen.jpg)

**Decided without asking.**

- **What the map finds stays unless it is turned off.** A river drawn is beside the map's own rivers, not instead of them. Two ticks turn the map's own off, and **Make them mine** turns them into lines to change one by one. The other way (the first line drawn replacing all the map's) would have made one stroke take ten rivers away.
- **A line goes where it is drawn.** It is not fitted to the land: a road does not look for a pass and a river is not made to reach the sea.
- **Borders are not drawn with the pen.** A border follows the ground of the regions, which the region's brush paints. Lines of that kind exist only on a part drawn closer, carried from the larger map.
- **Routes in the Atlas are roads, tracks and sea ways**, on a layer of their own so that they can be made afresh without touching routes drawn there by hand.
- **Oros has only its one way.** The painted sheet draws no roads but that one, so the map's own are turned off there.
- **The pen needs a pointer.** Laying points from the keyboard was left out; moving and bending a line that exists is done from the keyboard.

**Put right on the way.** A region drawn closer could be left without its chief city (step 2); it cannot now.

**Not verified.** A pen or a finger; a GM using it.

### Step 4: the ground between places (1.1.9)

**What was wrong.** On the painted sheet there is no bare paper: the Hollow Marches is ruins, dead trees, tracks and pits, and the far north is cracked ice running back to a horizon. The map maker left about half of Aetheris empty, and drew the far north as a wall of equal mountains (a mistake in laying Oros out, not in the maker).

**What was done.** Three brushes (ice, ruined ground, farmland); fields about the towns and a lone tree or a rise on the open ground of a made world; the far north of Oros repainted as ice, and the Marches as ruined ground.

![The far north of Kaelmar on the painted map and as the map maker draws it: cracked ice with its peaks in the north-west, the Rift below](images/world-map-oros-north.jpg)

**Decided without asking.**

- **Cover of the map's own making is for worlds the map makes.** A land swept bare, which is how a map is worked by hand and how Oros is laid out, has only what is painted on it. Otherwise a GM building a country by hand would find fields round every town they put down.
- **Farms about towns, by default.** A made world's towns have fields about them. It is the most that could be said of a town's country without knowing the world; a GM who wants it otherwise paints Open ground or Ruined ground there.
- **Fields carry no paper under them.** Every other engraving hides what is behind it. A field lies on the ground and hides nothing.
- **Cracks and pits are drawn, not engraved.** No set has ice or a crater. They are lines on the ground, as the stipple of the barrens and the ruling of the sea are, not things standing on it, which is where drawn lines beside engravings were found not to match.
- **Ice is "the cold north"** for names and terrain, wherever it is painted.
- **The horizon was not attempted.** The painted sheet's north recedes: things are smaller the farther north they stand. The map maker draws everything at one size.

**Two faults found by this step.** A wall drawn with the pen (step 3) made a sheet a browser would not draw; and the first try at this step's cracks did the same. Both were one attribute written twice on a mark. A test now reads every mark of every kind of sheet for it.

**Not verified.** The look of ice and pits other than by eye; a GM using it.

### Step 5: shores, sea and the Rift (1.1.10)

**What was wrong.** On the painted sheet the land stands up out of the water: the north of Aetheris ends in a pale cliff hatched down its face, small islands and rocks lie off every rough shore, the sea is worked all over by a hand, and the Rift is a canyon with a lit wall and a floor far below. The map maker drew every shore as the same line, an empty sea ruled dead straight, and every chasm with a wall of one depth.

**What was done.** Cliffs, found by the map where mountains meet the sea and painted with a brush of their own; rocks off the shore; the sea's ruling made to waver and its shore lines broken; and each chasm's wall measured from its own width.

![The Black Tides between Kaelmar and Aetheris on the painted map and as the map maker draws it: cliffs under the mountains, rocks off them, the sea ruled by a hand](images/world-map-oros-shore.jpg)

**Decided without asking.**

- **A cliff shows only where its shore looks south or west.** The sheet is lit from the north-west and seen from the south, as the engravings on it are. A shore that looks north or east has its face turned away, and is drawn as any shore.
- **The map finds cliffs of its own**, on a made world as on a painted one: where ground of a mountain's height is within 40 units of the sea. A GM who does not want one paints Lowland there.
- **Maps kept before this are drawn with them.** A kept map is its settings, drawn afresh each time, so an older map gains cliffs where its mountains meet its sea, and rocks. Nothing it had is moved (the rocks draw their chances from a stream of their own; tested for the ships). The other way, a switch on each map for the old drawing, would be a setting nobody would ask for.
- **Rocks are put by chance, not by a brush.** They are one in six of the places under a cliff and one in eighty elsewhere. A GM who wants a rock in a place puts Sea stacks there, which were already a landmark.
- **The painted sheet's islets are rocks here.** Its small pale islands are land with a shore. Here they are engravings of rocks standing in the water: smaller, and all of a kind.
- **No beach.** The painted sheet has a pale strand along some low shores. It was not attempted: at this size it is a line a little paler than the line already there.
- **The sea wavers by a filter, not by drawing each line.** It is one mark on the sheet. It was timed in a browser and costs nothing that could be measured.

**Not verified.** The look other than by eye, in pictures of Oros and of one made world; the sea's filter in WebKit, which draws the sheet in the desktop app on a Mac, and in a PNG saved from it; a GM using it.

### Step 6: zoom, and a part made again (1.1.11)

**What was wrong.** The sheet was always shown whole, some thousand pixels across on most screens, and it holds hundreds of things, each to be picked with a pointer. And the first change by hand fixed every town and every name for good: after it, the only way to have the app try again was to give the whole map up for a new one.

**What was done.** The sheet can be drawn up to four times as large and moved about in its frame. One part of a map can be made again and the rest left: other places for the towns of a region or of the whole map (with the chief cities and their regions, if asked), and other names in a manner.

![The world map page with the sheet drawn three times as large, about Kaelholm](images/world-map-zoom.jpg)

**Decided without asking.**

- **Not layers with locks.** The proposal said "layers that can be locked", so that Draw another would remake what was not locked. What was built asks the other way about: say what is to be made again, and everything else is left. It is one choice and a button where locks would be a list of ticks to set right before each try, and it does the two things the proposal named: keep the coast and find the towns other places, and name one region again in another manner.
- **The land is not made again.** Other shores under towns that stay would drown some and strand others. A new land is Make a new world.
- **A town stays in its region.** A town is its region's in the records (it is kept under it), so another place for it is another place in that region. With the chief cities moved, the regions are wherever those now are, and each town goes with its own.
- **A chief city stays on its land.** A region does not cross the sea because it was drawn again.
- **Names tied to records are never changed; places are, unless told not to.** A record's name is the record's, and the map only shows it. Where a town stands on the sheet is the map's to say, so by default every town is found another place, records or no; a tick leaves those.
- **A scrolling frame, not a camera.** The sheet is drawn larger inside a frame that scrolls, so the wheel, the bars, the arrow keys and the bringing into view of what has the keyboard are the browser's own and behave as they do everywhere. The cost is that the sheet cannot be dragged past its edge or turned.
- **A hand as a switch, not a sixth tool.** It is beside the size, and can be had only while the sheet is larger than its frame.
- **How large it is drawn is not kept.** A map opens whole.

**Not verified.** A finger or a pen (a finger was imitated in a test browser, at a person's speed); pinching, which does not work on the sheet; WebKit; a GM using it.

**The six steps are done.** What was asked for after 1.1.5 is all on the branch, as 1.1.6 to 1.1.11.

## After the six: the owner's first look (1.1.12)

With the six steps merged the owner opened the map of Oros on a phone, drew the far north larger, and sent a screenshot asking what the "weird lines" were. They were the cracks of the ice (step 4). Four remarks followed, and the screenshot showed two faults besides.

![The north-west of Kaelmar on the painted map and as the map maker draws it: the ice a pale sheet, the Rift one canyon narrowing to a crack, Ashvale on its lip](images/world-map-oros-north.jpg)

| What was seen                                                        | What it was                                                                                              | What was done                                                                                |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| "Weird lines" over the north; later, "out of place lines on the map" | The ice, drawn as a net of cracks with almost no tone under it                                           | Ice is a pale sheet with drifts on it, and no lines                                          |
| "Is there some textured stamp in the assets we can use instead?"     | No set has ice or snow. Müller's dotted hills and Zatta's hatchures were the nearest                     | Twenty of Müller's hills are the drifts                                                      |
| "A small rift next to the rift"                                      | A second chasm, put there in 1.1.5 for the painted map's crevasses in the ice                            | Removed                                                                                      |
| "The main rift doesn't look natural"                                 | One width from end to end, round at its ends, its wall one height and hatched by a pattern               | A brush that narrows; a wall as tall as the chasm is wide at each place; hatching by strokes |
| "Ashvale is a chief city"                                            | It was a lesser town of the one region Kaelmar was                                                       | It is the eighth chief city, and north-west Kaelmar its region                               |
| A grey smear where the second chasm was (not remarked on)            | Most likely the phone's browser drawing what passes through a filter coarsely when the sheet is enlarged | Nothing with an edge passes through a filter any more                                        |
| A striped disc at the right edge (not remarked on)                   | A cliff's face filling a small inlet: a fault of step 5, in every browser                                | A face is drawn only where there is open water below the shore                               |

**Decided without asking.**

- **Drifts, not hatchures or stipple.** Of the textures on hand, Müller's low hills drawn in dots were the only ones that read as snow lying on ice. Zatta's hatchures read as slopes, and a stipple is already the barrens'. They are few and faint: the paleness of the sheet is what says ice.
- **No cracks at all**, not finer ones. The first try at this release kept fine cracks on a pale sheet; the owner's next message was that the cracks themselves were what was wrong.
- **The painted map's crevasses in the ice are left out.** They are what the second chasm stood for. Drawn here they read as a second rift, which is what the owner saw.
- **Ashvale's region has a name and no record.** The archive has no region record for it, and its six region records for Kaelmar do not match the two parts the painted map shows. The region is called "Ashvale and the Rift", after the part of the archive Ashvale is filed under, and is tied to nothing. Kaelholm's region is still "Kaelmar", tied to the continent's record.
- **Where Ashvale's region ends.** South of the Rift, along the painted map's red line to the fens, and from there to the west edge. North of it the painted map draws no line: the border is put along the edge of the ice to the east coast, so that the ice and the highlands are Ashvale's and the barrens and pines Kaelholm's.
- **Ashvale is an engraved city, not a great place.** The painted Ashvale is part of the Rift's own wall and cannot be lifted from it as the other seven were.
- **A kept map is redrawn the new way.** As in step 5: ice, chasms, cliffs, the sea and the lines between regions are drawing, not settings.
- **Cliff faces that never showed are no longer counted.** `cliffs` now lists only what is drawn. The water off every cliff is as rough as it was.

**A mistake of mine this found.** Step 5's note said the look had been judged "by eye in pictures of Oros and of one made world". The striped inlet is in those pictures. I did not see it.

**Not verified.** That the smear is gone on the owner's phone. Whether the owner finds the ice and the Rift right now.

## What it cannot do

It will not make the Oros map. That sheet's great tree, its arena and its floating islands are single drawings by a hand; a generator repeats symbols. Step 4 narrowed the gap and did not close it: a GM can now put a great tree, an arena and a floating isle where Oros has them, and each will be the app's drawing of such a thing, not that sheet's.

From 1.1.6 the sheet's own chief places are on the map as themselves (the great places, above), so that gap is closed for those eight. Its one dotted way (1.1.8), its ground between places (1.1.9) and its shores (1.1.10) have since been given the map maker's own means. What stays is what those means are not: the painted sheet recedes to a horizon in the north, its islets are land, its ice has crevasses, and every part of it was drawn for its place by a hand.

## Not verified

- The tools for changing a map by hand used with a pen or a finger (they were tried with a mouse and the keyboard).

- A sheet printed on paper.
- The lettering in a saved drawing (SVG) opened in programs other than a browser.
- Use by a GM.
