# The Worldkeeper

**Your world. Your canon. Your campaigns.**

The Worldkeeper is a **free, open-source, local-first worldbuilding encyclopedia and D&D 5e (2024) campaign manager**. Start a world of your own or bring in the lore you have, connect characters, factions and locations, draw and explore maps, prepare and run sessions, and share with your players only what they have discovered.

It is for the **GM** who keeps a world and runs D&D 2024 in it: one campaign or several, at a table with the players in the room and their phones on the same network.

Build **a world of your own**, with its own worlds, continents and planes, calendar, kinds of record and templates, from a first-run wizard. Or play in **Oros**, a shattered world of Aetheris, Kaelmar and the Ethereal Realm, which comes whole with the app as a **worldbook**. Share your own world as a worldbook, and add the ones other GMs share. Either way it runs a **standard D&D 2024 campaign** from the SRD and the books you own, keeps stable IDs, source references, canon labels and GM secrets, and manages independent campaigns in the same world.

**No account, required cloud service, paid API or AI dependency.** World data lives on your computer in SQLite and an uploads directory, with backups and portable exports.

> **Status: the beta's last stretch.** Every 1.1.x version is the beta: the features are in, and the first release, **2.0.0**, is being prepared ([the release plan](docs/RELEASE_PLAN.md)). What stands before it is use, not features: the owner's own installs, an update and sessions at a real table, then a release candidate used for two weeks. There is no date. Your worlds are safe across updates ([the upgrade promise](docs/DATA.md#the-upgrade-promise)), and every release is tested against libraries made by older versions. Not yet done: the installers are unsigned and have been run only by automatic checks, not by a person on a Mac or a Windows PC; nobody has yet run a real session at a table with it; nobody who uses a screen reader every day has tried it; and the guides and first screens have been judged by the owner alone. Keep your own backups. [What's new](docs/WHATS_NEW.md) tells each version's story, and [Development Status](DEVELOPMENT_STATUS.md) says what is and is not verified.

## Get it

### The desktop app

Download the installer for Windows 10 or 11, macOS 12 Monterey or newer (Apple silicon) or Linux from [Releases](https://github.com/n1x-shell/Worldkeeper/releases). The installers aren't signed, so Windows and macOS warn the first time you open the app: [Installing The Worldkeeper](docs/INSTALL.md) has the steps for each system, how to check a download, and how updating works. Which systems and versions are supported, and for how long, is in [What is supported](docs/SUPPORT.md). If there is no installer for your computer (a Mac with an Intel processor), run it from source.

### Run from source

Requires **Node.js 22 or later**; **26**, the current LTS, is recommended (`.nvmrc`).

```bash
git clone https://github.com/n1x-shell/Worldkeeper.git
cd Worldkeeper
npm ci
npm run build
npm start
```

Open <http://127.0.0.1:4310>. A fresh library opens on **Start your world**.

For development, run `npm run dev` (API on port 4310, Vite client on port 5173). For the full command list and environment variables, see [Development](docs/DEVELOPMENT.md); for building the desktop app, the [desktop build notes](docs/DESKTOP.md).

## First steps

1. **Start your world.** A fresh library opens on a short wizard: **Build my own world** (its name, calendar and shape, a first campaign with its town and party, and a map), or **Play in Oros** (the whole world, its maps and adventures). Every step can be skipped and changed later.
2. **Look around.** The dashboard's **Getting started** card lists things to try. Make anything with **New** in the top bar, search with `Ctrl+K`, and press **?** on any screen for the part of the guides about it.
3. **Prepare a session.** The campaign's **Overview** opens on its next session: **Open prep** for your notes and what the world offers, then **Start live session** at the table.
4. **Let the players in.** On the campaign's overview, **Open the table**: players scan its QR code with their phones and see only what you have revealed.
5. **Keep a copy.** **Library → Backups → Back up everything** makes one file to keep somewhere else.

The [Quick Start](docs/QUICKSTART.md) walks through each step. Every guide is also in the app, under **Library → Help**, and works offline.

## A look around

Actual screenshots from Worldkeeper: a world of one's own, _Ostmark_, and Oros with a sample campaign, _The Loose Thread_.

### Start your world

A fresh library opens on a short wizard: your world's name, calendar and shape (or Oros), rules and modules, a first campaign with its town and party, and a map. A few records that teach come with it, and the dashboard's **Getting started** card follows what you try.

| Its shape                                                                                        | Getting started                                                                                                      |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| ![The wizard's shape step: Ostmark with two continents and a plane](docs/images/start-world.jpg) | ![The new campaign's overview after the wizard, with the Getting started checklist](docs/images/getting-started.jpg) |

### New ▸ anything

Make any kind of record, **Guided** through its template (facts as proper inputs, one step per section, then a review of what players can see) or **Advanced**, as Markdown in the editor beside its preview.

| Guided: the review                                                                                                      | Advanced: Split view                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| ![A new NPC's review step: the record as it will read, its links and what players will see](docs/images/new-guided.jpg) | ![The same NPC in Advanced mode: the template's Markdown beside its preview](docs/images/new-advanced.jpg) |

### Several groups, several worlds

Run two groups in one world without either seeing what the other learned: each reveal goes to one campaign or to everyone, and each campaign has its own handbook address on the table server, with a QR code to scan at the table. Keep unrelated worlds in libraries of their own, and switch between them from the Library menu.

| Who learns this                                                                                                                                                            | Each campaign's handbook                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| ![Hollow Refuge's Player view: revealing to The Loose Thread only, who knows each section, and exactly what that group's players see](docs/images/reveal-per-campaign.jpg) | ![The Loose Thread's overview with its handbook code, address and QR code](docs/images/handbook-address.jpg) |

![Library → Libraries: Oros, Ostmark and a copy, with the Library menu open to switch between them](docs/images/libraries.jpg)

### Worldbooks

A **worldbook** is a whole world in one file: its realms, record types, templates, calendar, records, links, timeline and maps. Oros comes with the app as one. **Share as a worldbook…** makes one from your own world, never your campaigns or what your players saw; another GM **adds** it and starts a library with it. A worldbook never holds book text, only names: sharing asks whether the books it draws on are required, optional, or swapped for open stand-ins, and adding one says which books it misses.

| Worldbooks in a library                                                                                                                     | Share as a worldbook                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| ![Library → Worldbooks: Oros in this library, and Ostmark, shared by another GM, ready to start a library with](docs/images/worldbooks.jpg) | ![Sharing Ostmark: its name, author, description and licence, and what it says about the books](docs/images/share-worldbook.jpg) |

### World dashboard

Your active campaign, what you were reading, your favourites, the realms and the state of the world, in Warm Parchment.

![The World Dashboard: the active campaign with its sessions, party and quests, recently viewed records, favourites and the realms](docs/images/dashboard.jpg)

### Records, with Quick-Peek

Every record opens on its lore, with an illuminated title; its connections, mentions and latest changes sit in the inspector on the right. Hover any record link for a card, peek it into the inspector, or open it beside the page.

| A record and its inspector                                                                             | A hover card                                                                            |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| ![Hollow Refuge's record page with its connections in the column on the right](docs/images/record.jpg) | ![A hover card for The Hollow Marches over a record's text](docs/images/quick-peek.jpg) |

### The Atlas

The maps fill the screen, drawn to scale, with the campaign's quests, adventure places and the party on them. Hover a pin for its card; click it for its panel.

| The world                                                                                                               | The Ethereal Realm                                      |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| ![The world map with Hollow Refuge's panel open, the party there, and the legend in the sidebar](docs/images/atlas.jpg) | ![The Ethereal Realm's chart](docs/images/ethereal.jpg) |

In **Manage maps**, the GM draws and adjusts region boundaries, routes and labels directly on the map.

![GM drawing and editing region boundaries in the Atlas](docs/images/region.jpeg)

Or have the app draw the world. **Atlas → Draw a world map** opens on Oros (in a library without Oros, on a world made for you), drawn as an old engraving, as a map to learn on: its mountains, woods, cities and ships are engravings cut from maps of the seventeenth and eighteenth centuries, put on the sheet by the app. Pick anything on the sheet to name it, tie it to one of your records, or take it away; drag it to move it. Paint land out of the sea, raise mountains, grow woods or pines, lay marsh, barrens, ice, ruined ground or farmland, open a chasm, make a shore a cliff, give ground to a region. Draw rivers, roads, tracks, sea ways and walls with a pen, point by point, and bend them afterwards; the roads you draw are routes on the Atlas map, with their miles and days. Add towns, chief cities with their regions, lettering, and landmarks in thirty-one kinds and three sizes, sorted by what they are; among them the country itself, a mountain, a wood or a single tree at a time. Every city, town and landmark can be drawn with the engraving you choose for it, from some four hundred, and at the size you choose. Or draw a city as one of eight **great places**, each a single picture as large as it is on the painted map of Oros: a walled city about an arena, a city of masks over the water, a harbour city, a town in ruins, a citadel on a floating rock, a gate of light, spires under a storm, a city in the boughs of a great tree. Draw the sheet up to four times as large to work on a part of it. Have one part made again and the rest left: other places for the towns of a region or of the whole map, or other names in a manner you choose. Clear the map to its land and water and build your own, or have the app make a new world from a few choices. Then make it a map in the Atlas, where each part that is a record has a pin that opens it.

![The world map page: the tools over the map of Oros with Kaelholm picked, and beside it the list of everything on the map, where Kaelholm's line holds the engravings it can be drawn as, the great places it can be instead, and its battle map; above, Make records of what has none and Keep in the Atlas](docs/images/world-map-by-hand.jpg)

| Oros, as the app draws it                                                                                                                                                                                                                                                                                            | A world made from a few choices                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![The world of Oros drawn by the app: Kaelmar in the west and Aetheris in the east with the Black Tides between, regions lettered, and each chief city drawn as itself: the walled city, the city of masks, the harbour, the citadel in the air, the tree with a city in its boughs](docs/images/world-map-oros.jpg) | ![A generated world map of land round an inner sea, with ships on it, mountains to the north, woods scattered and a compass in the corner](docs/images/world-map-inner.jpg) |

![The world map page with the sheet drawn three times as large, about Kaelholm: the harbour city, the river running down to it, ships on the Black Tides](docs/images/world-map-zoom.jpg)

**The way down.** A world map is where a world starts, and the rest can be made from it. **Make records of what has none** turns every region, city and named landmark on the map into a record, each with its terrain from the ground it is on, so that encounter tables and treasure for those regions have something to go on. Pick a city and **Its plan** opens a plan of it, laid out to suit where it stands: a harbour on a shore, walls for a chief city, woods or fields about it. Pick a region or a city and **Draw it closer** makes a sheet of that part alone, two to six times as close: the same shores, mountains and woods seen nearer, its cities, rivers, roads and borders where they were, to be worked on like any map and filed under the larger one in the Atlas, where the region's pin opens it.

![The map of Oros with the country about Kaelholm marked on it, and beside it that part as a sheet of its own, four times closer: the same shore, the rivers running to the sea, the pines and mountains to the north](docs/images/world-map-closer.jpg)

![A world map with landmarks put on it and named after places in Oros: a great tree, a tower, an arena, ruins, a cathedral, a floating isle, sea stacks, a sunken city and a rift in the sea, a lighthouse, a forge, a great gate, a castle, a burning mountain, standing stones, a dead wood, a great skeleton and a vault door](docs/images/world-map-landmarks.jpg)

**[Try the world map maker in your browser](https://n1x-shell.github.io/Worldkeeper/world-maps/)**: the same maker, with nothing to install. Nothing there is kept, and its parts are not records; those are in the app.

### Battle maps

Open a town, a building, a dungeon or a ship, choose **Draw a battle map**, and the app lays it out from what its record says, and draws it in ink with a grid: the rooms its text names, numbered in the same order; a settlement's streets, walls and water from its population and its land. Draw another until you like it, keep it, and take it away as a picture with so many pixels to a square, for a virtual tabletop or a mapping tool.

Then key it. Click a number on the battle map and say what is there: words to read aloud, and encounters, traps, puzzles, hazards, loot, secrets, clues and people, added, changed and removed as you like, or suggested from your books for the party and the place.

| A dungeon, from the rooms its record lists                                                                                                  | A walled town, from its facts                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| ![The battle map of The Sunken Vault: eleven numbered rooms, with letters on the GM's copy for what is keyed to each](docs/images/plan.jpg) | ![The battle map of Hollow Refuge as a walled town by a river, its named places numbered](docs/images/plan-town.jpg) |

![The key to the guard room: what is read aloud, an encounter with its creatures and their stat blocks, a trap with its DC and harm, and the loot in the chest](docs/images/plan-key.jpg)

And change it by hand. Draw, move and resize rooms; cut passages a square at a time; put doors in walls; set down stairs, pillars and altars, or ready-made rooms (a shrine, a row of cells, a crypt). In a dungeon, lock the rooms you like and redraw the rest around them. A settlement's buildings move, turn, come and go. Everything undoes, and everything works from the keyboard.

![The Sunken Vault's battle map being changed by hand: tools above it, two rooms locked in place, and the treasury chosen with handles on its sides](docs/images/plan-edit.jpg)

And join them up. A numbered place can be a record of its own with its own battle map: the inn in the town, a click away, and tunnels under the inn's cellar a click below that. **Add a level below** makes the next level down with its stairs. A town or a city is drawn in districts, and each district can have a closer battle map of its own, with the same streets.

| A city in districts                                                                                                                   | The inn's cellar, joined to the town above and the tunnels below                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![The battle map of Marrow Ford, a walled city in six named districts with broken lines between them](docs/images/plan-districts.jpg) | ![The key to an inn's cellar with a way on, stairs down to the Smugglers' Run, and under it the joined battle maps: in Marrow Ford, number 2 on its battle map; stairs down to the Smugglers' Run](docs/images/plan-joined.jpg) |

And put them on the ground they are really on. Any battle map can be overgrown, shattered by a rift, aloft on an island in the sky, adrift in the mist between worlds (with lettered doors that open on rooms not next door), unearthly, or in the void among the stars. A **ship** is a fifth kind of battle map: a hull and its decks, at sea, in the sky or in the void.

Or paint them. **Painted** draws the same battle map on stone, earth, timber and grass from photographs, with its furnishings in timber, stone and cloth, shadows under them, torches and the light they throw, rugs, and wear in the floors; a town gets lit roofs, shadows, stalls in its square and boats at its piers. It is a picture to play on; ink stays the one to print. **[Try the battle map maker in your browser](https://n1x-shell.github.io/Worldkeeper/plans/)**: the maker alone, with nothing to install.

| A dungeon, painted                                                                                                                                                         | A walled town, painted                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![A dungeon of eleven rooms on cobbled floors in dark rock, lit by torches, with beds under blankets, barrels, a shelf of books and pillars](docs/images/plan-painted.jpg) | ![A walled town by a river on grass, with earth roads, roofs lit on one side and shaded on the other, stalls in the square, fields under different crops and six named wards](docs/images/plan-painted-town.jpg) |

| A ship among the stars                                                                                               | A city aloft, in districts                                                                                                                                      | A dungeon adrift: doors of a letter open on one another                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ![The battle map of The Starwind: three decks of a ship, white on a black sheet of stars](docs/images/plan-ship.jpg) | ![The battle map of Zepharyos, the Floating City: a walled city on an island among clouds, with landing stages where its roads end](docs/images/plan-aloft.jpg) | ![The battle map of The Unmoored Archive: seven rooms in the mist with rock drawn round them and no passages between them, their doors lettered A to D](docs/images/plan-adrift.jpg) |

### Prepare, play and keep the party

| Session prep                                                                                      | Live session (Dark Codex)                                                                                 |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| ![Session prep: your prep notes and the board built from the world](docs/images/session-prep.jpg) | ![A live session: the encounter tracker beside the scene's read-aloud text](docs/images/live-session.jpg) |

![Party and Characters: the party summary, character cards and a full D&D 2024 sheet](docs/images/party.jpg)

### The player handbook

What the players see, on the table server or published to GitHub Pages: only what you have revealed, on desktop or a phone.

| The handbook                                                                                                                  | On a phone                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| ![The player handbook's home: the world, open quests and the realms, with the live initiative card](docs/images/handbook.jpg) | ![An entry in the handbook on a phone, in Dark Codex](docs/images/handbook-phone-entry.jpg) |

## Why Worldkeeper?

- **Protect established lore.** Preserve original IDs, references and source texts. Record revisions, review canon changes, and leave unknown facts empty rather than invented.
- **Let campaigns evolve independently.** Track events, changing NPC attitudes, faction influence and locations without silently rewriting world canon.
- **Keep secrets behind the screen.** Player views use a dedicated server-side data projection and explicit reveal controls, rather than hiding GM text in the browser.
- **Run the game in one place.** Manage party sheets, quests, scenes, encounters, initiative, session logs and recaps.
- **Own and move your data.** Use local SQLite storage, Markdown and JSON exports, uploaded map images, and backup archives.
- **Keep AI optional.** Core functionality runs without an external model or service; an optional assistant is a future proposal, not a current requirement.

## Features at a glance

| Area                             | What it provides                                                                                                                                                                                                                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Your own world**               | A first-run wizard; worlds, continents and planes; your own calendar, record types and templates; records that teach                                                                                                                                                                      |
| **Encyclopedia**                 | Searchable records, New ▸ anything (guided or advanced), a Markdown editor with record links and GM-only sections, source provenance, revisions and Canon Review                                                                                                                          |
| **Worldbooks**                   | Whole worlds as one file: add one (or start a library with it), update it and remove it without touching your own work; share your own world as a `.worldbook`; Oros comes with the app as one. Books required, optional or open stand-ins; see [Writing a worldbook](docs/WORLDBOOKS.md) |
| **Characters and factions**      | Structured profiles, campaign-specific attitudes and goals, regional influence                                                                                                                                                                                                            |
| **World exploration**            | Maps, hierarchical locations, timelines, relationship graphs, cosmology and realm tools                                                                                                                                                                                                   |
| **Campaign management**          | Multiple campaigns, each with its own reveals (what one group learned stays with it), party sheets, quests, adventures, scene flows and campaign state overlays                                                                                                                           |
| **Session tools**                | Preparation, live session dashboard, initiative, dice, event log, recaps and player reveals                                                                                                                                                                                               |
| **Character sheets and builder** | A full D&D 2024 sheet for players and the GM, with a change log, and a builder for any level from 1 to 20                                                                                                                                                                                 |
| **Your own books**               | Rules packs from the books you own: spells, species, classes, feats, backgrounds, creatures and magic items, imported once for all your libraries and kept private; **Books only** sets the open rules aside                                                                              |
| **Modules**                      | Thinning, the Return, Renown and the rest are modules: on with their worldbook, or switched on for your own world, per library or per campaign; treasure and encounters can come from your books                                                                                          |
| **Player publishing**            | Player-only server with a handbook address (and QR code) per campaign, static player handbook, optional GitHub Pages publishing                                                                                                                                                           |
| **Libraries**                    | Several worlds in one installation, each with its own records, campaigns, settings, backups and handbook: switch, duplicate, archive, or open one from a file                                                                                                                             |
| **Library operations**           | Previewed imports, protective merging, complete exports (JSON, Markdown, full-world ZIP, campaigns), backups and restoration                                                                                                                                                              |
| **Design**                       | Warm Parchment or Dark Codex; five workspaces; hover cards, an inspector and split view; tablet and phone layouts for the table                                                                                                                                                           |

See the [complete feature reference](docs/FEATURES.md).

## Using your own books

Worldkeeper ships with the whole **SRD 5.2.1** (free, under CC-BY-4.0): the classes, species, backgrounds, feats and spells for character sheets, and its 330 creatures, magic items, gear, traps and poisons for the GM, so a standard campaign works with no books at all. For everything else (the Player's Handbook, the Dungeon Master's Guide, the Monster Manual, supplements and adventures), it reads rules from **your own copy** and keeps them in your library, never in the app or anything you publish.

The quickest way is a copy of the **5etools** data:

1. Find the 5etools project's source repository yourself (it isn't linked here).
2. Download an archive of the repository as a zip (the whole repository, or just its `data` folder).
3. In Worldkeeper, open **Settings → Rules packs → Import your books from 5etools**, upload the zip, tick the books you own, and choose **Import**.

Spells, species, classes and subclasses, backgrounds and feats then reach the character sheets and the builder. To use your books alone, switch on **Settings → Rules packs → Books only**: it says first what your books don't cover, and keeps the open rules for just that. Creatures become stat blocks for the GM, and magic items show their rules in treasure and on sheets. Only use material from books you own. What you import stays in your library: it is never part of the published handbook, a player export, a campaign export or this repository. You can also write your own packs in Markdown. See [Rules packs](docs/RULES_PACKS.md).

A world of your own starts as a standard D&D 2024 campaign; with Oros, switch any of its systems off in **Settings → Modules**. Each world has its own calendar (**Campaign → Calendar → The world's calendar**). See [Features](docs/FEATURES.md#modules-a-standard-dd-campaign-or-the-worldkeeper-setting).

## How it works

```text
Original Markdown library and protected source files
                       |
                       v
             Import preview + review
                       |
                       v
        World encyclopedia + canon history
                       |
            +----------+----------+
            |                     |
            v                     v
     Campaign overlays       Canon Review
            |
            v
      Explicit GM reveals
            |
            v
   Player-safe data projection
            |
        +---+----------------+
        |                    |
   Local/LAN player view   Static player handbook
```

Source facts and campaign developments are intentionally distinct. A fortress captured in one campaign does not become universal canon unless a change is explicitly proposed and approved.

**Player publication is public disclosure.** The player projection is designed to exclude unrevealed material, but you should review the output before sharing it. GitHub Pages sites may be publicly accessible, and material committed to a public repository can remain accessible in its Git history after later removal. See [Player View & Publishing](docs/PLAYER_VIEW.md).

## Data and privacy

By default, Worldkeeper keeps its libraries in `./data`: each library's database, pictures and backups in `./data/libraries/<id>/`. The GM app's server binds to `127.0.0.1` by default; **do not expose it to an untrusted network**. A separate player-only server is available for LAN use. To use the GM app from a tablet or another computer, open it to your network from **Settings → The GM app on another device**: it then asks for a password you set, on a port of its own.

Backups are generated on a schedule while the server is running and before sensitive operations. Backups and exports should still be stored and tested independently. Read [Data, Backups & Exports](docs/DATA.md).

## The guides

For GMs, in the order a newcomer meets them. Each is also in the app (**Library → Help**, or **?** on any screen) and works offline.

| Guide                                                | Contents                                                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [Installing and updating](docs/INSTALL.md)           | The installers, opening an unsigned app on Windows and macOS, checking a download, updating                  |
| [Quick Start](docs/QUICKSTART.md)                    | Start your own world or Oros, prepare the first session, run it and share it with players                    |
| [Everything the app does](docs/FEATURES.md)          | The encyclopedia, the Atlas and its map makers, battle maps, campaigns, sessions and the table, part by part |
| [Players and the table](docs/PLAYER_VIEW.md)         | Reveals, opening the table, each campaign's handbook address, publishing a handbook, and its precautions     |
| [Your data](docs/DATA.md)                            | Where it is kept, bringing notes in, the upgrade promise, backups and exports                                |
| [Worldbooks](docs/WORLDBOOKS.md)                     | Sharing your world, or adding someone else's; writing one by hand                                            |
| [Rules and your books](docs/RULES_PACKS.md)          | The SRD, importing your own books from 5etools, open content, and writing packs by hand                      |
| [Keyboard shortcuts](docs/SHORTCUTS.md)              | Getting around without the mouse                                                                             |
| [When something goes wrong](docs/TROUBLESHOOTING.md) | Reporting a bug, where the log is, a library that won't open, getting your world back from a backup          |
| [What is supported](docs/SUPPORT.md)                 | The computers it runs on, which versions get fixes, the promise about your worlds, and where to ask          |
| [What it does not do](docs/LIMITS.md)                | The limits a GM should know of before a session, part by part                                                |
| [Credits and licences](docs/CREDITS.md)              | Who made the rules, pictures and fonts that come with the app, and their terms                               |
| [What's new](docs/WHATS_NEW.md)                      | What changed in each version                                                                                 |
| [Place names](docs/PLACE_NAMES.md)                   | The lists a map and a battle map take made-up names from: how they are chosen, and how to add to them        |

For developers:

| Guide                                       | Contents                                                    |
| ------------------------------------------- | ----------------------------------------------------------- |
| [Development](docs/DEVELOPMENT.md)          | Commands, configuration and testing                         |
| [Architecture](docs/ARCHITECTURE.md)        | System design, schema and security model                    |
| [Desktop](docs/DESKTOP.md)                  | Tauri packaging, prerequisites and platform-specific notes  |
| [Development Status](DEVELOPMENT_STATUS.md) | Each version's features, what is verified, and known issues |
| [The release plan](docs/RELEASE_PLAN.md)    | The road from the beta to 2.0.0                             |

## Where to ask

- **How do I…?** Press **?** in the app, or search the guides from **Library → Help**.
- **Something went wrong:** [When something goes wrong](docs/TROUBLESHOOTING.md) has the common faults. To report one, use **Settings → Help and bug reports → Copy details for a bug report**, then open a [new issue](https://github.com/n1x-shell/Worldkeeper/issues/new/choose) and choose **Something went wrong**.
- **An idea:** open a new issue and choose **An idea**.
- **A security fault:** report it privately, as the [Security Policy](SECURITY.md) says, not in a public issue.

Only the newest version gets fixes; [What is supported](docs/SUPPORT.md) says which systems and versions are looked after, and for how long.

## Development, contributions and security

Stack: **React, TypeScript, Vite, Tailwind CSS, React Flow, Leaflet; Node.js, Express, SQLite (better-sqlite3 / FTS5), zod; Tauri**.

Run `npm test`, `npm run typecheck` and `npm run build` before proposing changes. Testing details are in [Development](docs/DEVELOPMENT.md).

Contributions are welcome subject to review; see [Contributing](CONTRIBUTING.md). To report a security problem, see [Security Policy](SECURITY.md) and avoid publicly disclosing exploitable vulnerabilities before remediation.

## What comes next

No new features until 2.0.0: what is left is proof by use, and the fixes it asks for ([the release plan](docs/RELEASE_PLAN.md)). Play over the internet, sync and co-GMs, a rich-text editor and other game systems are not planned for it. The story of each version so far is in [What's new](docs/WHATS_NEW.md) and [Development Status](DEVELOPMENT_STATUS.md).

An optional, provider-independent AI assistant is planned for a later phase. Any generated lore should enter as a `PROPOSED` draft subject to GM review, not silently become canon.

## License and disclaimer

Licensed under the **BSD 2-Clause License**. See [LICENSE](LICENSE) for the full text.

Worldkeeper is an independent tabletop campaign tool, compatible with fifth edition. It is **not affiliated with or endorsed by Wizards of the Coast**. Apart from the System Reference Document 5.2.1 (its character rules, spells, creatures, magic items, equipment and hazards), it does not bundle official D&D rulebook text. A creature's environments in the encounter generator are facts recorded alongside the SRD's stat blocks, not text. The 5etools importer reads a copy that you supply and stores what it converts only in your own library; users provide their own appropriately licensed or owned material. Worldkeeper is not affiliated with 5etools.

The painted style of battle maps uses six textures from Poly Haven (polyhaven.com), which are in the public domain (CC0 1.0): cobblestone_floor_08, gravel_floor, rock_04, dark_wooden_planks, rocky_terrain_02 and dirt_floor, cut down and recoloured.

World maps are drawn with 463 pictures. 453 are engravings cut from nine of K. M. Alexander's sets of historical cartography brushes (Vischer, Walser, Widman, Janssonius, Donia, Hogenburg, Braun, de Fer Battlefield and Müller, at kmalexander.com), which he made from maps and views of the sixteenth to eighteenth centuries and has put in the public domain (CC0). The two great trees are etchings by Jacob George Strutt from his _Sylva Britannica_ (1826), in the public domain by age, taken from Old Book Illustrations. The eight great places are the project's own: each is lifted from the painted map of Oros that comes with the app. The pictures, and what each was cut from, are listed in [client/src/assets/world/SOURCES.md](client/src/assets/world/SOURCES.md).

The Oros worldbook's rules (the world's creatures, hazards and items, in `packs/worldkeeper/rules/`, `packs/worldkeeper/statblocks/statblocks.json` and `packs/worldkeeper/treasure/catalogue.json`) is licensed under CC BY 4.0: "The Oros worldbook's rules, by the Worldkeeper contributors, CC BY 4.0."

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

> “The Worldkeeper” is a working title. You can rename your installation under **Settings**.
