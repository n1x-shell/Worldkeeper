# Worldkeeper Feature Reference

[← README](../README.md) · [Quick Start](QUICKSTART.md) · [Development Status](../DEVELOPMENT_STATUS.md)

This document describes Worldkeeper's features as of v0.6. For implementation completeness, test outcomes and known issues, refer to [DEVELOPMENT_STATUS.md](../DEVELOPMENT_STATUS.md). No official rulebook text or monster stat blocks are bundled; rules and statistics come from your own sources or entries.

## Starting out

A fresh library opens on **Start your world**. Choose how to begin; every step can be skipped and everything it makes can be changed later.

- **Build my own world:** your world's name, a line about it and the name the app goes by; the calendar now (the months, the year it starts and the year's name, as in "1247 AR") or later; and its shape: one continent, several, a world and another plane, or nothing yet, each renamed or added to as you like.
- **Play in Oros:** adds the Oros worldbook, the whole world that ships with the app (its realms, every record with its source documents, maps, adventures, tables, rules and modules), and shows what came in.

Both ways then go through the same steps: **rules** (the SRD is always on and your books can be added later; in Oros its rules and modules, any of which you can untick; in your own world Renown, the one module that needs no worldbook), **a first campaign** (its name, where it starts, a place you pick or a town made for you, and the party's names, each a blank character ready for the builder; in Oros the places its guides write for a first campaign are offered first), **a map** of the world if you have one (your own world only: Oros has its maps), and **Finish**, which shows what will be made. **Restore a backup** is on the first page too. Leaving the wizard loses nothing: its answers are kept until you finish, and if you leave after adding Oros the dashboard says so, with **Continue**.

In your own world the wizard can add a few **records that teach**, ticked by default: **Start Here**, an inn in your town, an NPC who keeps it with a GM-only secret, a faction allied with her and a landmark (pinned on your map, if you added one). They're real records, linked together and never shown to players unless you reveal them. The dashboard's **Getting started** card follows what you've tried (reading Start Here, writing your town, making a record, adding a map, filling in your characters, planning a session, revealing a section, peeking at a link) and has **Remove the tutorial records** for when you're done; a backup is made first, and your own records and town stay.

Pages with nothing to show say so and point the way: the Name Generator offers built-in styles until a people has common names of its own, the setting's own pages (the dominions, Open Questions) say they come with the setting.

## Help

The guides are part of the app, so they work without the internet and describe the version you have.

- **?** in the top bar (or the `?` key) opens the part of the guides about the screen you are on.
- **Help** (in the Library menu) lists every guide. Search them all from its box; **Search** in the top bar (`Ctrl+K`) finds parts of the guides too, after your world's own things.
- A link from one guide to another stays in the app. A link to the project's other files opens its page in your browser.
- After an update, a line at the top says which version you now have and leads to **What's new**. It goes once you have looked or closed it.
- [Keyboard shortcuts](SHORTCUTS.md) has its own guide.

## Accessibility

- **Keyboard:** everything can be reached and used without a mouse. The first `Tab` on a screen offers **Skip to the page**; what has the focus is ringed; a dialog keeps `Tab` inside it and closes on `Esc`. See [Keyboard shortcuts](SHORTCUTS.md).
- **Screen readers:** controls have names, going to another screen says which screen it is, and the window's title follows. This has been checked by machine on the app's main screens, not yet by someone who uses a screen reader every day; if something gets in your way, please [say so](TROUBLESHOOTING.md#reporting-a-bug).
- **Reading:** in both themes text meets the WCAG AA contrast level, and links in a sentence are underlined. Your browser's zoom works throughout (the desktop app: `Ctrl` and `+`).
- **Motion:** with "reduce motion" set on your device, nothing slides or fades.
- **Tablets:** the GM's app fits a tablet held either way, and what you press is finger-sized. The players' handbook is laid out for phones.

## Finding your way

The top bar holds the five workspaces: **Codex** (the world and its records), **Campaign** (the active campaign, its prep and the state of the world), **Characters** (the party, the builder and reference), **Atlas** (the full map view; its sidebar holds the map switcher and the map's legend and tools, and Manage maps) and **Live** (running the session; a red dot shows while a session is live). The sidebar lists only the current workspace's pages, and collapses to an icon rail (`[`); below 1280px wide it starts as the rail. Search (`Ctrl+K`), the active campaign (switch it from its menu), Player View, the theme and the **Library** menu (the gear: import and export, Canon Review, backups, Settings and the other maintenance pages) are on the right. The app opens on the active campaign's overview when there is one; the app mark always goes to the World Dashboard.

## Quick-Peek: hover cards, the inspector and split view

Rest the pointer on any record link (or tab to it) and a card shows what it is: its type, realm, whether players can see it, a short summary and a few facts. From the card, **Peek** opens it in the **inspector**, a panel on the right (`]` toggles it; middle-click a link to peek straight away), **Open beside** opens it next to the page you're on (drag the divider; it's remembered), **Pin** keeps a creature's stat block in the inspector until the live session ends, and **Open** goes to it. On a tablet, tap once for the card and again to open; a long press peeks. On a record page the inspector shows the record's connections, what mentions it and its latest changes (it opens by itself on wide screens). Pins on the Atlas and combatants in the tracker peek too.

## The map, for the GM

The Atlas opens on the full map view, on the map you last opened on this device (the first time, the map of the active campaign's world). The sidebar holds the map, in the order things are used: switch maps at its top (a map the app drew has **Change this map** under its name), then **Party** (the fog switch, **Travel to a point** and the trail), the legend (kinds of place, routes, the campaign layers), **Place pins** (the places not yet on this map, closed until you open it) and the outlines, your notes, and last **Map settings** (the map's **Scale**, **Panels** and the overview), with **Manage maps** at the bottom, which opens on the map you are looking at; collapse it (`[`) to see just the map, and the legend floats over it behind its **Legend** button. The legend's **Campaign** section adds the active campaign to the map, as badges beside the pins: open quests, adventure places, who lives where, and prepared encounters (give an encounter a place with **Where** in the tracker). Hover a badge to see what's there, or click it to open any of it. **Hidden from players** hides the GM-only pins, to see the map as players do. Click a region for its panel: terrain, its state in the campaign, faction clocks, its encounter tables with a **Roll** button, and the places inside it.

**Travel.** Each map can have a **Scale** (how many miles it is across), set under Map settings; the world map ships drawn to scale, about 2,700 miles across, as the known world (the Ethereal Realm's map has none: distances there lie). The map then shows a scale bar, routes show their length and days at a normal pace, and **Measure** (bottom left) measures any path you click, with the days at a slow, normal and fast pace (18, 24 and 30 miles a day, by the 2024 rules). **Travel here** (in a place's panel) and **Travel to a point** move the party: the dialog shows the distance from where the party is and the days on the road at the pace you choose, and can move the campaign's calendar on by those days and roll the region's encounter table (for the party's level) once for each day. A live session gets every roll in its log.

**Reading the map.** **Find a place** (at the top of the legend) searches the places this reader can see by name; Enter goes to the first. Places too close together to tell apart at the current zoom are drawn as one numbered group: hover it for the names, click it to zoom in until they separate (groups never form at the closest zoom, or while you draw an outline). The map has a framed edge, a compass and, when you are zoomed in, an **overview** of the whole map in the corner showing where you are; click the overview to go there. **Panels** sets the map's panels dark (the chart's own palette) or in the app's theme; the overview can be turned off. Both choices are kept on this device, and the player maps have them too.

## Encyclopedia

Each entry has a stable ID (for example `NPC-010`, `VLT-305` or `CON-001-DOM`), original name and aliases, category, parent, realm, canon status, source references and tags. Those fields are preserved through imports and revision history.

Record pages provide facts, identified GM-only text, child records, connections, campaign state and revision history. Every long text in the GM app (records, scenes and adventures, session prep and recaps, handouts, notes, player text and templates) uses one Markdown editor: headings, lists, tables, links and quotes highlighted as you type; a toolbar and shortcuts for bold (Ctrl+B), italic (Ctrl+I), heading, list, quote, table, a **record link** (Ctrl+K or just type @) and a **GM-only section**; **Write, Split and Preview** (remembered on each device); a section **outline** for long texts; and full screen. Autosave, the save indicator, change reasons and conflict protection work as before. A line-by-line history diff lets you restore prior versions; duplication creates a `PROPOSED` record rather than changing the source.

To cross-link records in natural prose, use `@[Mara Venn]` or type `@` and select a suggested record. If names collide, a suggestion can include a distinguishing type, such as `@[Kaelholm (Settlement)]`. Links feed the relationship graph. Existing `Name [ID]` references remain supported and render using the record name.

**Pictures:** any record can have pictures (PNG, JPEG, WebP or GIF, up to 60 MB each), added from its page: a record with none shows an empty frame to click (or drop pictures on). The first is the record's picture: it shows large on the page, on hover cards and in the inspector. Each picture can have a caption, and each is **GM only until you tick "Players see it"**; a ticked picture shows on the record's handbook page once the record itself is revealed (in the app's Player View, on the table server and in a published handbook). Removing a picture deletes its file. Pictures travel with backups, full-world exports and shared worldbooks.

IDs, source citations, filenames, tags and editorial annotations are hidden by default in normal play-focused screens. Enable **Settings → Technical details**, or launch with `WORLDKEEPER_DEBUG=1`, to show them. New records start from library templates; unsupported facts remain `UNDEFINED`, and likely duplicates trigger a warning.

## NPC and faction profiles

### NPCs

Structured fields include pronouns, species, role, appearance, voice, home, factions, goals, pressures, secrets, knowledge, disguise and game statistics. Each field shows the corresponding source-library text read-only alongside your own value; fields with no source fact show `UNDEFINED`. A portrait is one of the record's pictures (see Encyclopedia); a portrait set on a profile before v0.9.3 became the record's first picture.

Campaign-specific fields track attitude toward the party, status, current location, last encounter (updated from the session log), known information, promises, debts and recent actions. These do not rewrite the canonical character record.

### Factions, cults and families

Structured fields include ideology, leaders, headquarters, resources, allies, rivals, goals and secrets. Campaign fields include active plans, attitude, recent events and influence by region. **Faction Agendas** shows a regional influence matrix and marks areas contested by multiple factions. Agenda progress tracks are advanced explicitly by the GM, with a reason.

## Search and relationships

Global search (`Ctrl+K`) covers names, aliases, stable IDs, tags, full text, original sources, sessions, quests, adventures and notes. Filters include realm, record type and canon status.

Relationships include Lives in, Leads, Member of, Allied with, Opposes, Controls and Seeks. Source-derived relationships can come from parent fields, leaders and cross-references, while others are curated. An interactive graph displays a focused neighborhood with filters for depth, entity type, continent, era, canon status and relationship type.

## Worlds & Realms

Your cosmos is yours to define (**Codex → Worlds & Realms**): realms (planes of existence) hold worlds or domains, worlds hold continents, continents can hold region groups, and domains can hold deeper domains. The app keeps that nesting. Each has a name, colour, icon and one-line description, a page, and a place in the sidebar under what holds it; records, maps and timeline events belong to one, and a campaign is set in a world. Rename a realm and everything follows; archive one to hide it without touching its records. In Oros, The World sits in the realm of Evershroud with Aetheris and Kaelmar as its continents, and the Ethereal Realm is a realm beside Evershroud, holding the Hollow Verge with its six deeper domains beneath it, all built the same way. Players only ever see realms that hold something you've revealed.

## Record types and templates

Every kind of record (settlement, NPC, faction, deity...) knows what it is: a place, a group, a person, something you can carry. The app uses that, not a fixed list, so a type you add yourself works everywhere a built-in one does: on maps, in pickers, on the handbook. Add your own in **Library → Templates** (a Tavern, a Starship), with its own ID prefix.

Each type has a **template**: the facts it should have (a town's population and who rules it; an NPC's pronouns, looks and manner) and its sections, each with guidance on what to write and an example from Oros. Sections marked GM only are never shown to players. Duplicate any template to make it your own and change it as you like; a change affects only new records.

## Making a record

**New** in the top bar opens every kind of record, grouped the way the Codex is (places, people, myth and history, things, rules and adventures), with the ones you made recently first. A place's page also offers what belongs inside it: **Add a settlement here** on a region, **Add an NPC who lives here** on a settlement, with where it is already filled in.

Make it **Guided** or **Advanced**; the app remembers which you prefer.

- **Guided** walks through the type's template. First the basics: its name, where it is, and its facts as proper inputs, with the stat blocks, items, species and classes in your rules to pick from (choosing a stat block fills in the challenge; choosing an item fills its rarity and attunement). Then one step per section, with what to write, an example, and the editor; **Skip for now** leaves it for later. GM-only sections are marked. Last, a review: the record as it will read, what it links to, and what players can be shown. Create, and it opens on its page.
- **Advanced** opens the template as Markdown in the editor, side by side with the preview, its header filled in: write it, then **Create**.

Either way you get the same record. A section you skipped stays as its heading with the guidance under it, shown on the record page as **To write** so you can see what's left; players never see it.

**Canon.** In a world of your own, new records are Canon at once; you can still mark one Proposed while you're unsure of it. A library built from an imported archive keeps **Canon Review**: new records start Proposed until you approve them, which protects the source. Change it in **Settings → Canon → Approve new records in Canon Review**.

## Worldbooks

A worldbook is a whole world you can add to your library or leave out (and **Share as a worldbook…** makes one from your own world, a `.worldbook` file another GM adds with **Add a worldbook…**, to start a library with it or add it to one; one you added can be removed from the computer once no library has it): its realms, record types, templates, records, maps, adventures, tables and tools. **Library → Worldbooks** adds, updates and removes them, taking a backup first each time. Updating brings in what's new without touching your own records; removing takes out only what the pack brought. If one of your records already has an ID the pack uses, yours is kept and the page tells you. The Oros worldbook is the first; a library without it is plain D&D, with none of its tools in the menus.

## Calendars

Each world has its own calendar: its months and how long they are, days outside the months (an equinox, a festival day), weekdays, seasons, moons, how years are written ("1247 AR", or "300 AB" with "Year 31 Unbound" alongside), and its yearly festivals. A setting pack brings its own (Oros's 363-day year of Aetheris and Kaelmar); a world of your own starts with twelve months of thirty days, and **Campaign → Calendar → The world's calendar** switches it to one like ours, back to a pack's, or to one you write out yourself, line by line.

A campaign's date is kept as a year and a day, so changing the calendar keeps every campaign where it was; only how the date reads changes. The campaign's page sets where it started and where it is now with the calendar's own months; the Calendar page, travel, the session briefing, the players' calendar and the party export all read the world's calendar.

A session's in-world date works the same way: a new session starts on the campaign's date, **Pick** sets it with the calendar's months, and words the calendar can't read ("the morning after") are kept as written. A timeline event can be given a year: it's placed in order among the dated events, and its time is written out in the world's calendar if you leave the words empty. Existing sessions and timeline rows are read through the calendar when the library opens.

## World branches and timelines

### Aetheris

A Crystal Shards table tracks lore power, GM-only canonical location and interested parties, plus campaign-specific holder, location, shardscarred bearer and cult activity. A dominions and factions overview connects the political and geographical structure.

### Kaelmar

The Thirteen Vaults tracker records location, purpose, key and canon state, alongside campaign-specific clues, guardians, consequences and vault state. The documented default campaign starts at **300 AB**, with all vaults sealed.

### Ethereal Realm

An explorer distinguishes the border layer from deep domains. It connects crossing requirements, hazards, Thinning and Unmaking, inhabitants and access conditions.

### World overview and chronology

World views connect the timeline, cosmology, pantheon, peoples, magical systems and mysteries. **300 AB = Year 31 Unbound** in the documented chronology. Events without documented dates are not assigned invented ones. Timeline eras are drawn from the library's `era/` tags where possible. Linked records can supply an event's era; other events can be manually classified. Eras can be renamed, ordered and filtered.

**Sessions on the timeline.** The World Timeline shows the active campaign's sessions among the world's history at their in-world dates, each linking to its session; **The campaign's sessions** hides them, and sessions without a date are listed so you can give them one. **Showing history to players:** each event has **Players:** controls: **Everyone**, or (with two or more campaigns) each campaign, as records are revealed. An event marked SECRET can't be shown. In the handbook, **Campaign → Timeline** gives each group its story: the history shown to it, the sessions it has played at their dates (a session's title, and a link to its recap, once the recap is shown), and the dated calendar events it has been shown. The published handbook shows history revealed to everyone only.

## World Atlas

Import maps in PNG, JPEG, WEBP or GIF format, have the app **draw a world map** for you (below), or create abstract diagrams for unusual spaces such as the Ethereal Realm. Navigate World → Continent → Region → Settlement → Building, including drill-down from markers to more detailed maps.

Maps support draggable record-linked markers, categories, layers, region boundaries, routes and GM-only or player-visible items. On **Manage maps** the map you are managing is chosen at the top left of the map (parts of a larger map under it, maps hidden from players marked), and the map stays in sight as you work beside it. The column beside it holds, in order: the pin you clicked, **Unplaced locations** (press **Place**, then click the map), and the map's settings. **Region**, **Route** and **Label** over the map draw on it. A new map is part of no other until you choose one under **Part of (a larger map)**. The **Unplaced locations** view includes source wording such as “east of centre” or “half a day from…” and leaves placement to the GM; it does not fabricate coordinates.

**Disclosure caution:** Map assets, marker labels, and descriptive metadata should be reviewed before they are made available to players. A location name can disclose lore even when the associated record is hidden. See [Player View & Publishing](PLAYER_VIEW.md).

### A world map, drawn

**Atlas → Draw a world map** makes a sheet as an old engraving: parchment, a dark sea ruled with fine lines and lighter round every shore, mountains hatched on their shaded sides, forests, cities seen from the side, regions lettered across them with a broken red line between one and the next, roads, ships, a title in its frame and a compass. Its mountains, hills, woods, trees, scrub, cities, towns, reeds, ships and compass are **engravings**: small pictures cut from maps of the seventeenth and eighteenth centuries, which the app puts on the sheet (more under The engravings, below).

- **The shape of the world:** two lands and a sea between, one great land, islands, an inner sea, or a coast. Then how much is **sea**, **mountains** and **woods**, and how many **regions** (each with its chief city) and **lesser towns**.
- **Draw another** gives a new world for the same choices. The **map number** with the choices always gives the same map, so a map can be had again by its number.
- **What is shown:** the lines between regions, and roads and sea ways, can each be left off. The **title** is yours; leave it empty for none. **Drawn fine** makes mountains and lesser towns smaller and the lettering smaller, for a sheet that shows a great deal of country with much on it; it moves nothing.
- The map stops at its frame, with a margin of bare paper outside it. The names of lesser towns and of landmarks are written beneath them where there is room, and otherwise beside or above.
- **Take it away** as a **picture (PNG)** 2,000, 3,000 or 4,000 pixels across, or a **drawing (SVG)**, which carries its own lettering and looks the same on any computer.
- **Make it a map in the Atlas** adds it as a map like any you bring in, for you only until you show it to the players: pin your places on it, draw regions and routes, and measure across it.

**Names and records.** Left alone, a map's names are made up: taken from the app's lists of some 900 town names and 480 region names, each to suit where the thing stands. A town on the shore has a harbour's name, one near mountains a pass's or a dwarf-hold's, one in a wood a wood's; a region is named for what it mostly is, and one called a coast, a range or a marsh is one. No two names on a sheet begin alike. Under **Start a new map**, **The names it makes up** can tilt them all one way: Grim, Gothic, Elven, Dwarven, Orcish, Of the desert, Ancient, Arcane, Holy, Of the deep places, Otherworldly or Strange. A map made before 1.1.5 keeps the names it had, which were made of sounds, and can be given the lists' names by choosing there. On a map worked by hand the names are fixed, and a town put down without a name is given one for the ground it is put on, which it keeps if it is moved. docs/PLACE_NAMES.md has the lists' rules and how to add to them. Pick a part, or find it in the list beside the sheet, and type what you call it; in the bar above the sheet (or in its line in the list), say which of your records it is, and it takes the record's name. Naming a part moves nothing. Under **Start a new map**, **Make a map of its records** makes a new map for a world or a continent you choose: its continents become the lands, its regions the regions of the map, its settlements the cities. A region goes on the land it belongs to; a city goes in the region its record is kept under where there is room, and otherwise somewhere on its own land. The choices make up to 10 regions and 14 lesser towns; the page says how many records would not fit, and those can be added by hand.

**Kept, with pins.** A map made into an Atlas map is kept with what it was made from. Each part that is a record has a pin there that opens it: a city where it stands, a region, a land or the sea where it is named. The pins are hidden from players until you show them, like any pin. In the Atlas, **Change this map** opens it on this page again; **Draw the Atlas map again** replaces its picture and the pins this page made, and leaves the pins, regions and routes you put there yourself. A part whose record has been archived gets no pin.

**It opens on Oros.** The first time, the page shows the world map of Oros, the world that comes with the app, drawn by the maker's own means: Kaelmar and Aetheris with the Black Tides between them, Aetheris's six regions and Kaelmar's two, 32 cities and towns and its landmarks, each where the Atlas map of Oros has it, and seven of its eight chief cities each drawn as itself (the great places, below; the eighth, Ashvale, is an engraved city on the lip of the Rift); the Rift as one canyon that narrows to a crack, the ice of the far north, the Ash Barrens, the fens and their lakes, pines in the east of Kaelmar and broad woods in the Verdant Rebirth, all painted with the brushes. It is there to learn the tools on and to make your own map from. If the Oros worldbook is in your library, each part is tied to its record by its name. In a library without the Oros worldbook the page opens instead on a world made for you, titled with your world's name, and **From your world** under **Start a new map** makes a map of your own world's records. A map you were drawing is what the page opens on instead; **The map of Oros** (under **Start a new map**) brings Oros back, and **Make a new world from the choices** leaves it for a world the app makes.

**The ways to begin** are in the card **Start a new map**, beside the sheet: **A world made for you** (the app makes one from the choices under them), **A bare land, by hand** (a new land with nothing on it), and **The map of Oros**. Each is a change like any other, so Undo takes it back.

**Working on a map.** Five tools sit over the sheet.

- **Select** (the tool the page opens with): click a city, a landmark or a piece of lettering to pick it. The bar above the sheet then has its **name**, **its record** and **Take it away**; its line in the list beside the sheet opens with the rest: for a landmark **what it is** and **its size**, for a city or a landmark **Its name on the sheet** (untick it to keep the thing on the map and leave its name off), for a name alone how far it is **Turned**, **Drawn as** (every engraving of its kind in a row: click one to have the thing drawn with it, or **By chance** to leave it to its place), and for a city **Open its battle map** and **Draw it closer**. The bar stays one height whatever the tool, so the sheet never moves under the pointer. Drag a thing to move it. With the keyboard: Tab to a thing, Enter to pick it, the arrow keys to move it (Shift for longer steps). Things are outlined only under the pointer, when they have the keyboard, or when picked, so the sheet is seen as it is.
- **Paint**: fifteen brushes in three sizes. **Land** and **Sea** raise land from the sea and sink it (a lake is sea painted inland). **Mountains** and **Lowland** raise heights and level them. Eight say what grows or lies on the ground, and each takes the place of the others: **Woods** (broad-leaved), **Pines**, **Marsh** (reeds and standing water), **Barrens** (a stipple, for ash, sand or stone), **Ice** (a pale sheet with drifts lying on it; mountains painted on it stand in it), **Ruined ground** (ruins, dead trees, stones and the pits of old blows, thinly), **Farmland** (hedged fields, vineyards and farmhouses) and **Open ground**. **A chasm** opens a canyon in the land, or with a small brush a crack; Lowland closes it. **A cliff**, drawn along a shore, makes it one (below); Lowland takes it away. **A region's ground** gives the land you draw over to the region chosen. After each stroke the shores, rivers, borders, roads and the symbols on the land are drawn again to suit.
- **Add**: choose what to put down, then click where it should stand. **A town**; **a chief city and its region**, which comes with the region's name lettered above it; **a landmark**, with which (the kinds are sorted by what they are), how large, and the engraving it is to be drawn as; **a land's name** (up to three); **the sea's name**. What is put down is picked at once, with its name ready to type in the bar above the sheet; Enter, and the next click puts down another. **Put one in the middle** does it without a pointer.
- **Draw** (from 1.1.8): a pen. Choose **a river**, **a road**, **a track**, **a sea way** or **a wall**, then click along it, point after point; a double click, or **Finish the line**, ends it. **Take back a point** removes the last, and **Leave it** gives the line up. A river is drawn as the map's own rivers are; a road is ruled firm, a track dotted, a sea way dotted pale on the dark of the water, and a wall heavy and broken as its towers break it. Lines are rounded as a hand rounds them, through the points you gave. Below are two ticks, **The map finds rivers of its own** and **The map finds roads of its own**: untick one and the map has only what you have drawn of that kind. **Make them mine** beside each turns what the map found into lines of yours.

- **Remove**: click a town, a landmark, a line or a land's name to take it away. With a chief city goes its region: its name, its lettering and the ground painted for it.

**Lines, once drawn.** With Select, a line is picked like anything else: a click on it (or Tab to it and Enter). The bar then says what it is and lets you make it another kind of line or take it away, and each of its points has a handle. Drag the line to move it whole; drag a point to bend it. From the keyboard the arrow keys move a picked line, or a point that has the focus (Shift for longer steps), and Delete takes a point out. When the map is made a map in the Atlas, each road, track and sea way drawn on it is a route there, on a layer of its own (Ways of the map), for you only until you show it; with a scale on the map each has its miles and its days. Rivers and walls are not routes. Drawn again, the map's routes are made afresh, and routes you drew in the Atlas yourself are left.

**Undo** and **Redo** take back and bring back the last thirty changes; `Ctrl+Z` and `Ctrl+Shift+Z` (or `Ctrl+Y`) do the same when you are not typing in a box. **Clear** takes everything off the map but its land and water: every city, piece of lettering, landmark and region, and every mountain and wood. What is wanted is then put back by hand (mountains and woods with their brushes), and Undo brings back what was cleared.

**The sheet drawn larger** (from 1.1.11). At the sheet's top right corner: **smaller**, the size as a percentage (click it for the whole sheet), **larger** (150, 200, 300 and 400 per cent), and **a hand**. Drawn larger, the sheet is the same drawing seen nearer, sharp at any size, and the five tools work on it as they do on the whole. Move over it with the wheel or the bars of its frame; with the arrow keys, when the frame has the keyboard (Tab reaches it); with **Ctrl and the wheel**, which draw it nearer or farther about the pointer; with Select, by dragging bare paper; or with the hand, under which a drag anywhere moves the sheet and nothing is picked or changed. Choosing a tool puts the hand down. A thing chosen in the list, or reached with Tab, is brought into view. What it does not do: pinching does not draw it larger (a finger on the sheet belongs to the tool in use); and how large the sheet is drawn is not kept with the map.

**Draw a part again** (from 1.1.11) is a card beside the sheet. It makes one part of the map again by chance and leaves the rest. Choose **the whole map** or one **region**.

- **Other places for the towns.** Each lesser town is found another place in the region it stands in, on the land as it is now (painted land counts), off the mountains, clear of names and landmarks and apart from other towns. Its name, its engraving, its size and its record go with it. On the whole map, tick **The chief cities too** and each chief city is found another place on its own land: the regions go with them, each region's name is lettered across its new ground, and each town stays in the region it was in. Tick **Leave those tied to a record** and the towns that are records of yours stay where they are. Asked of the whole map, a town that the sea had been painted over is put back on land.
- **Other names**, in a manner chosen there: the region's name and its towns', or on the whole map every town and region, the lands and the sea. Each is named to suit its ground, as the map names things, and no two the same. A part tied to one of your records keeps the record's name. The manner chosen is for this once: the map's own manner, for what is added later, stays as it is.

Each is one change, and Undo takes it back. What it does not do: a road, a river or a wall you drew stays where you drew it when a town moves; a landmark is not moved or named; the land itself is not made again (that is **Make a new world from the choices**); and one town cannot be asked for alone (drag it, or type its name).

**On the map** is a list beside the sheet, in four parts: **Towns**, **Regions**, **Landmarks** and **Lands** (with the sea). Each thing is one line: type in it to change the name, or click the cross to take the thing away. A line you click is picked on the sheet too. A small link shows where a part is one of your records. Under the towns and under the landmarks, **Names on the sheet: All of them / None** letters every one or none at once; a busy sheet reads better with only its chief places named.

From the first change by hand, every city, every piece of lettering and every name is fixed where it is, so that nothing moves that you did not move (but for what you ask of **Draw a part again**, above). The choices under **Start a new map** (shape, sea, mountains, woods, numbers, the map number and Draw another) are held from then on, because they would make the land anew under what you have placed. A map worked by hand takes up to 10 regions, 40 lesser towns and 200 landmarks, and is kept in the Atlas as it was worked, with its pins where its things were put.

What it does not do: painting needs a mouse, a pen or a finger (everything else works from the keyboard); a city left in the sea when its land is sunk stays there until it is moved; the pen needs a pointer too, though a line once drawn can be moved and bent from the keyboard; a lesser town cannot be made a chief city, only added as one; a line is not fitted to anything (a road does not find a pass, nor a river the sea: they go where you draw them).

**The ground between places** (from 1.1.9). Open country is not left as bare paper. On a world the app makes, the ground about each town is tilled: hedged fields and a farmhouse or two, as far out as the town is large. Beyond the fields the open ground has a lone tree or a low rise here and there, among its scrub. None of it stands in a wood, on a mountain, on marsh or barrens, or where anything is lettered or built. Where you want other ground you paint it: **Farmland** tills more, **Ruined ground** lays a country waste, **Ice** freezes it, and **Open ground** takes any of them off. A map you work by hand on **a bare land** has only what you paint: a town put there brings no fields with it. Ice is drawn as a pale sheet, soft at its edge, with a few drifts on it: low mounds drawn in dots. No lines are drawn across it (until 1.1.12 it was a net of crack lines, which read as lines and not as ice). A town on ice is in the cold north, for the name the app gives it and for its record's terrain. What it does not do: the fields do not follow a road or a river; a part drawn closer has cover of its own, laid on its own sheet, not the larger map's seen nearer; and without the engravings (if they cannot be had) the cover is not drawn.

**Shores** (from 1.1.10). A shore is a cliff where mountains come down to the sea, and wherever the **A cliff** brush has been drawn along it. A cliff's face is drawn below the shore where the shore looks south or west and has open water below it: pale, hatched down its fall, with a line where it meets the water. A shore that looks north or east has its face turned from the reader and shows none; and none is drawn in a narrow inlet or round a small water, where the face would fill it from side to side (as it did in 1.1.10 and 1.1.11). Rocks stand in the water off a cliff, and one here and there off any other shore; the same map always has the same rocks, and none is put under a name. The ruled lines of the sea waver a little, each drawn as it wavers, and the pale lines round the shore are broken here and there, as a hand rules them. A chasm's wall is as tall at each place as the chasm is wide there: a canyon has a tall lit wall, hatched by strokes that hang from its lip, and a dark floor; where it narrows the wall shortens with it, and where it ends in a crack it is a dark line. Its edge is broken as rock breaks. Paint a chasm with a large brush and finish it with a small one, and it is drawn as one canyon that narrows. What it does not do: there is no brush for a beach or for rocks (a rock is put by hand as **Sea stacks**, under Add); a cliff is not drawn inland, where a brush for it would do nothing; and without the engravings the rocks are not drawn, and the sea is not ruled.

**The way down from a map.** A world map is where a world starts; three things are made from it.

- **Records.** **Make records of what has none** makes a record of every region, city and named landmark on the map that is not one of your records yet. Each is called what the map calls it, is for you only until you show it, and goes in the world chosen under **Or from the records of** (the world, if you have not chosen). A city is kept under its region's record. Each has a **Terrain** read from the map: coast, mountains, forest, marsh, barrens, frozen (the north of the sheet) or plains, a region having what it mostly is. That is what encounter tables and treasure by region go by, so a region made this way can have its table at once. On a map kept in the Atlas (with nothing changed since) the new records are pinned on it straight away; otherwise they are pinned when it is next kept. A name alone, and a landmark with no name, are not made records.
- **A town's battle map.** Pick a city or a town: **Open its battle map** opens its battle map, which has **Back to the world map** at its top (battle maps, above). If it has none yet, one is laid out to suit the town on the map: a chief city, or a town drawn large, is a city in districts, a town a town, one drawn small a village; on a shore it has a harbour, by a river a river; it is walled if it is a chief city, drawn large, or among mountains; in a wood it has woods about it, on open ground fields, anywhere else bare country. From there it is a battle map like any other. A town that is not a record is made one first (for you only), and the page says so.
- **A part drawn closer.** Pick a region's lettering, or a city: **Draw it closer**, with **2, 3, 4 or 6 times**, makes a new sheet of that part: the region about its middle, or the country about the city. It shows the same land nearer: the shore with a few more turns, more mountains and trees in the same places, every city, landmark and great place where it was, the larger map's rivers, roads and borders running as they ran, and the regions about it lettered at the edges. Its title is the region's or the city's name. It is a map of its own from then on: paint it, add villages and landmarks, and keep it. **Make it a map in the Atlas** files it under the larger map (if that one is in the Atlas), gives it that map's scale divided by how much closer it is, and makes the region's pin on the larger map open it. The button at the top of the page, named for the larger map, goes back to that map as you left it. A part can be drawn closer again, to eight times in all.

What it does not do: a part is made once and does not follow later changes to the larger map; a region's sheet always has the region's chief city on it, but the country about a far town may not (it then has no chief city, and the region is a name on the sheet); the region's lettering is where the larger map had it and may need moving; a part of a map that is not in the Atlas is filed under nothing; and lands (continents) are not made records, since a land is a world or a realm in the app and not a record.

**Landmarks.** Thirty-one kinds of thing, and a name alone, can be put on a sheet, and every one is an engraving or is put together of several. Under **Add** they are sorted: **The land** (a mountain, a range of mountains, a hill, a burning mountain, a rift, standing stones), **Woods and trees** (a wood, a pine wood, a grove, a single tree, a dead wood, a great tree), **Dwellings** (a lone house, a forge, a port), **Strongholds** (a castle, a tower, a great gate, an arena), **Sacred and old places** (a cathedral, a tomb, ruins, a vault door, a battlefield, a great skeleton), **Wonders** (a floating isle, a great place) and **The sea** (a ship, a lighthouse, sea stacks, a sunken city). Eight of them are the country itself, a piece at a time: where a brush grows a whole wood or raises a whole range, these put down one mountain, one wood or one tree, in the engraving you choose, and each keeps only its own ground, so a tree can be set at a wood's edge and a mountain among mountains. **A great tree** is an etching of a great oak or elm, three times the breadth of a castle, and keeps only the ground about its trunk: a wood may stand under its boughs. Where these old sheets have the thing itself it is that: a castle, a tower, a cathedral, ruins, a lone house, standing stones, an arena, a great gate, a tomb, a battlefield (its smoke and its ranks), a dead wood (six bare trees), sea stacks (three rocks). Where they do not, it is the nearest they have: a lighthouse is a beacon tower with its smoke, a floating isle a shrine on a crag with its shadow on the ground beneath, a vault door a cave mouth, a great skeleton a fallen figure, a sunken city the spires of one, a burning mountain a mountain under a cloud of smoke, a forge a house under one, a port a town with an anchor by it. A rift is drawn as a chasm is. The kinds: **a great tree, an arena, a floating isle, ruins, a tower, a port, a castle, standing stones, a lighthouse, a burning mountain, a battlefield, a rift, a great gate, a tomb, a vault door, a great skeleton, a cathedral, a sunken city, sea stacks, a dead wood, a forge** and **a lone house**. A rift, a sunken city and sea stacks are drawn to show on the dark of the sea as well as on land. Choose **Add**, then **A landmark**, pick which, and click where it should stand: on land, at the shore or out at sea. Trees, hills and mountains keep clear of it. Pick a landmark to give it its name (written beneath it; leave it empty for none), say which record it is, change what it is or how large, or take it away. A landmark is moved like a city, by dragging or with the arrow keys. One that is a record has a pin in the Atlas. **Size:** each landmark is drawn small, medium or large (about half, full and one and a half times the size), chosen beside its kind as it is put down and changed afterwards when it is picked; **Make them all**, under the list of landmarks, sets every landmark on the sheet to one size at once, which is the quick way to uncrowd a sheet. Its name is lettered to suit and the ground kept clear about it is as large as it is. A sheet takes up to 80. Putting down a landmark is a change by hand, so it fixes the map as any other does.

**Cities.** A city is an engraving of one, seen from the side with its towers and spires: each of a map's chief cities has its own (there are 23), and lesser towns are drawn from 38, unless you choose. Many carry the small ring with which the old map marked the place itself. **No city is drawn on another:** those put close together are moved apart on the sheet until none lies on another or on a landmark, a chief city giving way least, and a town is drawn a little smaller if there is still no room. Where you put them is unchanged, and their handles are where you put them.

**A city's size.** A picked city or town has a **Size**: Small, Medium or Large. A chief city at its middle size is a third larger than it was before 1.1.6, so that the mountains do not outweigh it; a lesser town is as it was. Drawn Large, an engraved city has its quarters about it: two lesser towns before its walls, one to either side. A map kept by an earlier version draws its chief cities at the new size the next time it is drawn.

**Great places.** Eight places are single pictures, each of one city or one wonder and as large as it is on the painted map of Oros, where every other engraving is one of many of its kind: a walled city about an arena, a city of masks over the water, a harbour city with its light and its pier, a town in ruins, a citadel on a floating rock, a gate of light on its hill, spires under a storm, and a city in the boughs of a great tree (the largest thing that can be put on a sheet, some 350 across). Pick a chief city or a town and they are in a row of their own under the engravings, **Or as a great place**; click one to have the city drawn as it, and an engraving (or By chance) to have it back as it was. Under **Add**, **A great place** puts one down as a landmark, chosen from the same eight. They take Size as anything does. The harbour city carries its city's name on a plate across its middle; the others have it beneath, as any chief city does. What hangs in the air has its shadow on the ground under it, and a wood closes about the tree. None is ever given by chance, so a world the app makes has none until you choose one.

What great places do not do: each is one picture, so two walled cities on a sheet are the same city; they are washes turned to line, a little softer than the engravings, most of all in a picture 4,000 pixels across; the harbour city's pier is where the painter put it, to the south-east, and does not turn to your shore; and the middle of the harbour city, which the painter's name plate hid, is filled from its own rows of houses (the app's plate lies over it when the city is lettered).

**A name alone** is a landmark with nothing drawn: lettering in capitals, in three sizes, for what is painted and not built, as a range, a wood, a waste, a chasm or a lake is. It can be **turned**, up to a quarter turn either way, to run along what it names.

What landmarks do not do: a rift has one drawing, and a floating isle two; they do not turn to face anything (though a mountain's light is always from one side); a port is not fitted to the shore, so put it where the shore runs below it; rivers and roads do not go round them or to them.

**The engravings.** There are 455, about 1.8 MB together (and the eight great places, 0.4 MB more), 24 of them hedged fields, vineyards and tilled hills added in 1.1.9 and 20 of them drifts for ice added in 1.1.12: 28 mountains, 15 ranges and 46 hills; 6 clumps of pines, 3 of broad woods and 16 groves; 31 single trees, 12 firs, 21 bare trees and 2 great trees; 20 lines of scrub and 19 clumps of reeds; 23 cities, 38 towns and 12 houses; 12 ships and 2 compasses; and some hundred more for landmarks. Left alone, a thing takes one by its place on the sheet, so the same map is always the same drawing and neighbours differ; chosen, it keeps the one you chose. Each has the paper's own colour under the whole of its shape, so that it hides what stands behind it (but for fields and drifts, which lie on the ground and hide nothing), and they are put on from the north down. A wood is gathered into clumps where it is thick, none on top of another and none in rows, with single trees left at its edges; clumps and trees face either way and are a tenth larger or smaller by chance. Mountains are never turned, so the light falls on all of them from one side. Over the print lie the tones of the land (the shade along its shores, the depth of its woods, the smudge of its barrens) and the age of the paper, each darkening what is under it and hiding nothing; the red lines between regions are drawn over the engravings in their own colour. All but two were cut from nine of [K. M. Alexander's](https://kmalexander.com/free-stuff/fantasy-map-brushes/) sets of historical cartography brushes (Vischer, Walser, Widman, Janssonius, Donia, Hogenburg, Braun, de Fer Battlefield and Müller), made from maps and views of the sixteenth to eighteenth centuries, which he distributes under Creative Commons Zero (CC0): free for personal or commercial work, free to distribute and adapt, no attribution required. The two great trees are etchings by Jacob George Strutt from his _Sylva Britannica_ (London, 1826), cut out of their plates; they are in the public domain by age, and were taken from [Old Book Illustrations](https://www.oldbookillustrations.com/). `client/src/assets/world/SOURCES.md` lists each picture and the stamp it was cut from. A picture or drawing you take away carries the engravings in itself; nothing is fetched from anywhere.

What the engravings do not do: each is a picture of a fixed size, from one to three of its pixels to a unit of the sheet, so in a picture taken away 4,000 pixels across the largest of them (a chief city, the crown of a great tree) are a little softer than the lettering and the coast, which are drawn; a city's engraving is one of a set and says nothing of the city it stands for; and a landmark no old map had is the nearest thing one did have, which for a great skeleton (a fallen figure) is not near.

It is made by the app itself, with no service from elsewhere, and what you draw is yours to use as you like. The four steps planned for world maps are done (docs/WORLD_MAPS_PLAN.md).

## Battle maps (plans of places: dungeon maps, floor plans, town maps)

A dungeon, a cave, a building, a settlement or a ship, laid out from what its record says and drawn in ink with a grid. Older versions of the app called them plans of places. Open a place's record and choose **Draw a battle map** at the top, beside **Edit** (it is **Battle map** once one is kept, and it is in **More** too), or in the **Battle map** panel beside its text. To draw one for no record yet, go to **Atlas → Battle maps**. A battle map drawn for no record is called what you type, and **Suggest** beside the name offers one from the app's lists of place names to suit what the battle map is of: an underground name for a cave, a dwarf-hold's for a mine, a holy one for a temple, a fortress's for a keep, a town's name by its water and country for a settlement, and for an inn or a ship a name as on a sign ("The Blind Raven"). Ask again for another; it does not offer the same twice.

**What the battle map is made from.** The app reads the record and offers a battle map to suit it; you change what you like.

- **The kind of battle map** comes from the record's type and its name: a Settlement gets streets and roofs, a Building gets its storeys, "The Weeping Caves" gets a cave, "Old Garran Mine" a dungeon that is roughly cut, and "The Sea Wyrm, a galleon" a ship.
- **A settlement's size** comes from its **Population** fact (under 120 a hamlet, under 1,500 a village, under 8,000 a town, more a city). **Terrain** and the words of its description give it a river or the sea, a wall with gates, and fields or woods around it.
- **A building's use** comes from its name and its **Used for** fact: tavern, temple, smithy, shop, keep, tower, warehouse, stable, manor, hall, cottage or house. Its **Wealth** makes it smaller or larger.
- **A dungeon's rooms** number what its **Rooms** fact says; **Danger** decides whether it has secret doors and traps to begin with.
- **The numbered places are the record's own.** They are read from the record's key: a section called **Rooms**, **Inside**, **Places in town**, **Map key** and the like, taking its numbered lines, its lines that begin in bold, or its smaller headings. Places kept as records under this one are added. A room's name shapes it: a "Great hall" is large and has pillars, a "Crypt" has tombs, a "Guard post" is small, a "Cellar" is below ground and a "Loft" upstairs. In a settlement, a "Market", a "Bridge", a "Gate" and "Docks" are the square, the bridge, a gate and the jetties, not buildings.
- A record that names no places gets rooms made up to suit it.

**The key: what is in each place.** Under the drawing is its key. Click a number on the battle map, or a line of the key, and that place opens:

- **Its name**, to change. The battle map stays as it was drawn until you choose **Draw it to suit the names** (a room renamed "Great hall" is then drawn large, with pillars). In a building, each room has its **storey**.
- **Read aloud:** what the party sees, hears and smells on coming in.
- **Entries**, as many as you like, each one an **encounter**, a **trap**, a **puzzle**, a **hazard**, **loot**, a **secret**, a **clue**, a **person**, a **way on** or a **note**. Each has a few words for a name and room for the rest. Change one's kind, or remove it, at any time.
  - An **encounter** lists its creatures and how many. Type a name and the creatures in your books are offered; one picked from them opens its stat block here, and **Put in the tracker** starts the fight with their hit points, Armor Class and initiative filled in.
  - A **trap**, a **puzzle** and a **hazard** have a DC, and a trap and a hazard the harm they do.
  - **Loot** has its coin and its things, offered from the items in your books as you type.
  - A **person** is one of your records.
  - A **way on** is another place, with a link to its battle map (see Joined battle maps, below).
- **Suggest** adds an entry for you to change: an encounter from your books for the party's level, the place's Danger and its Terrain; loot for the party's level and the place's Wealth (a hoard, in a room called a treasury or a vault); or a trap, a puzzle or a hazard from the app's own ideas, with a DC and harm to fit. The party's level is the active campaign's.
- **Add a room**, **remove** one, or move one **earlier or later** in the key. These draw the battle map again, since the battle map is made from the list of places. (Once you have changed a battle map by hand it is not drawn again: see below.)

On your copy of the battle map, letters under a place's number say what is keyed to it: E encounter, T trap, P puzzle, H hazard, L loot, S secret, C clue, N person, W way on. The players' copy has none.

Once a battle map is kept, its key is kept as you write it, without being asked. **Write the key into the record** puts it into the record's text as a **Map key** section: a heading for each place with its size and ways out, the words to read aloud, and a line for each entry. It is for the GM only (a settlement's with nothing keyed to it is for everyone). The app reads the places back from that section, so the text and the battle map agree; if you change the places in the text itself, the page says so and offers to take them from there.

**Drawing another.** **Draw another** lays the same place out differently, whole. Every battle map has a **battle map number**: the same number and choices always give the same battle map, on any computer. **Keep this battle map** remembers it with the record, so it is there, the same, next time. If the record's text later names different places than the battle map was kept for, the page says so and offers to draw it for the text as it is now.

**Changing it by hand.** **Change it by hand**, under the drawing, turns the battle map into a drawing of your own. From the first change on it is no longer made from its battle map number and choices: it is kept as it stands, wall for wall.

- **Choose** picks a room. Drag it to move it, with what is in it and its doors; drag the middle of one of its sides to make it larger or smaller; **Take it away** removes it.
- **Room** draws a new room: drag from one corner to the other. It gets the next number and a place in the key, open and ready to be named.
- **Floor** cuts floor a square at a time. Begun in a room, it adds to that room (rooms need not be oblongs); begun anywhere else, it cuts a passage. In a cave it opens up more cave.
- **Rub out** takes away the thing or the door you click, and fills floor in again where you drag.
- **Door** puts a door, a wide door, an open archway, a secret door, a portcullis or a window in the wall you click, and takes it out if you click it again. The key's "ways out" follow.
- **Thing** sets down stairs, pillars, statues, altars, tombs, thrones, chests, wells, pools, rubble, tables, beds, hearths, shelves, counters, barrels, benches, anvils, stalls, growth, bridges, masts, helms, ballistae, and traps (on your copy only). Click one again to turn it.
- **Number** gives a floor a number and a place in the key: a chamber of a cave, a stretch of passage. In a room that has one, its number moves to where you click.
- **Piece** sets down a ready-made piece whole, turned as you like: a guard post, a shrine with its vestry, a row of cells, a crypt, a vault behind a secret door, a great hall, a well room, a crossroads, a stair, a secret room, a barracks, a collapsed passage. Cut floor from where its passage ends to join it up.
- Drawn past the edge of the sheet, the sheet grows.
- In a **settlement**, choose a building to move it, turn it, make it larger or smaller, give it a number and a place in the key, or take it away; **House** sets down a new one. Streets, walls and water stay as they were drawn.
- **Undo** and **Redo** step back and forward through what you have done, until you leave the page.

Everything can be done from the keyboard as well. With the battle map chosen, the arrow keys move a cursor a square at a time and say what is under it, and Enter uses the tool there: for a room, Enter at one corner and Enter at the other; for floor and rubbing out, Enter to begin, move, Enter to finish. With a room chosen, Alt and the arrow keys move it, Shift and the arrow keys change its size, and Delete takes it away. With the Door tool, Shift and an arrow key puts the door in the wall on that side. R turns a thing or a piece. Ctrl+Z undoes.

**Keeping parts and drawing the rest again.** In a dungeon, choose a room and press **Keep**. **Redraw the rest** then lays the dungeon out afresh around the rooms you have kept: they stay where they are to one another, with what is in them and any doors between them, while every other room is set down anew and the passages and doors are all cut again. Keep the three rooms you like and redraw until the rest suits. **Furnish it again** does the same for one room's contents in a dungeon or a building: its walls, doors and stairs stay, and what stands in it is set down afresh to suit the name it has now.

A battle map changed by hand is kept as you change it, once it has been kept at all. The key works as before, except that a place is added on the battle map itself (draw a room, or number a floor), and one removed from the key comes off the battle map as drawn. **Start again** discards what you did by hand and lays the key's places out afresh.

**Joined battle maps.** A battle map need not stand alone. Under the key, **Joined battle maps** shows what each battle map is joined to, with a link each way.

- **A place that is a record of its own.** Open a numbered place in the key and tie it to a record (an inn in a town, a tower in a keep), or press **Make it one** to make the record, kept under this one. **Its battle map** then opens that record's battle map, and that battle map says where it is: "In Marrow Ford: number 4 on its battle map". A record kept under this one that has the same name as a numbered place is tied to it without being asked. On the Atlas map made from the battle map, the place's pin leads to its record.
- **A way on.** Among a place's entries, a **Way on** says where the place leads and how: stairs down, a tunnel behind the wine racks, a door that opens somewhere else. Choose the place it leads to and **Open its battle map** is a click away; that battle map in turn says "Reached from 10. Cellar of the Gilded Flagon". On your copy a W under the place's number marks it.
- **A level below.** **Add a level below** makes the next level down in one step: choose the place the way down is from, what the level is called, and whether it is a dungeon or a cave. The level becomes a record kept under this one, for you only, with a battle map of its own whose way in is "stairs up to" the place above. Here, a **Way on: stairs down** is keyed to the place, and stairs are drawn in it if you ask (which makes this battle map a drawing of your own, as changing it by hand does). Tunnels under an inn's cellar, caves under a keep, the third level of a dungeon: each is its own battle map, to key, change by hand and take away as a picture.
- **A town or a city in districts.** A town has four districts and a city six, each named for what stands in it (Market Ward, Temple Ward, The Docks) or for where it lies, with a broken line between one and the next. Call them what you like under **Districts**; the key says which district each numbered place is in. **A battle map of its own** makes a district a record kept under the town, with the same streets and houses drawn closer, at 10 feet to a square: its numbered places are the ones that stand in it, ready to be keyed, and it can be changed by hand like any other. **In districts**, among the choices, turns them off. A hamlet or a village is one place.

Each joined battle map is a record like any other: it has its own text, key, pictures and Atlas map, and is shown to the players, or not, by itself.

**Ships.** A ship is a hull and its decks, drawn one under another, stern to the left and bow to the right: a **boat** (two decks, 70 feet), a **ship** (three decks, 110 feet) or a **great ship** (four decks, 150 feet). The top deck is open, with its masts, its helm and a cabin at the stern; below are the decks the crew live and work on, and the hold. Bulkheads divide each deck into compartments with a door on the centre line, a ladder joins each deck to the next, and the key says which deck each compartment is on. The compartments are the usual ones for a ship of its size, or the ones the record names: a "Brig" and a "Hold" go in the hold, a "Captain's cabin" at the stern of the top deck, the rest on the decks between. A ship can be keyed, changed by hand (masts, helms and ballistae are among the things to set down) and taken away as a picture like any other battle map. A record is offered a ship when its name or its **Used for** fact says it is one.

**The lie of the land.** Any battle map can be on ground that is not ordinary. Choose it under **The lie of the land**; the app offers one when the record's name, what it is used for, how its text begins or the name of its realm says so ("the Floating City", "a voidship", a realm called "The Ethereal Realm").

| The ground                    | A dungeon, a cave, a building or a ship                                                                                                                                                         | A settlement                                                                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Overgrown**                 | Growth on the floors, thickest along the walls; some rooms' walls broken by roots.                                                                                                              | One house in six given up to great growths, which stand among the rest; its fields are groves of them.                                               |
| **Shattered**                 | A rift from one side of the sheet to the other. What stood in it is gone; a passage that crosses it is bridged; a room it runs through says so in the key.                                      | A rift through the town. The houses on it are gone, and a great road that meets it is bridged.                                                       |
| **Aloft, in the sky**         | The place stands on an island two squares wide around its floors, with clouds beyond.                                                                                                           | The ground ends a little past the last house. Nothing lies beyond it; where a great road reaches the edge there is a landing stage. No river or sea. |
| **Adrift, between worlds**    | Fragments in the mist. A dungeon's passages are gone: each door that opened on one is lettered, and doors that share a letter open on one another. The letters are on your copy and in the key. | An island in the mist, parted in two by a channel of it.                                                                                             |
| **Unearthly**                 | No wall is straight, and there are more ways round than you asked for.                                                                                                                          | Every street is turned about the middle of the town, more the nearer it is.                                                                          |
| **The void, among the stars** | A black sheet of stars around an island of rock, or around a ship's hull.                                                                                                                       | An island on a black sheet of stars.                                                                                                                 |

A ship on ordinary ground is **at sea**. The ground changes the layout only where the table says; a battle map with ordinary ground is exactly the battle map it was before this version. Once a battle map has been changed by hand its ground is fixed, as its other choices are. A district cut from a town is on the town's ground. These are the app's own plain names: use them for whatever your world calls such places.

**How it is drawn.** Your copy has numbers, secret doors (an S in the wall) and traps; **the players' copy** has none of them. Choose the grid (on the floors, over the whole sheet, or none), the rock (hatched by hand, filled in, or left plain), the paper (white, parchment, or none, for laying over something else), and whether rooms have their furnishings. A dungeon, a cave or a building is drawn at 5 feet to a square; a hamlet or village at 10, a town at 20 and a city at 30.

**Taking it away.**

- **Picture (PNG)** at 50, 70, 100, 140 or 200 pixels to a square, as shown: your copy or the players'. Set the grid in a mapping tool or a virtual tabletop to the same number of pixels and it lines up. **Drawing (SVG)** is the same as line art, sharp at any size.
- **Add to the record's pictures** puts the picture on the record, for you only until you show it to the players there.
- **Make it a map in the Atlas** makes a map of the players' copy, with a hidden pin on each numbered place (a pin for a place that is a record of its own leads to that record) and the scale set, so the ruler measures true. Show the map and its pins to the players as you would any other, and put it on the table display. Drawn again from a new battle map, the same map is updated and any pins you added are kept.

**Ink or painted.** A battle map is drawn in **ink** unless you choose **Painted** under "How it is drawn": then its floors are stone, earth or timber, the rock and ground around it are rock, grass and bare earth, all from photographs, and its walls are shaded. Its furnishings are painted as what they are (timber with its grain, dressed stone, cloth, iron, water, fire), each with its shadow. And it is **dressed**: torches on the walls and their light, firelight from a hearth, rugs in a house, cracks, damp, moss and cobwebs in a dungeon, stones and puddles in a cave; in a settlement, roofs lit from the north-west, shadows, chimneys, stalls in the square, boats at the piers, hedged fields, bushes and stones. Dressing is drawing only: it is no part of the battle map or its key, nothing in it is in anyone's way, it is the same every time, and **Dressing** turns it off. It is the same battle map with the same key and numbers, as a picture of the same size, and it is for playing on: ink is the one to print. The grid, whose copy it is, furnishings and the name on the sheet are chosen as before; rock and paper are ink's alone. The choice is remembered on this device.

The battle maps are made by the app itself, with no services from elsewhere: they work offline, and what you draw is yours to use as you like. The painted style's six textures come from [Poly Haven](https://polyhaven.com) and are in the public domain (CC0), so pictures made with them are yours too.

## Campaigns

Create multiple campaigns within the same world, each with a premise, dates, status, players, active factions and notes. A **campaign state overlay** records campaign developments without overwriting encyclopedia records. Developments that should become shared lore are proposed through **Canon Review**, then approved or rejected separately.

Party sheets provide 2024-oriented D&D basics: ability scores and modifiers, level-based proficiency, saving throws, skills, AC, HP, initiative, conditions, exhaustion, concentration, spell slots, rest tracking, equipment and custom setting mechanics.

Each character has a full **D&D 2024 character sheet** that holds everything on the official sheet, laid out like a ledger. A framed portrait, identity and the numbers needed every turn sit down the side: Armor Class with Shield, initiative, speed, Proficiency Bonus, passive Perception, size, Hit Points with a damage and healing box, Hit Dice, death saves, Heroic Inspiration, and short and long rest buttons. Everything else is in tabs:

- **Abilities**: ability scores with their saving throws and skills grouped under them, proficiency and Expertise shown as diamonds, passive scores, armor training, weapon, tool and language proficiencies, and Weapon Mastery.
- **Combat**: weapons and damaging cantrips (pick a weapon and its bonus and damage are worked out), class resources such as Rage or Focus Points, conditions, Exhaustion and concentration.
- **Spells**: spellcasting ability, modifier, save DC and attack bonus, spell slots with totals from the class table, and cantrips and prepared spells with casting time, range, Concentration, Ritual, Material and notes. Spells are picked from the SRD 5.2.1's 339 spells, with their full text.
- **Inventory**: armor worn (which sets AC), equipment, three magic item attunement slots and coins.
- **Features**: class features, species traits and feats as cards with their rules text, filled in from the SRD for its classes, subclasses, species and feats.
- **Story**: appearance, personality and backstory.
- **Thinning**: the world's own page (below).
- **Log**: every change, who made it (the player or the GM) and when. A burst of typing makes one entry.

The rules come from **rules packs**: the built-in SRD 5.2.1 (character rules and spells, plus its creatures, magic items, gear and hazards for the GM), which you can turn off, and packs you import from your own books or homebrew as a zip of Markdown files, which can hold creatures, hazards and items of your own as well as spells and character options (see [Rules packs](RULES_PACKS.md)). Packs stay in your library: the GM app and table server use them, but they never reach the published handbook or an export. Each people page names the species rules it uses, and the sheet uses exactly those, so a Sea Elf never picks up the SRD's Elf traits.

Packs imported from your books also bring **creatures and items**:

- **Your Books** (DM Tools) lists every creature and item, with search and filters by challenge rating and rarity. Only the GM sees it.
- The **encounter tracker** has an **Add a creature or person** box: pick a creature (from your books, or one of your own records) and its name, HP, AC and initiative fill in, and its stat block opens from its row. A name typed in full and added without picking is linked to the one creature or record of that name; Add says what it added.
- An **NPC card** that says "Use the Priest stat block" carries the full Priest block from your books, folded under the card.
- **Treasure** shows what rolled items and the party's items do, and so do the players' Party Treasure page, a sheet's equipment and attuned items, and the builder's starting kit. Generic magic items work on any base item, so "Flame Tongue Longsword" or "Weapon, +1" find their rules.

Species, class, subclass and background are dropdowns: the world's peoples (each noting which species rules it uses), the classes, the subclasses each class page lists, and the world's and the Player's Handbook's backgrounds, with **Other…** for anything else. When a class is chosen on a sheet that lacks its basics, a bar under the sheet's header offers **Fill in**: saving throws, Hit Die, hit points (the fixed value, if the sheet has none), armour, weapon and tool training, the class features, spell slots and class resources, all at the sheet's level. The Features and Spells tabs keep their own links to redo one part later. The GM edits everything on the sheet, the level and Thinning included; the GM's setting mechanics, world ties and notes are on a **GM only** tab that players never see, in the sheet or its log.

Each character also has a **character page** for the world's own rules: their named memories, their true name and who knows it, and their Thinning track. Players keep their sheet and page up to date on the player server with a private code (they can change everything but level and Thinning); the GM is the only one who changes Thinning, and can give a sheet a new code. A struck memory stays struck. Portraits, sheets, pages and their change logs travel with campaign exports and backups, and never appear in the published handbook.

**Party progression.** On **Party and Characters**, the **Progress** panel sets how the campaign's party advances: **Milestones** (you say when) or **Experience**.

- **Award experience:** an amount shared between the characters you tick, or the amount for each; the session it was for and what for. Each character's XP goes up on their sheet, and the award is in the panel's list (**Take back** takes the XP off again). A character with enough XP for the next level (the 2024 rules' totals) is marked **Has earned level N**, with a **Give a level** button.
- **A milestone:** the characters you tick gain a level. **Give a level** on a character's row gives one level to that character; the notice that follows has **Undo**. **Take back** on a level in the list asks whether to **Take back the level too** (the default while the level's choices haven't been taken on the sheet) or **Only remove the note**. The Progress panel sits below the sheet.
- **Taking a level:** when a level is given (a milestone, **Give a level** on the panel, or **Give level N** under the Level box on the GM's sheet), the character's sheet shows **Level N is waiting**, for the player on the table server and for you. **Level up** shows what the level gives and asks for the choices:
  - hit points: the fixed value, or the Hit Die rolled (typed in, or rolled there), with Constitution;
  - a subclass, at the level it is chosen;
  - an Ability Score Improvement (two +1s, or one +2) or a feat instead; an Epic Boon at level 19;
  - the level's class and subclass features, with their text;
  - what else changes: Proficiency Bonus, spell slots, cantrips and prepared spells to choose, weapon masteries.

  **Take level N** fills the sheet in: hit points (and one more for each earlier level if Constitution's modifier rose), features, spell slots and rest uses (keeping what's spent), and the Armor Class and weapon attacks the sheet had worked out. Anything the player wrote or changed by hand is left alone, and **I'll do it by hand** changes nothing. A level set with the Level box on the sheet is set by hand and offers nothing.

- **Who was there:** a session's page has a tick for each character. Award experience ticks those who were at the session, and the Progress panel shows how many sessions each character was at.
- **Rolls the whole table sees.** On a character's sheet (the player's own on the table server, and yours), the numbers can be tapped to roll: an ability check, a saving throw, a skill, initiative, a death saving throw, and each attack's **Roll to hit** and **Roll damage**. **Advantage** or **Disadvantage** applies to the next d20 and then goes back to normal. The app rolls the dice (a result can't be typed in), and the roll goes to the table's log:
  - on every player's phone, a line at the bottom shows the newest roll ("Ash rolled 17 · Stealth"); a tap opens the last few, and the cross puts it away until the next one;
  - your **Dice Roller**, DM Screen and Live Session show everyone's rolls as they happen;
  - your own rolls are **behind the screen** unless you untick it, and one made behind it can be shown to the table afterwards (**Show the table**);
  - the log keeps the latest 200 rolls of a campaign; **Clear** empties it.
- **A table display.** A page made for a television or second screen at the table: the campaign's handbook address followed by `/table` (**Open the display** in the GM app opens it in a new window to drag across; **Full screen** fills the screen). You choose what it shows, from **Live Session → Table display** or the DM Screen:
  - the **title card** (the campaign's name and date);
  - a **map** players can see, whole on the screen, with its pins by name, the party's trail and where it is now, and darkness over what it hasn't found while a session is running;
  - a **handout** (its picture and text, large); showing one gives it to the players, as handing it out does;
  - a **record's picture**, from the record's page (**Edit pictures → Show on the table display**), if you ticked "Players see it" and the players know the record.

  Beside it, while there are any: the **turn order** of the running fight, and the table's **rolls** of the last five minutes. It follows what you do at once, and it can only show what players may see: something hidden again goes back to the title card.

- **One sheet, two people.** You and a player can both have a character's sheet open. What either changes shows on the other's screen at once, without reloading: damage you deal, an award, a spell slot they spend. A save sends only the fields that changed, so if you both change different things at the same moment, both stay. If you both change the same field, the later one stands.
- Awards and attendance travel with a campaign export.

The handbook's **Make a Character** builder makes a complete character at any level from 1 to 20, step by step, with the sheet building itself alongside: people, class and subclass, background, ability scores (standard array, point buy, rolled or entered, then the background's increases and each Ability Score Improvement or feat), skills, Expertise, languages and weapon masteries, starting equipment or gold, spells, portrait, looks and personality, and ties to the world. It ends with the sheet on two printable pages laid out like the official one, and on the table server **Send to my sheet** fills in the player's sheet (at the level the GM set). In the GM's own app it opens in the same window from **Add character → Build step by step** on Party and Characters (or the sidebar's Make a Character), with **Back to Party and Characters** above it. Its last step's first button is **Save to the party**: it adds the finished character to a campaign's party, with its portrait, opens it there with a notice, and clears the builder for the next one (**Start again** in the builder's header clears it by hand). A blank sheet in the party (the first-run wizard's names) has **Build step by step** on its card: the builder starts with its name and level and saves into that character. The table server and the published handbook never show these; there the button is **Send to my sheet**.

Quests support a **players see** flag. Adventures include premise, hook, stakes, opposition, clues, obstacles, rewards, approaches, consequences and an **if ignored** outcome. Story arcs connect related adventures. Scenes can be reordered, reused across adventures, and arranged in a branching visual flow editor.

**Undo for plans and campaign changes:** faction plans and campaign-specific world changes show **Recent changes**, each with **Undo**. One action is one step (recording a new value also brings back the one it replaced; advancing a plan also removes the change it logged), and typing in a plan joins one step. A change that something later changed again waits until that one is undone.

## Session preparation and play

### Session preparation

Prepare recaps, party location, goals, scenes, NPC notes, read-aloud text, clues, encounters, treasure, consequences and unresolved questions.

### Live Session Mode

The table-side dashboard consolidates current scene and read-aloud material, encounter tracking, a quick event log, quest updates, proposed changes, relevant NPC cards and dice. From the session you can reveal a record's existence, an allowed section or a fact written for players. Reveals are recorded in the session log and available to the recap workflow. GM-only and secret sections are not selectable for ordinary publication. With two or more campaigns, a reveal goes to the session's campaign unless you choose **Everyone**, so one group never sees what another learned.

### After the session

Generate a recap draft from recorded events and edit it before sharing. Review proposed world changes and choose what should remain campaign-specific or enter Canon Review.

### Encounter and initiative tracker

Roll or enter initiative, manage rounds and turns, track damage, healing, temporary HP, 15 conditions, 2024 concentration saving throw DC, defeated and hidden combatants, and add the complete party to an encounter.

- **The party's hit points are their sheets'.** A party member in a fight shows the hit points on their sheet. Damage or healing in the tracker goes to the sheet, and what the player changes on their phone shows in the tracker.
- **Initiative.** **Roll missing** rolls for everyone without one. Creatures added together (Count 3) roll once for all of them. A player who rolled Initiative from their sheet in the last quarter of an hour keeps that roll.
- **Rolls from the stat block.** Open a combatant's stat block in its row: each attack has its **to hit** and its damage as buttons, and each ability score rolls a check. The roll shows above the turn order and goes to the table's roll log behind the screen; **Show the table** shows it to the players.
- **What runs out.** A creature added from a stat block brings what it has that runs out: **legendary actions** (back at the start of its turn), uses each day (Legendary Resistance 3/Day) and abilities that **recharge** (Fire Breath, Recharge 5–6). Use one with the minus; at the start of its turn the tracker says which to roll a recharge for, and the die on the chip rolls it.
- **Effects that end.** **Effect** on a combatant's row takes a name and a number of rounds (Bless, 10). It ends at the start of the turn of whoever's turn it was when it began (the caster's, as the rules run), and the tracker says so.
- **Experience at the end.** **End combat** adds up what the foes marked defeated were worth, from their stat blocks, and **Award it** shares it among the party members who were in the fight (see Party progression).

Other table tools include a DM screen, NPC quick-reference cards, faction agendas, world events, random tables and dice notation such as `2d6+3`, `1d20 adv`, `4d6kh3` and `d%`.

**Generators** (Live → Make it up → **People and Shops**) are for when the party goes where you hadn't planned:

- **People:** six at a time, each with a name in one of your world's styles (or a built-in style: common folk, dwarven, elven, halfling, gnomish, orcish, draconic, infernal), what they do, a look, a manner, something they want and a secret. Say what they do yourself ("ferry keeper") or leave it to chance.
- **Shops:** a general store, smithy, apothecary, stable, tavern, tool shop or arcane shop, with a name, a keeper, and its stock and prices from your rules' items. Put it in a place and its **Wealth** fact decides how much it has: a poor place has less and nothing costly, a rich one has more and rarer magic. A magic item with no price of its own is priced by its rarity.
- **Battle maps** of a dungeon, a cave, a building, a settlement or a ship, drawn in ink with a grid, are under **Atlas → Battle maps** (see [Battle maps](#battle-maps-plans-of-places-dungeon-maps-floor-plans-town-maps)).
- **Keep as a record** turns any of these into an ordinary record (the shop inside its place, a place with its battle map and its key), for you only until you reveal it. Nothing else is saved.
- **Weather** is on the campaign calendar and the session prep board: today's and the six days after, from the season of the campaign's date and the **Terrain** of where the party is. A day's weather stays the same however often you look, it comes in spells of a few days, and it says what it does at the table (heavy rain, strong wind, extreme cold or heat, fog). Places with no sky have none.

Rules reference entries use labels: `OFFICIAL`, `HOMEBREW`, `OUTSIDE 2024 CORE` or `UNVERIFIED`. Worldkeeper does not bundle purchased rulebooks or licensed monster stat blocks.

## Modules: a standard D&D campaign, or Oros

The app runs as a plain D&D 2024 campaign tool with whatever books you import. Optional features are **modules**: a worldbook switches on its own, and you can switch any of them on or off for your own world in **Settings → Modules**, for the whole library or for one campaign.

| Module                            | What it covers                                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Thinning, true names and memories | The Thinning tab on sheets and character pages, with true names, named memories and Shardscarred                               |
| The Return (a clock)              | A clock for the GM, with stages, omens and a jump from the worldbook; its signs and omens for players                          |
| Fading salvage                    | Treasure from some regions fades unless it's anchored                                                                          |
| The setting's treasure            | The Treasure tool's regional tables and the world's own items. Off: it rolls from your books                                   |
| Vaults                            | The sealed vaults page: keys, conditions and state per campaign                                                                |
| Shards                            | The shards page: holders, locations and state per campaign                                                                     |
| Depths explorer                   | A realm of layered domains, from the border to the deep                                                                        |
| Quick reference                   | The setting's own one-page reference                                                                                           |
| Renown                            | Faction standing, with ranks from the worldbook (or a plain ladder: Hostile, Unfriendly, Neutral, Friendly, Honoured, Revered) |

A switched-off module leaves the menus, the sheets, the player view and the published handbook, and its pages and actions are refused. Nothing is deleted: its data stays, and comes back when you switch it on. A library without a setting pack starts with every module off. Your players' own notes are always on their character page, in their own tab.

**From your books** (see [Rules packs](RULES_PACKS.md)):

- **Character options.** The sheet and the builder list the world's peoples, classes and backgrounds first, then every other species, class, subclass and background in your rules packs. With no world pages, the books' options are the whole list.
- **Species and Classes in the handbook.** The Classes tab lists every class in the rules in use: a class with a page of its own (the setting's callings) shows that page; the others show their hit die, saves, skills, features by level and subclasses from the rules. A handbook with nothing revealed yet still offers Species and Classes and the character builder.
- **Treasure.** The Treasure tool rolls at any place in your world: a place your worldbook covers uses its regional tables (when the setting's treasure is on); anywhere else rolls magic items by tier and rarity from the SRD and your books, with gems and art objects for goods, scaled by the place's **Wealth** (a poor place has half the coin and an item fewer; a rich one double the coin and an item more). The 2024 treasure tiers belong to the rules, not to any setting.
- **Encounters.** Your Books → Encounters, and "Suggest from your books" in a live session, offer groups of creatures for the party's level within the Dungeon Master's Guide (2024) XP budget, in a place's terrain. A place's **Terrain**, **Danger** and **Wealth** are facts on its record (forest, hills, coast…; safe, risky or deadly; poor, modest or rich), and a place takes any it doesn't give from the place it's in; a setting pack can give terrain for its own places (Oros's `encounters/terrain.json`). Danger sets the difficulty. "Put in the tracker" makes it an encounter, with HP, AC, initiative and stat blocks filled in.
- **Encounter tables for any region.** A region's panel on the map has **Make a table**: eight rows of creatures from the rules packs you have on, for its terrain and danger and the party's level. **Regenerate** rebuilds it; **Copy to edit** makes it your own. Hand-made tables (a pack's or yours) come first, and a journey that rolls encounters where there is no table gets one made. Random tables now belong to a region and a band of levels.
- **The worldbook's rules.** The Oros worldbook brings its own rules pack (84 creatures, 8 hazards, 34 items and 40 species for its peoples, CC BY 4.0; a people plays as the book's species where the GM has the book, else the world's own), switched on when you add the worldbook and off when you remove it; you can also turn it on in any library in Settings → Rules packs. Its stat block cards show only while it's on. With Thinning switched off, its few Thinning-based entries use standard-rules versions.
- **Stat blocks of your own.** Any creature or NPC of yours can have a stat block, made on its page (**Give it a stat block**), three ways. For a new monster, **Your Books → Your own → Creatures → New creature** (or search for "monster") asks for its name, makes the Creature record and opens its stat block form on **Its own**:
  - **A book's stat block:** a creature from the SRD or your books, with what's different about this one and how it fights. The card takes its AC, Hit Points, initiative and Challenge Rating from the book block, which is folded under it.
  - **Its own:** the whole stat block in the 2024 layout: size, type and alignment, Armor Class, Hit Points, speed, the six ability scores, Challenge Rating, saving throws, skills, vulnerabilities, resistances, immunities, gear, senses, languages, and its traits, actions, bonus actions, reactions and legendary actions. The block shows as it will read while you write it. What follows from what you wrote is filled in: type `7d8 + 7` and Hit Points read `38 (7d8 + 7)`; the Challenge Rating gives XP and Proficiency Bonus; initiative comes from Dexterity unless you give one. **Start from a creature** copies a creature from the open rules (the SRD and open packs) for you to change; a creature from a book you own isn't copied, so the book's words stay in the book.
  - **A hazard:** a trap, a sickness or a dangerous place, with its trigger, effect and countermeasures. Any record can have one (**More → Stat block or hazard**), not only creatures and people.
  - A worldbook's stat block for a record can be replaced with your own (**Write your own**); remove yours and the worldbook's is back. Your stat blocks show on the record's page, in **Your Books → Your own → Creatures** and **Creatures and hazards** (marked "Your own"), in the encounter tracker's add box and, for a creature with a Challenge Rating, in encounter ideas; they travel in backups and shared worldbooks.
- **Open rules for players.** An openly licensed pack (CC BY, OGL, CC0, ORC) can be published: tick Publish to players, and its options join the SRD in the published handbook's character builder. Packs from your own books never are.
- **Open content.** Settings → Rules packs → Add open content from Open5e brings in openly licensed sources (Level Up A5E, Kobold Press and others), each as its own pack with its licence.
- **Worldbooks and your books.** A worldbook names rules, never holds book text. Sharing one asks whether the books it draws on are required, optional, or swapped for open stand-ins (safe mode, which keeps the originals for GMs who have the books); adding one says what's missing, by book, and a new library started with a worldbook whose books you all have uses your books alone.
- **Books only.** Settings → Rules packs → Books only sets the open rules (the SRD, open packs) aside so a library uses only your books. It says first what your books don't cover, and keeps the open rules for just that (no classes in your books: the SRD's classes stay); turning it off brings everything back as it was.
- **Items and spells of your own.** **Your Books → Your own** holds the magic items and spells you made, with **New item** and **New spell**. They are kept in the library (not with your books' rules), so they travel with its backups and shared worldbooks.
  - **An item** has a kind (Wondrous Item, Weapon (Longsword)…), a rarity or none, attunement, worth, weight and what it does. It joins the books' items: it is in Your Books → Items, the Treasure tool rolls it at its rarity, and a sheet or the party's treasure shows its rules by its name. An item of yours wins over a book's of the same name.
  - **An item record** (an Item or Artifact in your world) has **Give it rules** on its page: the same form, and the rules go by the record's name. When a book or the worldbook already has an item of that name, its Rules panel shows those rules, and **Write your own** opens the form filled in from them.
  - **Add to the party's treasure** on each of your items puts it in the active campaign's treasure with its rarity and worth. The Treasure page's **Add something by hand** offers the names of your books' items and your own as you type, and one picked brings its rarity and worth. What the treasure says a character carries shows on their sheet's Inventory tab, with its rules.
  - **A spell** has a level, school, casting time, range, components, duration, ritual, the classes whose spell list it is on, and what it does. It shows in the sheet's and the builder's spell lists for those classes, at your table and in the published handbook. A spell of yours replaces a book's of the same name.
- **Encounter tables.** When a table row names creatures in plain words ("4 bandits and a bandit captain"), their stat blocks from your books are a click away. The setting's own creatures keep their own stat blocks.

**The rules are D&D 2024.** The sheet and builder do their arithmetic by the 2024 rules: backgrounds raise ability scores, the 2024 class tables, weapon mastery. Books written for the 2014 rules import fine, and their species, subclasses, spells, feats, items and creatures can be used, but characters are built and calculated the 2024 way.

## Libraries: more than one world

One installation holds several **libraries**. Each is a world (or set of worlds) of its own: its own records, campaigns, settings, backups and handbook. Your books' rules and worldbooks are shared, so they're imported once; each library chooses which it uses. A book you import is on in the library that's open and off in the others until you tick it there.

- **The Library menu** (the gear, top right) names the open library and lists the others to open. **New library…** makes one and opens it with **Start your world**.
- **Library → Libraries** manages them: rename, **Duplicate** (a copy of the records, campaigns, settings and pictures, to try something risky in), **Archive** (hidden from the list, its files kept; **Restore** brings it back), and **Show in folder** in the desktop app.
- **Open a library from a file** turns a full-world ZIP (**Add and Share → Full world**) into a new library: how a world goes to a co-GM or another computer.
- Backups and restores are each library's own. **Back up everything** keeps every library and your books' rules and packs in one file; **Open everything from a file** adds them to another installation. The table server serves the library that's open.
- **The desktop app** opens the last library; with several, its start asks which.

## Updates

Once a day the app asks GitHub for this project's list of releases, and shows a note in the top bar and in **Settings → Updates** when a newer version exists, with a link to its page. It sends nothing about you, your computer or your worlds. Turn it off in Settings; **Check now** still works when it is off.

In the desktop app, **Update and restart** does the rest: the app downloads the new version from this project's releases, checks its signature, installs it over itself and opens again. Nothing is downloaded until you choose it, your worlds are untouched, and each library is backed up before the new version changes anything in it. On Windows an update writes over the app's folder without clearing it; from 1.1.13 the app removes what the last version left there when it starts, and publishes only its own files. Run from source, or installed from a Linux `.deb` or `.rpm`, the note links to the release instead. See [Installing The Worldkeeper](INSTALL.md).

## When something goes wrong

- **A log on your computer.** The app writes what it does and every error it didn't expect to a small text file in your data folder (`logs/worldkeeper.log`). It records the kind of request an error happened in, never what you typed, and is not part of any backup or export.
- **Copy details for a bug report** (**Settings → Help and bug reports**): the app's version, your system, how big the library is and what the log says, as text you can read before sending. It holds nothing from your world, and the app sends nothing itself: you paste it into the report.
- **A screen that breaks says so**, with the same button, instead of going blank; the rest of the app keeps working.
- **A library that can't be opened** gets a page that says what happened, that nothing was changed, and what to do, with the details on it.

See [When something goes wrong](TROUBLESHOOTING.md).

## The GM app on another device

The GM app normally answers only on the computer it runs on. To run a session from a tablet at the table, or prepare from a laptop in another room, open **Settings → The GM app on another device** on that computer:

1. **Set a password** (at least 8 characters).
2. **Open it to the network.** The card shows the address (and a QR code) for the other device, on a port of its own (4330).
3. On the other device, open the address in its browser and give the password. It is the whole GM app, working on the same library.

How it is kept safe:

- Nothing of the library is sent to a device that hasn't signed in: only the app's sign-in page.
- It is closed every time the app starts, until you open it. Closing it, changing the password or **Sign them all out** signs every device out at once. A device stays signed in for 12 hours after it was last used.
- After five wrong passwords, signing in is locked for 30 seconds, then longer each time, up to 15 minutes.
- The password, and opening and closing, can only be changed on the computer itself. Only a salted hash of the password is kept, outside the library, so it is never in a backup or an export.
- The connection is not encrypted. Use it on your own network at home; don't open it on public Wi-Fi, and don't forward its port to the internet.

Players never need this: they use the table's address.

## Library management

The **Library** menu (the gear, top right) holds import preview, confirmation and history, exports, Canon Review, broken-reference reporting, change history, backup and restore, and app settings.

**Canon controls:** Changes are versioned with reasons. Edited canonical records can be reviewed using diffs and either approved or reverted. Where Canon Review is on (an imported archive or Oros, or by choice in **Settings → Canon**), new entries start `PROPOSED`; in your own world they are Canon at once. Campaign overlays do not silently promote local developments to universal canon. Protected setting bibles and original references are retained verbatim.

**Import controls:** Preview handles duplicates, source precedence, redirects, templates, edits made locally, and unavailable references. Unchanged entries stay untouched, and disappearing source entries are not automatically removed.

**Bulk tools:**

- **Select** on any list of records, tick the ones you mean (or the box at the top for all the list shows), then change them together: add or take off a tag, put them inside another record, move them to another world or realm, set their canon status, reveal them to players or hide them (everyone's, or only the active campaign's), or archive them.
- **Tags** (Library → Tags) lists every tag with how many records carry it. Rename one everywhere, rename it onto another to merge the two, or remove it.
- **Merge** (a record's **More → Merge another record into this**) is for two records of the same thing. The one you're on stays and takes the other's names, tags, facts, text, notes and pictures; whatever pointed at the other (records inside it, quests, map pins, what campaigns know, links in text) now points here, and the other's address leads here too.
- **Open Questions** (with the Oros worldbook) lists everything the library leaves undefined and where each stands: open on purpose (the world's mysteries), answered by a later addition (linked), or still to do. It is a report only and changes nothing.
- **Find and Replace** (Library → Find and Replace) changes a word or a name wherever it is written in your records. You see each record's first change before and after, untick any you don't want, and then replace.

Every record these change keeps its earlier state in its History, where it can be put back; merging and replacing also make a backup first.

**Your own notes:** **Add and Share → Your notes** brings in an Obsidian vault or any folder of Markdown: choose the folder (or a ZIP of it), say what each folder holds, and each note becomes a record. Links between notes (`[[Like this]]`) link the records, pictures a note embeds become its record's pictures, and front matter gives the name, alternate names, tags, type and facts. It goes through the same preview and confirmation, and bringing the same notes in again updates the records instead of doubling them. See [Data](DATA.md#bringing-your-own-notes-an-obsidian-vault-or-plain-markdown).

**Exports are complete:** the JSON export holds every table; a Markdown export brings back its realms, templates, canon flags and reveals when imported again; a full-world ZIP loads into an empty library with its pictures; a campaign export carries everything the campaign keeps, names what it needs, and reports what an importing library lacks.

**Worldbooks:** **Library → Worldbooks** adds, updates and removes a whole world. What a pack ships is marked as the pack's, so an update or an uninstall never touches your own records. See [Writing a worldbook](WORLDBOOKS.md).

For the detailed import/export and restore workflow, see [Data, Imports, Backups & Exports](DATA.md).

## Player view and distribution

The local `/player` interface provides a preview of material that has been explicitly revealed. **Several groups in one world:** each reveal goes to one campaign or to everyone, and each group sees what's common knowledge plus what it learned; a record's Reveal to players tab shows who knows each section and fact, and promotes a campaign's reveal to everyone or takes one back to a single campaign. Maps, pins and outlines work the same way. **Each campaign has its own handbook address** on the table server (`/player/c/<code>`), shown with a QR code on the campaign's overview, so two groups can use the table server at once, each seeing only its own. A separate player-only server on port 4320 mounts no DM routes and is intended for trusted LAN use. Its one write route is a character's own page, opened with that character's private code. A static handbook can be exported as a ZIP or published to a GitHub Pages branch. The handbook updates when republished, not whenever the local campaign changes.

**Important:** Publication filtering should be tested and manually reviewed, especially for labels and other indirect disclosure paths. Content placed in Git history may remain accessible after it is removed from a newer snapshot. See [Player View & Publishing](PLAYER_VIEW.md).

## Interface and technical options

The application has two themes, **Warm Parchment** (the default) and **Dark Codex**, switched from the top bar and remembered on each device (the desktop app keeps one address between starts, so what you chose is still there next time) (Settings also has **Reduce texture**). Navigation collapses to an icon rail; the Live page and the player side are laid out for tablets and phones at the table. The shared components and the design rules are in [the design overhaul](DESIGN_OVERHAUL.md); developers can see every one on the Style Guide page (debug mode). A Tauri desktop build path bundles the server, SQLite driver and its runtime to avoid requiring an external Node installation for end users.

The world is stored locally in SQLite plus an uploads folder; no paid API or AI dependency is required. An optional AI assistant is planned, but is not represented as a shipping feature. If developed, generated content should enter as `PROPOSED` drafts and require GM approval.

## Canon and safety principles

- Missing source facts are left `UNDEFINED`, not invented.
- Original source documents and stable IDs are preserved.
- Revisions and review decisions remain traceable.
- Campaign state is distinct from shared world canon.
- Player-facing information is built through a dedicated, filtered projection.
- Markdown rendering excludes raw HTML; uploaded images are content-checked and SVG files are refused under the documented policy.
- External writes are validated.

These describe the application's intended and tested design constraints, not an absolute promise of bug-free operation. For security issues, see [Security Policy](../SECURITY.md).
