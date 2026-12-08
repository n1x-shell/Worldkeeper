# A review of the app's screens and workflows

Status: **findings, with the owner's decisions in section 6** (6 to 8 December 2026, at version 1.1.13). Nothing in the app has been changed by this. The owner's decisions on it are in section 6.

The owner asked for a complete review of the app: its workflows, its layouts and what to improve. This is what was found, what it adds up to and an order to act in. Every finding, with where it is, what is wrong, what to do and the code behind it, is in [ux-review/](ux-review/README.md), one page per part of the app.

## 1. How it was done, and how far to trust it

- **Twelve reviewers, twelve parts.** Each drove its own running copy of 1.1.13 in a browser (Oros added, a campaign, four characters, two sessions and a prepared encounter; the first-hour reviewer began from an empty library), took pictures at several window sizes, and read the code behind what it saw. Eleven went screen by screen through a part of the app. The twelfth did ten jobs from the front page as a GM who had never seen it, by clicking only.
- **Then a look for gaps, and five more parts.** A further reviewer read what the twelve said they had covered, went through the app's routes and pages, and named the five stretches most likely to hold faults that nobody had used: what follows "End session"; a map picture of the GM's own; a plan changed by hand and then used at the table; what happens when something goes wrong or must be undone; and the GM's own monsters, items, spells and books. Each was reviewed and checked in the same way (parts 13 to 17 of the full list).
- **289 findings**: 206 from the first twelve parts and 83 from the five gaps. After the check below, 35 matter a great deal (a main job is blocked or badly slowed, or something is lost or shown wrongly), 159 matter, and 95 are small.
- **A second reviewer tried to refute each one**, in its own copy of the app. None was refuted. 204 were confirmed as written. 85 were confirmed in part and corrected: a detail was wrong, there was a way round the reviewer had missed, or the proposal was too large; the corrected version is the one printed. 77 were judged to matter less than the reviewer had said, and one to matter more. 30 were checked mostly by reading the code; the rest were reproduced in a running copy. That nothing was refuted is partly the method (each reviewer had to measure and take pictures) and should not be read as proof that every finding is right.
- **Still not looked at by anyone:** the dark theme beyond samples; publishing a handbook for real; a real import of books from Open5e, and a valid rules pack brought in from a file; restoring from a backup file brought in from outside, and "Back up everything"; the pen tools of the world map maker; players rolling from their own sheets; a library with thousands of records; the GM app on a phone; a session open on a tablet and a computer at once for handouts, notes and scenes (the fault found on the session page is, by the code, the same there); closing the desktop app's own window with unsaved text. The look for gaps was asked for the five likeliest, so there are others it did not name.
- **Not looked at by any machine, as before:** WebKit (the desktop app on a Mac, Safari), a finger on a real phone, a screen reader, paper. These are in [RELEASE_PLAN.md](RELEASE_PLAN.md), rows f to i.

The same fault was often found by two or three reviewers coming from different sides (the way in to the map maker by four of them). Those are listed once in section 2 and kept under each reviewer's part in the full list.

## 2. What it adds up to

Twenty patterns. The first fourteen are from the first twelve parts, the weightiest first. The last six (2.15 to 2.20) are from the look for gaps; of those, 2.15 ranks with 2.2, because both lose the GM's work without a word. The codes are the findings in [ux-review/](ux-review/README.md).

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
5. Call plans "battle maps" everywhere, the plan page included (decided: section 6, 1).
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

### 2.15 Work can be overwritten or lost, and the app says "All changes saved"

- **Two windows.** A session's page saves everything it holds (title, dates, all the prep, the recap) on every keystroke. Open in two windows, one word typed in the older window wipes a recap written in the other, and both say "All changes saved". The adventure page does the same; handouts, notes and scenes save the same way by the code. A fight open in two windows goes back to "Not started" with its initiative rolls gone when a note is typed in the older one. The desktop app is one window, so this needs a browser, or the GM app opened on a tablet beside the computer, which the app itself offers. (trouble-1, trouble-2)
- **A record** does notice. It tells the GM to reload, and reloading throws away what they typed; there is no "keep mine". (trouble-3)
- **A save that fails is not tried again.** The only sign is a small red "Save failed: Failed to fetch". If the app is still out of reach when the GM leaves the page, the text is gone without a question. A player's phone shows the same, with hit points that differ from the GM's; and when the GM and a player change a sheet at the same moment, one of the two changes is lost and nobody is told. (trouble-4, trouble-7)
- **Pages that cannot load say "Loading…" for ever**, for a lost connection and for a thing that does not exist alike. (trouble-6)
- **In one window too.** Escape, or one click beside the stat block form, throws away twenty fields with no question. With no plan kept yet, "Done" in a plan's hand editor keeps nothing, and leaving the page loses every hand-drawn change. (homebrew-3, planhand-1)

What to do: send only the fields this window changed, which the server already allows; then refuse a save made from an older copy and offer "Keep mine" or "Take theirs" in the save bar. Try a failed save again every few seconds, say "Not saved: can't reach the app. Trying again…", and ask before leaving a page while a save is failing. One shared "could not load" block in place of the endless "Loading…". Ask before a form with changes is closed. Keep a plan at its first hand change.

### 2.16 After the session ends

- The recap draft is the raw log: 60 lines of bullets, with the GM's unreviewed world changes, every encounter roll of a journey whether played or not, the tracker's "Round 1 begins", and a note addressed to the GM. One switch publishes it to the players as it is, and that note becomes the teaser under "Last time" on their first screen. (after-1, after-14)
- The page the GM lands on does not say what comes next. Attendance, the in-world date, the recap, the changes to review, experience, treasure, the calendar and the next session are on five pages in two workspaces, none linked from the session. (after-2, after-4, after-9, after-12)
- Publishing the recap gives no word that it is out or where players read it, and every later keystroke goes to them. (after-3)
- "Prepare next session" makes another blank session when one is already planned, and takes the recap from the wrong session. (after-10)
- The recap is written in a column 228 px wide at 1024 (340 at 1440), under a header that fills more than half the window. (after-13, after-11)

What to do: a draft that leaves out what is the GM's (a second card, "For you, not published", holds it); a card "After the session" at the top of a finished session, one row per job with its state and a link; a line beside the publish switch saying where players read it and that edits go to them as they are typed; the session's in-world date filled in when it ends, and "not taken yet" beside who was there; "Open session 2's prep" as the main button when one is planned.

### 2.17 A map picture of your own

Most GMs arrive with a map already made. On that road:

- Every pin is made hidden, and what players get depends on three switches in three places: the map, each pin, each record. Switching the map on gives the players a map with no pins, while the full-screen map tells the GM "players see the whole map" about a map players cannot see. (ownmap-2, ownmap-14)
- The "New map" dialog files the map under whichever map is open, and a map's name, parent and linked record can never be changed afterwards. (ownmap-3)
- The scale is never asked for and is set on a different page from every other setting; the Measure tool does not exist until it is set. (ownmap-6)
- A place with no record gets a pin called "Label" that is not opened for naming and cannot become a record from the map. Any change in the pin's panel closes the panel. A road cannot start or end on a pin. (ownmap-5, ownmap-10, ownmap-11)
- A town map is not joined to its pin on the world map, and once joined has no way back up. (ownmap-7)
- The list of places to pin on the GM's own map is 48 places of another world. (ownmap-9)
- The GM's own map opens brown and dim on the Atlas tab, because the party's fog is drawn even when no session is live. (ownmap-13)

What to do: "Parent map" starts on "None", and Name, Parent and Linked record become fields of the map's settings. Under the map's switch, "Players see this map with 0 of 5 pins. Show all pins"; the same state in the full-screen map's GM tools, in place of the fixed sentence. Scale asked for in the dialog and kept with the other settings. A new pin opens for naming, with "Make a record of it". No fog while no session is live.

### 2.18 A plan changed by hand, and used at the table

- What the tools say back, and the buttons for the room chosen, are under the drawing and off the screen; there is no zoom, so a city is edited at a size where its numbers cannot be read. (planhand-5, planhand-13)
- The tools' names do not say what they do: "Piece"; "Number", which does not renumber; "Rub out", which fills a wall's square with floor; and "Keep", which means three things on one page. (planhand-12, planhand-7, planhand-6, planhand-15, planhand-14)
- A finished plan reaches the players only by three unannounced steps in two workspaces, and then comes up dimmed under the session's fog, with a ruler in miles and "Travel to a point" offered for a tavern's kitchen. (planhand-3, planhand-4)
- After a hand change, the map the table sees is silently the old one. (planhand-8)

What to do: the tools' messages and the chosen room's buttons in a row of fixed height under the tool bar, both staying in view; a zoom; plain names ("Ready-made rooms", "Place a number"). One button on the plan page, "Show it on the table display", which makes the map, shows it to players and puts it up, with no fog on a map made from a plan. A line on the plan page when its map is older than the plan, with "Draw it again".

### 2.19 Your own monsters, items and spells

- Nothing is called "make a monster". "Your own" lists Items and Spells only; the stat block form is a panel 1,270 px down a Creature record. It can be done in six clicks through "+ New", but nothing names it. (homebrew-1, homebrew-6, homebrew-7)
- A monster the GM wrote is missing from Your Books, from the tracker's "From your books" box and from encounter ideas, and "Add" says nothing when it does nothing. (homebrew-2)
- A made item has no way on to a character: treasure's "Carried by" does not reach the sheet, and both take the item's name as free text. A spell saved with no class ticked cannot be found on the wizard's sheet. (homebrew-5, homebrew-11)
- An encounter sent from the encounter builder throws the GM out of the builder with the other suggestions lost, and cannot be picked on the live page (the same fault as 2.5). (homebrew-4, homebrew-15)
- The stat block form starts on the wrong choices for a new monster, shows a refused save's reason out of sight, and accepts a misspelt book creature as an empty block. (homebrew-13, homebrew-8)
- An item that already has rules from the worldbook says "None of its own yet" and opens a blank form. Hazards are filed under Creatures with a bare "CR". (homebrew-12, homebrew-16)
- Rules packs, where a GM's books come in, are two screens down Settings. An import's message looks the same whether it worked or failed. Unticking a pack takes hundreds of creatures away with no warning. (homebrew-9, homebrew-10, homebrew-14)

What to do: a third list in "Your own", Creatures, with "New creature" opening the form on "Its own"; the GM's own blocks in every list that offers creatures; a list of item names to pick from when treasure is added by hand, and "Add to the party's treasure" on each of the GM's own items; "Prepare this encounter" that stays in the builder; a link from Your Books to the rules packs.

### 2.20 Undoing

- One click, no question, no way back: deleting a pin or a region, deleting a session log entry, "Close the table" (the players' phones are told nothing), restoring an old version of a record. (ownmap-12, after-8, trouble-8, trouble-15)
- The questions that are asked do not name the thing or say it is for good, and nothing confirms afterwards. (trouble-14)
- Bulk actions on records have no undo: records archived together come back one at a time, and "Put inside" left empty takes all five out of their places. (trouble-10, trouble-11, trouble-12)
- The only way to undo a Replace is to restore the whole library. "Restore" means two different things on neighbouring pages. (trouble-13, trouble-17)

What to do: ask first where a thing cannot be brought back (a log entry, closing the table), and put "Undo" on the notice where it can (a pin, a bulk change); questions that name the thing, say what goes with it and that it is for good; after a restore, a notice saying where the replaced version is; a band on the players' phones when the table is lost.

## 3. Plain faults

Things that are simply wrong, whatever is decided about the rest. Each is about an hour's work unless marked.

| Fault                                                                                                                                                                                  | Finding                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| "Plan your first session" in Getting started goes to an address the app does not have; any unknown address lands on the front page                                                     | firstrun-1, nav-5       |
| A campaign's handbook takes every page for "World": no side menus for Records, Campaign or My Character, and no map controls                                                           | players-1               |
| "My Character" in a campaign's handbook takes the campaign's code for a character's; "Try another code" comes back to the same                                                         | players-2, characters-1 |
| The bare table address shows the GM app's frame stuck on "Loading"                                                                                                                     | players-3               |
| In a fight the turn-order card covers half a phone and reopens whenever anything at the table changes                                                                                  | players-6               |
| The second screen's title card shows today's real date, not the campaign's (a column name SQLite reads as "today")                                                                     | live-12                 |
| "Roll missing" after adding a creature hands the turn to another combatant                                                                                                             | live-6                  |
| Drawing a region or a route in Manage maps: a click inside an existing region opens that region's record and the drawing is lost                                                       | atlas-6                 |
| A map just kept or added is missing from the Atlas sidebar until the GM leaves the Atlas and comes back                                                                                | atlas-14                |
| An inn kept from Generators at once warns that key and text differ, and the button offered deletes three guest rooms                                                                   | plans-5                 |
| Printing a plan gives a blank sheet (about a day)                                                                                                                                      | plans-7                 |
| A roll on a random table shows raw marks: "\*\*Travellers.\*\* Hobb Larchmont \[NPC-439\]"                                                                                             | plans-13, live-14       |
| Search opened with the mouse: Enter opens the record, then an empty search opens over it                                                                                               | jobs-6                  |
| Ctrl+K while writing opens search over the editor as well as starting a link                                                                                                           | nav-16                  |
| The top bar's Search and "+ New" overlap at 1280 px and below                                                                                                                          | nav-6, live-18          |
| Search shows an adventure's text as raw data, braces and quotes included                                                                                                               | campaign-14             |
| "Open the Atlas" on a session and "Atlas" on a realm open Manage maps on the wrong map                                                                                                 | campaign-10, codex-13   |
| Changing the campaign in the top bar leaves the old campaign's page on screen                                                                                                          | nav-7                   |
| A note saved with Ctrl+Enter keeps the last linked record, so the next note is filed against it                                                                                        | live-16                 |
| A new Bastion shows "undefined with undefined: they want Trusted (10)." in red                                                                                                         | layout-10               |
| Backups made before a worldbook update are labelled as made by an update of the app, "without the pictures"                                                                            | library-10              |
| Templates marks Oros's record types as "Yours"                                                                                                                                         | library-13              |
| The builder's ability-score step says "6 of 6 placed" with every score at 8                                                                                                            | characters-5            |
| Weapon rows on the sheet's Combat tab: the remove cross drops onto a line of its own                                                                                                   | characters-9            |
| "Suggest" a name does nothing for a species that comes only from the rules                                                                                                             | characters-12           |
| An item's Treasure panel shows a record's filing number in the middle of a sentence                                                                                                    | codex-18                |
| "Remove the outline-solid of Kaelmar?" (and of a route)                                                                                                                                | atlas-18, trouble-16    |
| A place opened on the players' map says "You know of this, but little more." above several paragraphs about it                                                                         | players-14              |
| Pins the GM has shown to players vanish from the players' map when a session goes live, unless each pin's record is revealed too; pins with no record never show during play           | ownmap-1                |
| The recap draft puts lines meant only for the GM (unreviewed world changes, encounter rolls never played, the tracker's bookkeeping) into text that one switch publishes (about a day) | after-1                 |
| Once one screen fails to load, every other screen shows the same error until "Try again" is pressed                                                                                    | trouble-5               |
| In Manage maps the Label box keeps the last pin's name, and leaving the box gives that name to the pin now selected                                                                    | ownmap-4                |
| "Replace image" with a picture of another size leaves every pin, region and route where it was in the old picture (about a day)                                                        | ownmap-8                |
| A hand change to a kept plan made in the last second before leaving the page is lost                                                                                                   | planhand-2              |
| A link between joined plans opens the next plan scrolled far down, on its forms                                                                                                        | planhand-9              |
| Ctrl+Z does nothing in the plan's hand editor straight after a tool is chosen                                                                                                          | planhand-10             |
| Barrels on a plan change between two and three each time anything else on it is changed (about a day)                                                                                  | planhand-16             |
| Review changes shows a record's filing number for the town, lists each change twice, and "Propose as world canon" can be pressed again and again (about a day)                         | after-6                 |
| Pressing "Prepare next session" three times in a slow moment makes three sessions, which cannot be deleted (about a day)                                                               | trouble-9               |
| Saving an item with no name shows "Invalid data: name Give it a name", and the message stays after a name is typed                                                                     | homebrew-17             |
| Small wording faults after a session: "No changes" beside "Review changes (2)", "1 of 1 sessions", "1 things"                                                                          | after-15                |

## 4. A proposed order of work

One release per step, as before. The order puts first what is simply wrong, then what the owner met, then what a table meets in its first session. Sizes are rough: small is a day or two, medium most of a week, large more.

| Step | Release | What                                                                                                                                                                   | Findings                                                                                                                                                                                                                                         | Size   |
| ---- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 1    | 1.1.14  | **The plain faults** of section 3                                                                                                                                      | as listed there                                                                                                                                                                                                                                  | large  |
| 2    | 1.1.15  | **Ways in** (2.1): Atlas sidebar and empty pages, record header, New menu, search "Go to"                                                                              | atlas-2, nav-3, firstrun-5, jobs-4, plans-1, jobs-2, plans-6, codex-2, nav-2, firstrun-12, layout-3, nav-1, jobs-7, firstrun-7, jobs-5, nav-4, characters-14, nav-13                                                                             | medium |
| 3    | 1.1.16  | **Keeping** (2.2, and the one-window half of 2.15): keep buttons and their state in the header, ask on leaving, messages in view, a plan kept at its first hand change | atlas-1, jobs-8, atlas-3, atlas-4, atlas-9, atlas-12, plans-3, plans-4, plans-11, planhand-1, planhand-8, homebrew-3                                                                                                                             | medium |
| 4    | 1.1.17  | **The table** (2.3): a table control in the top bar and in Live, notices, players' links, a word to the phones when it closes                                          | live-1, nav-8, players-5, jobs-1, players-4, characters-8, trouble-8                                                                                                                                                                             | small  |
| 5    | 1.1.18  | **Saving that can be trusted** (2.15): only changed fields sent, older copies refused, failed saves tried again, "could not load"                                      | trouble-1, trouble-2, trouble-3, trouble-4, trouble-6, trouble-7                                                                                                                                                                                 | large  |
| 6    | 1.1.19  | **The fight** (2.4, 2.5): turn bar, rows, damage, undo, one add box, conditions, one list                                                                              | live-3, jobs-17, live-8, live-9, jobs-9, live-5, live-2, jobs-10, campaign-2, nav-10, layout-5, live-17, homebrew-4                                                                                                                              | large  |
| 7    | 1.1.20  | **The live page** (2.4): tools in the pane, handouts to the screen, taking a reveal back                                                                               | live-4, jobs-3, live-7, live-10, live-15, live-11, live-13                                                                                                                                                                                       | medium |
| 8    | 1.1.21  | **The campaign's front page and session prep** (2.5, 2.6)                                                                                                              | campaign-4, nav-9, jobs-11, firstrun-14, campaign-3, campaign-1, firstrun-2, campaign-5, campaign-6, campaign-7, campaign-8, campaign-9, campaign-11, campaign-15, campaign-16, jobs-18, after-10                                                | large  |
| 9    | 1.1.22  | **After the session** (2.16): the recap draft, the "After the session" card, publishing, date and attendance                                                           | after-2, after-3, after-4, after-5, after-7, after-9, after-11, after-12, after-13, after-14                                                                                                                                                     | large  |
| 10   | 1.1.23  | **The record page** (2.7), lists and the new-record form                                                                                                               | codex-1, layout-2, codex-3, firstrun-16, codex-4, codex-10, codex-11, jobs-12, codex-5, layout-9, codex-6, codex-7, codex-8, codex-9, jobs-16, codex-14, codex-15, codex-16, homebrew-6, homebrew-7                                              | medium |
| 11   | 1.1.24  | **The handbook on a phone** (2.8)                                                                                                                                      | players-7, players-8, players-9, players-10, players-11, characters-11, players-12, players-13, players-15                                                                                                                                       | medium |
| 12   | 1.1.25  | **Characters** (2.9)                                                                                                                                                   | characters-2, layout-6, characters-3, firstrun-8, characters-4, characters-6, characters-7, characters-10, characters-15, characters-16, characters-17, characters-18                                                                            | medium |
| 13   | 1.1.26  | **Your own monsters, items and spells** (2.19)                                                                                                                         | homebrew-1, homebrew-2, homebrew-5, homebrew-8, homebrew-9, homebrew-10, homebrew-11, homebrew-12, homebrew-13, homebrew-14, homebrew-15, homebrew-16                                                                                            | large  |
| 14   | 1.1.27  | **The first hour** (2.10) and Help                                                                                                                                     | firstrun-3, firstrun-4, firstrun-9, firstrun-10, firstrun-11, firstrun-15, firstrun-17, nav-14, firstrun-6, library-5, layout-15                                                                                                                 | medium |
| 15   | 1.1.28  | **The Atlas's pages** (2.11): Manage maps, the full-screen map's sidebar, the maker's layout                                                                           | atlas-5, layout-1, atlas-7, atlas-8, atlas-10, nav-15, layout-11, atlas-11, atlas-13, atlas-15, layout-8, atlas-16, atlas-17                                                                                                                     | medium |
| 16   | 1.1.29  | **A map picture of your own** (2.17): the dialog, the map's settings, pins, scale, what players see                                                                    | ownmap-2, ownmap-3, ownmap-5, ownmap-6, ownmap-7, ownmap-9, ownmap-10, ownmap-11, ownmap-13, ownmap-14, ownmap-15, ownmap-16, ownmap-17, ownmap-18                                                                                               | large  |
| 17   | 1.1.30  | **From the inn to the table** (2.18): one button to show a plan to the players; the plan page's words                                                                  | plans-2, plans-8, plans-9, plans-10, plans-12, plans-14, plans-15, planhand-3, planhand-4                                                                                                                                                        | large  |
| 18   | 1.1.31  | **The plan's hand editor** (2.18): messages and buttons in the tool bar, zoom, the tools' names                                                                        | planhand-5, planhand-6, planhand-7, planhand-11, planhand-12, planhand-13, planhand-14, planhand-15                                                                                                                                              | medium |
| 19   | 1.1.32  | **The Library menu, Settings and upkeep** (2.12)                                                                                                                       | library-1, library-2, library-3, layout-13, jobs-13, library-4, nav-11, library-6, jobs-15, library-7, library-8, library-9, library-11, library-12, library-14, library-15, library-16, library-17, jobs-14, library-18, campaign-13, layout-14 | large  |
| 20   | 1.1.33  | **Undoing** (2.20): undo on the notice, questions that name the thing, bulk actions                                                                                    | trouble-10, trouble-11, trouble-12, trouble-13, trouble-14, trouble-15, trouble-17, ownmap-12, after-8                                                                                                                                           | medium |
| 21   | 1.1.34  | **Words and narrow windows** (2.13, 2.14)                                                                                                                              | codex-17, layout-7, campaign-12, players-16, nav-17, layout-12, codex-12, characters-13, layout-4, layout-17, nav-12, firstrun-13, layout-16                                                                                                     | small  |

Steps 1 to 4 are worth doing before the owner's own sessions (step 1 of [RELEASE_PLAN.md](RELEASE_PLAN.md)): they are what the owner would otherwise meet at the table. Step 5 comes before the fight because it is the one that loses text, but it bites only with two windows or a tablet beside the computer, or when the app cannot be reached; an owner who keeps to the desktop app's one window can put it later. The rest can run beside that plan's steps 1 to 3 and be reordered by what those sessions and the testers turn up. None of it adds a feature, with two edges: the conditions' text (live-5) and printing a plan (plans-7) are small additions the pages already promise.

## 5. What reads well and should be left

The reviewers were sent to find faults, so this is short, and it is not a judgement of the rest. What they did say works:

- Making a town and an innkeeper who lives there takes five clicks ("New", Settlement, Create record, "Add an NPC who lives here", Create record), which is what it should take. (jobs)
- Finding everything about one named person takes two actions: search, Enter. (jobs)
- A plan on the second screen is good once it is there: an inn fills a 1920 by 1080 display cleanly. (plans)
- At 1920 px wide the plan page is laid out as it should be, with the choices beside the drawing. (plans)
- The question asked before "Match the published handbook" is clear about what it will do. (library)

Nothing in section 4 should disturb these.

## 6. Decisions

Asked of the owner and answered on 8 December 2026. They settle the open questions in sections 2 and 4.

1. **The word: "battle map" everywhere.** The plan maker is called a battle map throughout the app, on its own page as well as in menus, search and buttons. "Plan" stays only as a word search also finds. (This goes further than the "both words" the review proposed.)
2. **GM everywhere.** Every "DM" becomes "GM", the "DM only" badge and "DM NOTES" included.
3. **Where the app opens: the campaign's overview, led by the next session.** A "Next session" band at the top (title, date, how much prep is done, "Open prep", "Start live session"), with the campaign's details below it (step 8).
4. **Move things between workspaces.** "Your Books" and the generators move from Characters to Live; the battle map maker goes under the Atlas (step 2). The release notes say where each went.
5. **The order: steps 1 to 4 first,** before the owner's own sessions (step 1 of [RELEASE_PLAN.md](RELEASE_PLAN.md)). The rest follow, reordered by what those sessions turn up.
6. **Two windows: make saving safe** (step 5). First send only the fields that changed; then refuse a save made from an older copy and offer "Keep mine" or "Take theirs".
7. **Twenty-one small releases,** 1.1.14 to 1.1.34, one theme each, as in section 4.
