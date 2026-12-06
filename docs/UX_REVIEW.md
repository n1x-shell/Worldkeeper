# A review of the app's screens and workflows

Status: **findings for the owner to choose from** (6 December 2026, at version 1.1.13). Nothing in the app has been changed by this. The decisions it needs are in section 6.

The owner asked for a complete review of the app: its workflows, its layouts and what to improve. This is what was found, what it adds up to and an order to act in. Every finding, with where it is, what is wrong, what to do and the code behind it, is in [ux-review/](ux-review/README.md), one page per part of the app.

## 1. How it was done, and how far to trust it

- **Twelve reviewers, twelve parts.** Each drove its own running copy of 1.1.13 in a browser (Oros added, a campaign, four characters, two sessions and a prepared encounter; the first-hour reviewer began from an empty library), took pictures at several window sizes, and read the code behind what it saw. Eleven went screen by screen through a part of the app. The twelfth did ten jobs from the front page as a GM who had never seen it, by clicking only.
- **206 findings.** After the check below, 29 matter a great deal (a main job is blocked or badly slowed, or something is lost or shown wrongly), 114 matter, and 63 are small.
- **A second reviewer tried to refute each one**, in its own copy of the app. None was refuted. 151 were confirmed as written. 55 were confirmed in part and corrected: a detail was wrong, there was a way round the reviewer had missed, or the proposal was too large; the corrected version is the one printed. 48 were judged to matter less than the reviewer had said, and one to matter more. 17 of the small ones were checked mostly by reading the code; the rest were reproduced in a running copy. That nothing was refuted is partly the method (each reviewer had to measure and take pictures) and should not be read as proof that every finding is right.
- **Not looked at by anyone:** the dark theme beyond samples; restoring a backup; bringing in books (5etools, Open5e); publishing a handbook for real; the hand editor of a plan (walls, doors, furnishings); the pen tools of the world map maker; ending a session and its recap; players rolling from their own sheets; a library with thousands of records; the GM app on a phone. A last reviewer was to work out what the twelve had missed and send three more to look; that step was not run (it was cut to stay inside the usage limit), so there are gaps nobody has named.
- **Not looked at by any machine, as before:** WebKit (the desktop app on a Mac, Safari), a finger on a real phone, a screen reader, paper. These are in [RELEASE_PLAN.md](RELEASE_PLAN.md), rows f to i.

The same fault was often found by two or three reviewers coming from different sides (the way in to the map maker by four of them). Those are listed once in section 2 and kept under each reviewer's part in the full list.

## 2. What it adds up to

Fourteen patterns, the weightiest first. The codes are the findings in [ux-review/](ux-review/README.md).

### 2.1 Each maker has one door, and it is not where a GM looks

The owner could not find where to draw a world map or a battle map. Four reviewers hit the same wall, and it is one fault with many faces:

- **The world map maker** is reached only from a button at the top right of Manage maps. The Atlas tab, its sidebar, its two empty pages ("Open the Atlas", said to a GM who is in the Atlas), the "New map" dialog, the New menu and search do not lead to it. (atlas-2, nav-3, firstrun-5, jobs-4)
- **The plan maker** is called a plan everywhere and a battle map nowhere, so a GM's own word finds nothing. For a place with a record it is a panel in the side column of the record. For a place with none it is the third tab of "People, Shops and Places" in the Characters workspace, on a page headed "Generators". (plans-1, jobs-2, plans-6, codex-2, nav-4)
- **The "+ New" menu** makes only encyclopedia records: no session, encounter, character, quest, handout, map or plan. "New, World" makes a text record, which a GM who wants a world map takes for the map maker. (nav-2, firstrun-12, layout-3)
- **Search** finds records and help text, never a page or a tool: "dice", "backup", "settings", "world map", "handout" and the name of a prepared encounter all miss. Help's own search does not know "battle map". (nav-1, jobs-7, firstrun-7)
- **A record does not lead to the map**, and the links that say "Atlas" open Manage maps on another realm's map. (jobs-5, codex-13, campaign-10)
- **The bestiary, the item list and the generators** are in the Characters workspace under "Your Books". (nav-4, characters-14)

What to do:

1. Atlas sidebar, under the list of maps: "Draw a world map", "Add a map picture", "Battle maps (plans of places)". The same three as the buttons of both empty pages.
2. On a place's record, beside Edit: "Draw a plan" (or "Open the plan"), and "Show on the map" (or "Put it on the map"). On a person: "Show on the map", going to where they live.
3. In the New menu, a first group "For the table" (Session, Encounter, Character, Quest, Handout, Note) and a group "Maps" (Draw a world map, Map from a picture, Plan of a place).
4. In search, a first group "Go to", matching every label in the sidebars and the Library menu, with a few everyday words each ("battle map" for the plan maker, "version" and "update" for Settings, "phone" and "QR" for the table).
5. Offer plans as "battle maps" wherever they are offered; keep "plan" as the word on the page.
6. Move "Your Books" to Live as "Creatures and Items", and the generators to Live ("Make it up": Names, People and Shops, Random Tables) with the plan maker under the Atlas.

### 2.2 What you made is kept by a button you cannot see, and lost without a word

- In the world map maker, "Make it a map in the Atlas" is the last thing in the second card of the left column: 1,216 px down in a 1280 by 800 window. (atlas-1, jobs-8)
- Changes to a map already kept are thrown away on leaving the page, with no question. (atlas-4)
- Everything the maker says back ("That is the sea. Put it on land...") is printed at the foot of an off-screen card, so a refused click looks like nothing happened. (atlas-3)
- On a plan, "Keep this plan" is at the bottom of a card called "Take it away", about 1,800 px down; leaving without it loses the plan and its key. Below 1536 px wide the plan's choices are under the drawing, so "Draw another" redraws a picture that is off the screen. (plans-4, plans-3)
- After a map is kept there is no clear way to start a different one, and a kept map whose places are not records arrives in the Atlas with no pins and no word why. (atlas-9, atlas-12, plans-11)

What to do: put the keep button and its state ("Not kept yet", "Kept", "Changed since it was kept") in the page's header, on both makers. Ask on leaving with changes: Keep, Leave without keeping, Stay. Say what the maker has to say beside the sheet, where the pointer is. Keep the choices beside the drawing down to 1024 px.

### 2.3 Letting the players in is hidden, and silent when it is shut

"Open the table" is the switch behind everything a player sees. It is a small button in a card low in the right-hand column of Campaign, Overview, with the QR code cut by the fold. Live has no such control. The top bar shows a mark only once the table is open. (live-1, nav-8, players-5)

With the table closed, "Give to the players" on a handout turns into "Take it back" and says nothing: the GM believes the picture is out. (jobs-1)

A player's own link is under the sheet's "GM only" tab, and "Copy link" copies "/player/me/CODE", which is not an address. (players-4, characters-8)

What to do: a table control always in the top bar ("Table closed" in grey; open, it shows the address, the QR code, Copy and Close). The same control on the Live page, before and during a session. A notice wherever something is given or shown while the table is closed. The whole address when a link is copied, and a "Player's link" button with a QR code on each character's card.

### 2.4 In a fight the controls scroll away, and the live page keeps its tools under the fold

- Each combatant takes two tall rows, so a 1440 by 900 window shows three or four. The turn bar is not pinned, the creature whose turn it is is not brought into view, and "Next turn" has no key. (live-3, jobs-17)
- The box for damage has no label, shows "0" and sits under the initiative number. (live-8)
- "End combat" and the bin on a row act at once with no undo. (live-9)
- Typing "Goblin" with a count of 3 adds three goblins with no hit points; the numbers come only from a third box. (jobs-9)
- A condition cannot be looked up anywhere: "Combat Conditions" is fifteen names with no text. (live-5)
- Reveal, Handouts, Table display, Dice and Treasure start below a pane that is given the full height of the window even when it is empty. (live-4, jobs-3)
- At 1440 wide, pinning a stat block or clicking a pin on the live map opens the inspector and drops the live page to one column. (live-7)
- Giving a handout to phones and putting it on the second screen are two tools; a reveal cannot be taken back on the live page; a map on the second screen comes up nearly black with no word why. (live-10, live-15, live-11)

What to do: a sticky turn bar with "Next turn" on a key; one line per combatant, opening to two for the one whose turn it is; a labelled damage box under the hit points; undo on End combat and Remove; one "Add a creature or person" box that searches books and records together; the conditions' text from the SRD. On the live page, make the tools a fourth tab of the pane (Scene, Map, Record, Table).

### 2.5 What was prepared does not reach the session

- An encounter prepared ahead cannot be chosen on the live page, and cannot be tied to a session from the session's own prep page. (live-2, jobs-10, campaign-2)
- The same encounters are listed in two workspaces under two names with two "new" buttons, and "Initiative" quietly makes a third kind that cannot be deleted. (nav-10, layout-5, live-17)
- Oros's 15 ready adventures belong to no campaign, so Adventures says "No adventures yet". (campaign-1, firstrun-2)
- Nothing made for a session leads back to it: each side trip from the prep page costs two or more clicks to return. (campaign-3)
- NPCs pinned for the evening are gone when the GM leaves the page. (live-13, characters-13)

What to do: in Live's encounter list, a group "Prepared, not yet run"; on the session's prep page, "Use in this session" on each prepared encounter and a form to prepare one there. One list of encounters, one name. On Adventures, a section of the worldbook's ready ones with "Run in this campaign". A sidebar item "Next session", and an up link on every session, adventure and tracker page. Pins kept per campaign.

### 2.6 The app opens on a settings form

The app opens on Campaign, Overview, whose first screen is Title, Status, Starting date, Premise: things set once. The next session, its date and how far its prep has got appear nowhere on it; the card that says them is on the Codex dashboard. (campaign-4, nav-9, jobs-11, firstrun-14)

A session cannot be given a planned date (the one date field is "Played on", free text). "Prepare next session" makes a new session at once, and a session, an adventure or a campaign can never be deleted. The sidebar group called "Prep" does not hold session prep. "Story Arcs" is the Adventures page again. (campaign-5, campaign-6, campaign-8, campaign-9)

What to do: a "Next session" band at the top of the overview ("Session 2, What the Hum Wants, Friday 11 Dec, prep 2 of 11 written", with "Open prep" and "Start live session"), and the form below it under "Campaign details". "Planned for" as a date until a session is played. Delete, with a question. Regroup the Campaign sidebar around what the pages do.

### 2.7 On a record, what is needed at the table comes last

- From 1440 to about 1495 px wide the inspector opens by itself and the record falls to one column: the plan, the stat block and the picture drop below all the text (the Plan panel at 1,620 px on Ashvale). This is very likely why the owner could not see the Plan panel on Ashvale. (codex-1, layout-2)
- The side column's order is fixed: an empty "Add a picture" frame and an empty "At a glance" box come before the stat block and the plan. (codex-3, firstrun-16)
- Secrets and rumours sit in the 300 px side column, which on Ashvale runs to 5,600 px beside 1,340 px of text. (codex-4)
- Edit opens on the filing fields; the description is a screen down. (codex-10)
- The "DM only" badge cannot be pressed, and revealing is under a tab called "Player view", the name of a top-bar button that does something else. (codex-11, jobs-12)

What to do: open the inspector by itself only where the record keeps its columns; stat block or plan first in the side column; no empty boxes; secrets and rumours under the text as folded sections; Description first in the editor; the badge a button that opens "Reveal to players".

### 2.8 A campaign's handbook is broken in four places

These are faults, and each is small to mend (section 3): on a campaign's own address the handbook takes every page for "World", so the side menus for Records, Campaign and My Character never appear on a tablet or laptop; "My Character" takes the campaign's code for a character's and is a dead end; the bare table address shows the GM app's frame stuck on "Loading"; in a fight the turn-order card covers half a phone and reopens whenever anything changes. (players-1, players-2, characters-1, players-3, players-6)

Beyond the faults: nothing on the handbook's first screen leads to the player's own character; on a phone the map opens on the middle of the sea; with nothing revealed the map still shows every region and 35 named routes; in the builder on a phone "Next" is under 48 species cards. (players-7, players-8, players-9, players-11, characters-11)

### 2.9 Making a character

On Party and Characters only the top of the sheet shows under the summary, the Progress panel and the roster, so "Add character" seems to do nothing. The guided builder is a small sidebar link that opens the players' handbook in a new tab with no way back, while the page's main button makes a blank sheet without asking. The party names given to the first-run wizard become blank sheets the builder cannot fill. On a blank sheet, choosing a class fills in nothing. "Level up" in the Progress panel raises a level on one click, and "Take back" does not lower it. (characters-2, layout-6, characters-3, firstrun-8, characters-6, characters-7, characters-4, characters-10)

What to do: roster, then the sheet, with Progress below or folded; "Add character" as two choices, "Build step by step" first; the builder opened in the same window from the GM app, able to fill an existing character; one "Fill in" bar when a class is chosen; an undo on a level given.

### 2.10 The first hour

Besides the dead link in "Getting started" (section 3): leaving the wizard after "Add the Oros worldbook" ends setup for good; "Draw a world map" in a world of your own opens on the finished map of Oros; "Play in Oros" ends in a made-up empty town called Millbrook; empty pages tell the GM to press buttons that are not there; Help opens on "git clone" and "npm ci". (firstrun-3, firstrun-4, firstrun-10, firstrun-9, firstrun-11, firstrun-6, library-5, layout-15, firstrun-17, nav-14, firstrun-15)

### 2.11 Long pages with the job at the bottom

Manage maps says "place locations on them" and keeps the list of places to pin 1,600 px down, under the map's settings; a click on a pin opens its card two screens away. Settings is one column 3,000 px long, with "import your books" two screens down and every link into it landing at the top. Rumours draws all 1,155 rumours at once. Random Tables opens as an editor with the Roll button under the text. On the full-screen map the GM's tools are under the legend and the colour settings. (atlas-5, layout-1, atlas-13, atlas-15, layout-8, library-3, layout-13, jobs-13, campaign-13, layout-14, plans-14, live-14, codex-16)

### 2.12 Upkeep pages speak to a programmer

Notes brought in as "Proposed, for you to review" cannot be approved anywhere. A file from outside can go in through seven doors, and the wrong one answers in file-format words. Publish for Players has one gold button, and it reveals 643 records; the real Publish button is last and grey with no reason given. A worldbook's "Update" is always gold and reports "457 records" on one that is up to date. A fresh library shows "Changed canon (28)". "Back up now" says nothing. (library-1, library-2, library-6, jobs-15, library-7, library-8, library-9, library-11, library-12, library-14, library-15, jobs-14, library-17, library-16, library-18, nav-11, library-4)

### 2.13 Narrow windows

At 1280 px the top bar's Search box, its "Ctrl K" badge and "+ New" print over each other, worse once the table is open. Below 1280 the sidebar is a column of unnamed icons on every launch, and opening it is forgotten. The map maker and the plan page fall to one long column. On a tablet the sheet's Damage, Heal and Temp buttons are squeezed on top of one another. (nav-6, live-18, nav-12, firstrun-13, atlas-8, plans-3, players-10, layout-16)

### 2.14 One name for one thing

The app says GM far more often than DM (by one count about 250 times to 20), but the DM ones are among the most seen ("DM only" on every row of every list; "GM ONLY / DM NOTES" in one box). The word UNDEFINED is printed for every empty fact on an NPC's profile and quick-reference card. Several sidebar labels open pages with another title. Making a new thing works seven ways with five verbs across like pages. (codex-17, layout-7, campaign-12, players-16, nav-17, layout-12, codex-12, characters-13, layout-4, layout-17, plans-12)

## 3. Plain faults

Things that are simply wrong, whatever is decided about the rest. Each is about an hour's work unless marked.

| Fault                                                                                                                              | Finding                 |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| "Plan your first session" in Getting started goes to an address the app does not have; any unknown address lands on the front page | firstrun-1, nav-5       |
| A campaign's handbook takes every page for "World": no side menus for Records, Campaign or My Character, and no map controls       | players-1               |
| "My Character" in a campaign's handbook takes the campaign's code for a character's; "Try another code" comes back to the same     | players-2, characters-1 |
| The bare table address shows the GM app's frame stuck on "Loading"                                                                 | players-3               |
| In a fight the turn-order card covers half a phone and reopens whenever anything at the table changes                              | players-6               |
| The second screen's title card shows today's real date, not the campaign's (a column name SQLite reads as "today")                 | live-12                 |
| "Roll missing" after adding a creature hands the turn to another combatant                                                         | live-6                  |
| Drawing a region or a route in Manage maps: a click inside an existing region opens that region's record and the drawing is lost   | atlas-6                 |
| A map just kept or added is missing from the Atlas sidebar until the GM leaves the Atlas and comes back                            | atlas-14                |
| An inn kept from Generators at once warns that key and text differ, and the button offered deletes three guest rooms               | plans-5                 |
| Printing a plan gives a blank sheet (about a day)                                                                                  | plans-7                 |
| A roll on a random table shows raw marks: "\*\*Travellers.\*\* Hobb Larchmont \[NPC-439\]"                                         | plans-13, live-14       |
| Search opened with the mouse: Enter opens the record, then an empty search opens over it                                           | jobs-6                  |
| Ctrl+K while writing opens search over the editor as well as starting a link                                                       | nav-16                  |
| The top bar's Search and "+ New" overlap at 1280 px and below                                                                      | nav-6, live-18          |
| Search shows an adventure's text as raw data, braces and quotes included                                                           | campaign-14             |
| "Open the Atlas" on a session and "Atlas" on a realm open Manage maps on the wrong map                                             | campaign-10, codex-13   |
| Changing the campaign in the top bar leaves the old campaign's page on screen                                                      | nav-7                   |
| A note saved with Ctrl+Enter keeps the last linked record, so the next note is filed against it                                    | live-16                 |
| A new Bastion shows "undefined with undefined: they want Trusted (10)." in red                                                     | layout-10               |
| Backups made before a worldbook update are labelled as made by an update of the app, "without the pictures"                        | library-10              |
| Templates marks Oros's record types as "Yours"                                                                                     | library-13              |
| The builder's ability-score step says "6 of 6 placed" with every score at 8                                                        | characters-5            |
| Weapon rows on the sheet's Combat tab: the remove cross drops onto a line of its own                                               | characters-9            |
| "Suggest" a name does nothing for a species that comes only from the rules                                                         | characters-12           |
| An item's Treasure panel shows a record's filing number in the middle of a sentence                                                | codex-18                |
| "Remove the outline-solid of Kaelmar?"                                                                                             | atlas-18                |
| A place opened on the players' map says "You know of this, but little more." above several paragraphs about it                     | players-14              |

## 4. A proposed order of work

One release per step, as before. The order puts first what is simply wrong, then what the owner met, then what a table meets in its first session. Sizes are rough: small is a day or two, medium most of a week, large more.

| Step | Release | What                                                                                            | Findings                                                                                                                                                                                                                                         | Size   |
| ---- | ------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 1    | 1.1.14  | **The plain faults** of section 3                                                               | as listed there                                                                                                                                                                                                                                  | medium |
| 2    | 1.1.15  | **Ways in** (2.1): Atlas sidebar and empty pages, record header, New menu, search "Go to"       | atlas-2, nav-3, firstrun-5, jobs-4, plans-1, jobs-2, plans-6, codex-2, nav-2, firstrun-12, layout-3, nav-1, jobs-7, firstrun-7, jobs-5, nav-4, characters-14, nav-13                                                                             | medium |
| 3    | 1.1.16  | **Keeping** (2.2): keep buttons and their state in the header, ask on leaving, messages in view | atlas-1, jobs-8, atlas-3, atlas-4, atlas-9, atlas-12, plans-3, plans-4, plans-11                                                                                                                                                                 | medium |
| 4    | 1.1.17  | **The table** (2.3): a table control in the top bar and in Live, notices, players' links        | live-1, nav-8, players-5, jobs-1, players-4, characters-8                                                                                                                                                                                        | small  |
| 5    | 1.1.18  | **The fight** (2.4, 2.5): turn bar, rows, damage, undo, one add box, conditions, one list       | live-3, jobs-17, live-8, live-9, jobs-9, live-5, live-2, jobs-10, campaign-2, nav-10, layout-5, live-17                                                                                                                                          | large  |
| 6    | 1.1.19  | **The live page** (2.4): tools in the pane, handouts to the screen, taking a reveal back        | live-4, jobs-3, live-7, live-10, live-15, live-11, live-13                                                                                                                                                                                       | medium |
| 7    | 1.1.20  | **The campaign's front page and session prep** (2.5, 2.6)                                       | campaign-4, nav-9, jobs-11, firstrun-14, campaign-3, campaign-1, firstrun-2, campaign-5, campaign-6, campaign-7, campaign-8, campaign-9, campaign-11, campaign-15, campaign-16, jobs-18                                                          | large  |
| 8    | 1.1.21  | **The record page** (2.7), lists and the new-record form                                        | codex-1, layout-2, codex-3, firstrun-16, codex-4, codex-10, codex-11, jobs-12, codex-5, layout-9, codex-6, codex-7, codex-8, codex-9, jobs-16, codex-14, codex-15, codex-16                                                                      | medium |
| 9    | 1.1.22  | **The handbook on a phone** (2.8)                                                               | players-7, players-8, players-9, players-10, players-11, characters-11, players-12, players-13, players-15                                                                                                                                       | medium |
| 10   | 1.1.23  | **Characters** (2.9)                                                                            | characters-2, layout-6, characters-3, firstrun-8, characters-4, characters-6, characters-7, characters-10, characters-15, characters-16, characters-17, characters-18                                                                            | medium |
| 11   | 1.1.24  | **The first hour** (2.10) and Help                                                              | firstrun-3, firstrun-4, firstrun-9, firstrun-10, firstrun-11, firstrun-15, firstrun-17, nav-14, firstrun-6, library-5, layout-15                                                                                                                 | medium |
| 12   | 1.1.25  | **The Atlas's pages** (2.11): Manage maps, the full-screen map's sidebar, the maker's layout    | atlas-5, layout-1, atlas-7, atlas-8, atlas-10, nav-15, layout-11, atlas-11, atlas-13, atlas-15, layout-8, atlas-16, atlas-17                                                                                                                     | medium |
| 13   | 1.1.26  | **From the inn to the table**: one button to show a plan to the players; the plan page's words  | plans-2, plans-8, plans-9, plans-10, plans-12, plans-14, plans-15                                                                                                                                                                                | medium |
| 14   | 1.1.27  | **The Library menu, Settings and upkeep** (2.12)                                                | library-1, library-2, library-3, layout-13, jobs-13, library-4, nav-11, library-6, jobs-15, library-7, library-8, library-9, library-11, library-12, library-14, library-15, library-16, library-17, jobs-14, library-18, campaign-13, layout-14 | large  |
| 15   | 1.1.28  | **Words and narrow windows** (2.13, 2.14)                                                       | codex-17, layout-7, campaign-12, players-16, nav-17, layout-12, codex-12, characters-13, layout-4, layout-17, nav-12, firstrun-13, layout-16                                                                                                     | small  |

Steps 1 to 4 are worth doing before the owner's own sessions (step 1 of [RELEASE_PLAN.md](RELEASE_PLAN.md)): they are what the owner would otherwise meet at the table. The rest can run beside that plan's steps 1 to 3 and be reordered by what those sessions and the testers turn up. None of it adds a feature, with two edges: the conditions' text (live-5) and printing a plan (plans-7) are small additions the pages already promise.

## 5. What reads well and should be left

The reviewers were sent to find faults, so this is short, and it is not a judgement of the rest. What they did say works:

- Making a town and an innkeeper who lives there takes five clicks ("New", Settlement, Create record, "Add an NPC who lives here", Create record), which is what it should take. (jobs)
- Finding everything about one named person takes two actions: search, Enter. (jobs)
- A plan on the second screen is good once it is there: an inn fills a 1920 by 1080 display cleanly. (plans)
- At 1920 px wide the plan page is laid out as it should be, with the choices beside the drawing. (plans)
- The question asked before "Match the published handbook" is clear about what it will do. (library)

Nothing in section 4 should disturb these.

## 6. Decisions for the owner

1. **The word.** Offer plans as "battle maps" in menus, search and buttons, and keep "plan" on the page itself. I would.
2. **GM or DM.** GM everywhere, "GM Screen" included. I would: the app already says GM far more often.
3. **Where the app opens.** Keep opening on the campaign's overview, but lead it with the next session (step 7), or open on the Codex dashboard. I would keep the overview.
4. **Moving things between workspaces.** "Your Books" and the generators out of Characters into Live, the plan maker under the Atlas (step 2). It changes where things are for anyone used to them. I would, and say so in the release note.
5. **The order.** Whether steps 1 to 4 come before the owner's own sessions. I would.
6. **The gaps.** Whether to run the look for what nobody reviewed, and the three reviews it would start. It costs about as much usage again as a quarter of this review.
7. **The numbers.** Fifteen releases as 1.1.14 to 1.1.28, or fewer, larger ones.
