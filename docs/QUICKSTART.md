# Quick Start

This walkthrough takes you from a fresh library to your first tracked session, either in a world of your own or in Oros. Worldkeeper keeps everything on your computer and does not need an account or an AI service. To install it on another computer, see [Installing and updating](INSTALL.md).

## 1. Start your world

A fresh library opens on **Start your world**. There are two ways to begin, on one path; every step can be skipped and everything it makes can be changed later.

### A world of your own

1. Choose **Build my own world**.
2. **Your world:** its name, a line about it and the name the app goes by. Set the calendar now (twelve months of thirty days, or months like ours; the year it starts and the year's name, as in "1247 AR"), or decide later.
3. **Its shape:** one continent, several, a world and another plane (a fey realm, an underworld), or nothing yet. Rename the rows or add more; **Manage worlds & realms** changes them any time.
4. **Rules:** the free D&D 2024 rules (the SRD 5.2.1) are built in; add the books you own later in **Settings → Rules packs** (see below). Switch on **Renown** if you want the party's standing with each faction; the other modules come with the Oros worldbook.
5. **A first campaign:** its name, where it starts (a town made for you, from the Settlement template) and the party's names.
6. **A map:** an image of your world, if you have one.
7. **Finish:** check the summary and choose **Create my world**. Leave **Add records that teach** ticked for a few linked example records (Start Here, an inn, an NPC with a secret, a faction and a landmark).

The dashboard's **Getting started** card lists things to try. Open **Start Here** first. In your own world, new records are Canon at once (**Settings → Canon**).

### Oros

1. Choose **Play in Oros**.
2. Choose **Add the Oros worldbook**. The whole world comes with the app, so there's no file to find; you'll see what came in.
3. **Rules:** the setting's rules (its creatures, hazards and items) and its modules (Thinning, the Return, vaults, shards and the rest) are on; untick any you won't use.
4. **A first campaign:** pick its starting place (the places the worldbook writes for a first campaign, such as Hollow Refuge, are offered first) and add the party.
5. **Finish:** choose **Start playing**. Oros's maps are already in the Atlas. New records wait for you in **Canon Review**, which protects the setting's text.

If you leave the wizard after adding the worldbook, the dashboard says so and **Continue** takes you back to the step after it. The answers you give are kept until you finish, even if you look at another page first.

The dashboard's **Getting started** card then points at where to begin playing: the GM's introduction to Oros, its map, an opening adventure and your first session.

### Bringing in a world you already have

A backup of your own? Choose **Restore a backup** on the first page. Notes or an archive? Choose **Skip: I'll set things up myself** and open **Library (the gear, top right) → Add and Share**:

1. Under **Records from files**, choose a ZIP archive of your Markdown lore (a Worldkeeper Markdown export, or an archive in the same format). Notes written in Obsidian or any folder of Markdown go under **Your notes** instead (see [Bringing your own notes](DATA.md#bringing-your-own-notes-an-obsidian-vault-or-plain-markdown)).
2. Select **Preview**.
3. Inspect the new/updated/unchanged counts, duplicate IDs, skipped templates and copies, broken references, protected originals and conflicts with your edits.
4. Select **Confirm and add** only after reviewing the report. Worldkeeper creates a backup and commits changes in a database transaction. A Worldkeeper Markdown export brings back its realms, your templates, canon flags and what players had been shown.

A campaign someone shared, or a whole world (a full-world ZIP or a JSON export), goes in **A campaign or a whole world someone shared** on the same page: a campaign is added as a new campaign, with a list of anything it refers to that the library doesn't have; a whole world loads only into an empty library (to keep the one you have, use **Library → Manage libraries → Open a library from a file**).

Re-imports preserve unchanged records and do not delete records merely because they are absent from a newer archive. When source material and local edits diverge, review the preserved alternatives and revision history. See [Data & Backups](DATA.md) for important limitations and recovery guidance, and for doing the same [from the command line](DATA.md#command-line).

### Your rules and your kind of campaign

- **Your books.** The SRD 5.2.1 is built in. To use the books you own, find the 5etools project's source repository yourself, download an archive of it as a zip, and import it in **Settings → Rules packs → Import your books from 5etools**. Tick the books you own. See [Rules packs](RULES_PACKS.md).
- **Standard D&D or the setting.** A world of your own starts as standard D&D 2024. With the setting installed, switch any of its modules off in **Settings → Modules** (for the library, or just for one campaign).
- **Your own world, packaged.** A world can be a worldbook of its own: see [Writing a worldbook](WORLDBOOKS.md).

## 2. Explore the encyclopedia

Open the **World Dashboard** (the app mark, top left), then browse records in **Codex** or use `Ctrl+K` to search. Hover a record link for its card, and press `]` for the inspector. Records retain their canonical stable IDs, source references and provenance, even when the interface hides editorial details. Enable **Settings → Technical details** to inspect those fields.

Create links in descriptions or notes with `@[Record Name]`; type `@` in the editor to select a record. Check the **Relationships** graph and the Atlas for existing links. Where the source says nothing, the app leaves the fact empty rather than guessing it.

## 3. Grow the world and the campaign

Make anything with **New** in the top bar, **Guided** (step by step through the type's template) or **Advanced** (the template as Markdown). A place's page offers what belongs inside it: **Add a settlement here**, **Add an NPC who lives here**. Sections you skip stay as headings with their guidance, shown as **To write**.

The wizard made your first campaign. For another:

1. Open **Campaign → All Campaigns** and choose **New campaign**, with a premise, dates and status.
2. Choose **Make active** beside it (or pick it from the campaign menu in the top bar).
3. Add the party and its character sheets.
4. Add quests and adventures, optionally starting from source hooks.
5. Set any campaign-specific NPC attitude, faction influence or location changes as **campaign state**, not edits to source canon.

An event in one campaign does not automatically alter the shared world encyclopedia.

## 4. Prepare and run a session

The campaign's **Overview** opens on its next session, with **Open prep** and **Start live session**. Make a session with **New ▸ Session** (or **Campaign → Sessions**) and open its **Preparation** tab: **Your prep** sits on top (goals and stakes, last time, read-aloud, open questions), and below it **From the world, with your notes**: where the party is, adventures in play, encounters, quests in play, likely NPCs, clues to find, what is moving soon, and tables and treasure for that region. **Fill empty boxes from the world** copies the useful parts into your notes. Click **Start live session** to run it: the encounter tracker and the log on the left; on the right the **Scene**, the **Map**, any **Record**, or the **Table** tab (reveals, dice, the table display, handouts); and pinned stat blocks in the inspector (`]`).

When players discover something, use the explicit **Reveal to players** flow. You can reveal a record's existence, an allowed section, or a GM-authored player-safe fact. Inspect each reveal before confirming it.

## 5. End the session

**End session** takes you to the session's page, where **After the session** lists what follows: who was there, the in-world date, the recap, changes to review, experience or levels, treasure and the next session. On the **Recap** tab, **Generate draft from recorded log** writes a first draft; edit it before you publish it. On **Review changes**, accept proposed world changes into the campaign's state, and use **Canon Review** only for developments that should become permanent world canon.

## 6. Share with players

**Player View** (the eye in the top bar) shows you what players see, on this computer. For players' phones on your own network, **Open the table** on a campaign's overview (or from **Table closed** in the top bar), or publish a static handbook after checking exactly what it contains.

**Each campaign has its own handbook address** on the player-only server: the campaign's overview shows it with a QR code (**The players' handbook**). With two or more campaigns, each reveal goes to the active campaign unless you choose **Everyone**, so one group never sees what another learned.

**Do not share the GM app's server with players.** It is for this computer only (localhost). See [Player View & Publishing](PLAYER_VIEW.md) for the network and public-publication precautions.

## 7. More than one world

Each world can be a **library** of its own, with its own records, campaigns, settings and backups. Use the Library menu (the gear) for **New library…** (it opens with Start your world) or to switch, and **Library → Manage libraries** to rename, duplicate, archive, or open a library from a full-world ZIP. Your books' rules are shared: import them once.

## 8. Share your world, or add someone else's

**Library → Worldbooks → Share as a worldbook…** makes a `.worldbook` file of the open library's world: its realms, record types, templates, calendar, records, links, timeline and maps, never your campaigns or what your players saw. If the world uses something only one of your books has (a species, a class, an item), choose whether that book is **required**, **optional**, or swapped for an open stand-in (**safe mode**).

To use one another GM shared, choose **Add a worldbook…**, then **Start a library with it** (a new library named after the world) or **Add to this library**. The app says which books it draws on that you don't have; with all of them, the new library uses your books alone.

## 9. Protect your progress

Use **Backups → Back up this library**, then **Save a copy** to keep the backup archive somewhere else. Confirm that a restore works before your world grows large. Automatic backups are not a substitute for tested off-device copies.

## Next reads

- [Complete feature reference](FEATURES.md)
- [Rules packs and your own books](RULES_PACKS.md)
- [Writing a worldbook](WORLDBOOKS.md)
- [Player access and publication](PLAYER_VIEW.md)
- [Data, backup, restore and exports](DATA.md)
- [Commands, configuration and testing](DEVELOPMENT.md)
