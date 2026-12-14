# What's new

What changed in each version, newest first. Every update keeps your worlds as they are, and makes a backup of a library before changing how it is stored.

## 1.1.39

The words, read through before 2.0.0. Nothing in the app works differently except Help's search.

- **The guides were read as someone new meets them**, and every name in them was checked against the app. Names the app no longer uses are gone ("Load an export", "Your Books", "Name Generator" and others), along with steps that no longer exist, out-of-date counts, and two contradictions. The N, Shift+N and battle map undo keys are now in the keyboard guide.
- **The README is a front page.** It says what the app is, who it is for, how to get it and how to begin, gives a look around and lists the guides and where to ask. Its status is now a short paragraph instead of every release's story.
- **New guide: What is supported** (in Help). It covers which systems the app runs on, that only the newest version is supported, how long the upgrade promise holds, what works by touch, that the installers are unsigned, and where to ask.
- **The guides' pictures were made again** from the app as it is now, by a script anyone can run (`scripts/docs-shots.mjs`).
- **Help's search** ranks a guide where the words you typed appear together above one where they are scattered.

## 1.1.38

A fault found: on a world map made for you, a region too small to have its name written on the sheet was left out when you pressed "Make records", so it had no record and no pin. It happened on about one map in 270, most often on "A coast".

- **Every region of a world map can be made a record**, whether or not its name is written on the sheet. Such a region shows as "<name> (not lettered)" in the map's Regions list, and its pin sits in the middle of its ground.
- **A region's record takes its name in ordinary letters** ("The Granite Marches"), not the sheet's capitals.
- **If one record can't be made**, the others already made are still tied to the map.
- Maps you have already drawn look exactly as before.

## 1.1.37

The remainders: the last part of the fourth step on the road to the release ([RELEASE_PLAN.md](RELEASE_PLAN.md), step 4). Every "not done" left in the notes since 1.0.0 was sorted: done, written down as a limit, left for a person to try, or dropped ([REMAINDERS.md](REMAINDERS.md)). Nothing in your worlds changes.

- **"What it does not do"** is a new page in Help: the app's limits in plain words, by part of the app, including that drawing on the maps needs a mouse and keyboard and which systems are supported.
- **More forms ask before closing with changes**: adding a calendar event, a realm, "Travel to here", a new map, a player's level up, and a template's own Cancel.
- **A worldbook made by a newer version** is refused whole, with the same words as a newer library.
- **Help names the version you have.**
- **The wrong file given to "Restore from a backup file"** says what it is and where it goes, with a button to go there.
- **The table display's map list** says only maps your players can see are listed, with a link to the Atlas.
- **On a phone during a fight**, the turn order no longer covers a map place's "Open its page in the handbook".

## 1.1.36

Hardening: the fourth step on the road to the release ([RELEASE_PLAN.md](RELEASE_PLAN.md), step 4), on data safety, size, security and licences. Nothing in your worlds changes.

- **Saves survive a power cut**: the library is saved with SQLite's fullest guarantee, and every other file the app writes (pictures, backups, settings, worldbooks) is written whole to a temporary file and then put in place, so it is never left half-written. A restore no longer copies straight over the library.
- **A library from a newer version is left untouched** and says "Install the newest version to open it. Nothing has been changed." Files from a newer version are refused plainly instead of half brought in.
- **A backup restored on another computer** brings back everything, with nothing pointing at the old computer (now tested).
- **Files that unpack on Windows and macOS**: the handbook, Markdown and whole-world ZIPs never give two pages names that differ only by case, or names Windows refuses.
- **Large libraries are quicker**: the app starts at once (the daily backup waits a little), lists show 500 rows with "Show more", backups take less than half the time, and a world map at its limits opens faster.
- **The table is harder to get into**: a device that gets 30 handbook codes wrong in ten minutes is asked to wait. Players never see the inside of a server failure.
- **Files brought in are checked**: archives that would unpack to far more than their kind ever needs are refused, a worldbook's pictures are checked by what they hold and can't reach outside the file, and a worldbook or "back up everything" file can't stand in for Oros.
- **Updates**: before a release is published, its signature is checked against the project's key.
- **Credits and licences** is now a page in Help.

## 1.1.35

Pinching, and Safari's engine: the second step on the road to the release ([RELEASE_PLAN.md](RELEASE_PLAN.md), step 2). Nothing in your worlds changes.

- **Two fingers zoom** the world map maker's sheet (100% to 400%) and a battle map, in the viewer and in the hand editor, around the spot between them; moving both fingers moves the sheet. The page itself no longer zooms instead. The Atlas and handbook maps already pinched.
- **A pinch never draws**: a town, a line or a room started by the first finger is called off when the second lands, and a tap with Add or the pen takes effect when the finger lifts.
- **Drawing by hand needs a mouse and keyboard**; the guide now says so, and that pinching zooms.
- **The map maker, the battle map editor and the players' handbook are now tried in Safari's engine (WebKit)** on every change, the handbook on a phone-sized screen.

## 1.1.34

Words and narrow windows: the twenty-first and last release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 21). Nothing in your worlds changes.

- **GM everywhere**: the "DM Screen" is the **GM Screen** (Alt+D still opens it), quests and scenes have "GM notes", and the players' handbook says "your GM".
- **One name for one thing**: **Faction Plans**, **Changes in Play**, **Encounters** (both sidebars), **Publish the handbook**, **Manage worlds & realms**, and "Live session" for every link to the live page. A sidebar label and the page it opens now share their name; search still finds the old names.
- **No more "UNDEFINED"**: an NPC's profile shows a dash where the lore says nothing, and Quick Reference cards leave empty facts out, with "Not written yet: …" and a link to write them. Each card can be unpinned on its own, and starred NPCs are always there.
- **Adventure premises** show linked names instead of marks like "[NPC-306]".
- **"New …" everywhere you make a thing**: New campaign, New quest, New adventure, New plan, New character, New realm.
- **Like pages look alike**: one width for each kind of page, headers without icons, and buttons level with the title.
- **Narrow windows**:
  - **The sidebar:** below 1280 it remembers whether you opened it, and it opens with its words while you set up your first world. Its rail has one "Worlds & Realms" icon, and the encounter pages have their own icon.
  - **The top bar:** it no longer runs off the edge with the table open and a session live; the search box shrinks to fit, and the campaign's name shows from 1150 wide.
  - **The GM Screen at 1024:** the dice's "What for" box is whole, the table display is a card of its own, and its address has Copy.
  - **A character sheet's tabs:** on a tablet or a narrow window they are one row that scrolls.

## 1.1.33

Undoing: the twentieth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 20). Where a thing can be brought back there is Undo; where it can't, the question says what goes and that it is for good. Nothing in your worlds changes.

- **Changes to many records at once have Undo** on the notice: archive, reveal, canon, move, put inside and tags put every record back as it was (a record changed since is passed over and named). Records stay ticked after a change.
- **Archived records can come back together**: the list shows Current records, Archived only, or both, and with archived records ticked the last button is "Unarchive".
- **"Put inside"** opens its list only when you type, leaves out the records being moved, and doesn't take them all out of their places unless you tick "Take them out of wherever they are instead".
- **Find and Replace has "Undo this replace"**, and the line after it says how to put it back later. A restore's question says what it undoes and that the library as it is now is backed up first.
- **Delete questions name the thing**, say what goes with it and that it can't be undone, and a notice confirms it afterwards: characters (with "Retire instead"), quests, sessions, scenes, notes, handouts, maps and session log entries.
- **A pin, a region or a route removed from a map has Undo.** "Delete map" says what goes with it, what is kept, and that records are not touched.
- **Restoring an old version of a record** shows "<name> as it was on <date>" with numbered versions and only the changed words marked, and says afterwards that the version you replaced is in History.
- **The session log** asks before deleting an entry, and shows records by name and bold as bold.
- **Libraries**: "Put back in the list" for an archived library (so "Restore" means only a backup), and how to remove one for good.

## 1.1.32

The Library menu, Settings and upkeep: the nineteenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 19). For the pages that look after a library. Nothing in your worlds changes, except that a worldbook's own corrections stop showing as changes for you to approve (see below).

- **The Library menu is grouped**: For players, Bring in and share, Tidy and check, Set up, Keep safe and Help, with nothing listed twice, and it ends with the app's version (and "update available" when there is one).
- **Settings has a contents list** beside wider cards, and a link to a part of it ("Settings → Rules packs") lands on that part, lit for a moment. The version and update check are higher up. The name shown in the top bar is kept as you leave its box, and the Canon choice is three plain options.
- **Backups**: "Back up this library" and "Back up everything" are both at the top; a backup says it worked, how big it is and where it is kept; rows are listed by date, and each has "Save a copy".
- **Rumours** shows 50 at a time, yours first, with a GM note box only where there is a note or you add one.
- **Proposed records can be approved** in Canon Review ("Awaiting approval") or from the record's "Proposed: approve" chip.
- **A file given to the wrong page** says what it is and where it goes ("This is a Worldkeeper backup. Restore it in Backups."), with a button to go there. Adding files ends with the records made, linked, and "Review them".
- **Publish for Players** starts with the three ways players can read the handbook (at your table, online, or a ZIP), says why Publish is greyed, and keeps "show players everything Oros's public handbook shows" closed at the end, saying how many records it reveals.
- **Worldbooks**: "Up to date" with "Check again", and a gold "Update to version …" only when there is one; what an update changed stays on the card. "Share as a worldbook" says what the file will hold and doesn't offer Oros's name for your additions.
- **A fresh library starts with nothing to approve**: a worldbook's own corrections are no longer "Changed canon" (in a library made before, they clear on its next "Update" or "Check again"), and Change History hides the app's own changes unless you ask.
- **Templates**: "Hide this type…" is a button that asks, with Undo and "Bring back". **Tags**: your tags first, a worldbook's folded, the app's own not renameable, and each tag leads to its records.
- **After removing a worldbook**, Consistency Check says how many links lead nowhere and opens them.

## 1.1.31

The battle map's hand editor: the eighteenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 18). For the GM who changes a battle map by hand. Nothing in your worlds changes.

- **The tools stay in view**: the tool bar, the tool's options, what it says back and the buttons for the chosen room sit at the top of the window while you draw, and the drawing takes the space under them.
- **Zoom**: smaller, larger, Fit and 100% in the tool bar, and Ctrl with the wheel (or a pinch) zooms around the pointer, so a city's numbers can be read and a large dungeon fits.
- **The drawing holds still**: choosing a tool no longer pushes it down, and drawing near an edge grows the sheet without shrinking or moving what is on it; the sheet is cut back to its margins on Done.
- **"Place a number"** (was "Number") says how to renumber, and a chosen room has **Earlier** and **Later**.
- **Rub out leaves walls alone** and says how to open one (a door, or Open archway) instead of filling a square of floor.
- **"Ready-made rooms"** (was "Piece") is offered only in dungeons, and its preview shows the rooms, passages and doors, red where it won't fit. Thing shows its footprint before you place it.
- **In a cave**, the help says what a cave can do.
- **"Keep" means saving only**: a room is now "Lock in place", and the dungeon's button is "Redraw the rest around locked rooms".

## 1.1.30

From the inn to the table: the seventeenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 17). For the GM who draws a battle map and wants it in front of the players. Nothing in your worlds changes.

- **"Show it on the table display"** on the battle map page does it all in one press: keeps the battle map, makes it a map in the Atlas, shows it to your campaign and puts it up on the second screen, whole and with no fog. Its numbers, secret doors and traps are never on it. A line stays with "Open the display".
- **A battle map is never fogged**, in the handbook, on the display or in the Atlas, and its Atlas map has no miles ruler and no travel; it points back to "Open the battle map" instead.
- **A battle map for no place yet** asks "Where it is", starting on where the party is, and is filed there; the name box suggests a name to fit (an inn gets "The Blind Raven").
- **Export the players' copy or yours**: Picture and Drawing each have "For the players" first, then "For you".
- **A picture added to a record can be shown** from the record, under the picture, without opening Edit pictures; if players haven't seen it, it asks once, "Reveal and show".
- **The tracker's "Where is the fight?"** leads to the place's battle map ("Open its battle map" or "Draw its battle map"), and the live page shows "At <place>" with the same link.
- **Random Tables opens on rolling**: a filter, tables grouped under headings, the tables for where the party is first, and the roll before the entries.
- **The Name Generator** says "Copied" by the name you copied, and has place names: inns, villages, ports, temples, keeps, dungeons, caves and ships.
- **One name**: the key is written into the record as "Key to the battle map" (a key written before keeps its "Map key" heading).

## 1.1.29

A map picture of your own: the sixteenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 16). For the GM who arrives with a map already made. Nothing in your worlds changes.

- **What players see is said in one place**: under "Visible in player view", "Players see this map with 0 of 5 pins. Show all pins" (or "Players cannot see this map yet"), and the same in the full-screen map's GM tools, which no longer claim players see the whole map.
- **A map's name, larger map and linked record can be changed** in its settings, and its scale too ("Miles across") — also asked for when the map is made. Measure is always there and asks for the scale if it has none.
- **A new pin opens for naming**, called "New place", and a pin with no record has "Make a record of it". The record picker everywhere offers "No record called '…'. Make one".
- **The pin's card stays open** while you change it; a road can start and end on a pin.
- **A town's map is joined to its pin** on the larger map when it is made, and the full-screen map opens a pin's local map from its panel, with local maps listed under their map.
- **The places to pin are the ones with no pin on this map**, from this map's realm (or all realms on asking), without "UNDEFINED" placements.
- **No fog while no session is live**: your map opens clear; with the fog on it says so, with "Show clear".
- **With two campaigns**, "Show only to:" has tick boxes, and a pin reads "Hidden from all players", "Shown to some campaigns" or "Shown to all players".
- **Map notes say plainly** that they are kept on this computer only, not in your library or its backups.
- **A blank sheet for a diagram** says what it is and shows its pins' names; "Show on the table display" is in the full-screen map's GM tools.
- **Fixed**: in current Chrome and Edge, closing a pin's card in Manage maps (or moving to another pin) could stop the page; the same fault in the character sheet's spell picker.

## 1.1.28

The Atlas's pages: the fifteenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 15). The map and what acts on it, side by side. Nothing in your worlds changes.

**Opening a map**

- **The Atlas opens on the map you last looked at** on this device, else the map of your campaign's world, and its lists of maps are in one order.
- **A drawn map on the full-screen view has "Change this map"**, and "Manage maps" opens the map you are on.
- **The full-screen map's sidebar puts the GM's tools first**: the party, the fog and travel, then the legend and the campaign, the pins (folded), your notes, and the map's settings last.

**Manage maps**

- **The places to pin are beside the map**, not two screens below; clicking a pin shows its card there, and "Place" brings the map into view and says what to do.
- **One list of maps**, a menu above the map that keeps larger maps' parts under them and marks maps hidden from players. The map takes the picture's shape and room, and its tools are named Region, Route and Label.

**Drawing a world map**

- **The sheet stays still** as you change tools or pick something, and fits the window once you scroll to it; two columns down to 1024 wide.
- **A picked thing's controls open in its line of the list**; the ways to begin a map are under "Start a new map".
- **After adding a town, type its name at once**: the box has the cursor, and Add stays on for the next.
- **"Open its battle map" says it leaves the page**, says when it makes the town a record, and the battle map has "Back to the world map".
- **Ctrl+Z undoes and Ctrl+Shift+Z (or Ctrl+Y) redoes**; Undo, Redo and Clear sit together.

## 1.1.27

The first hour, and Help: the fourteenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 14). Starting out, both ways. Nothing in your worlds changes.

**Starting in Oros**

- **Leaving the setup after adding the Oros worldbook no longer ends it**: a bar on the dashboard says setup is not finished, and Continue comes back where you left off, with your answers kept.
- **The campaign starts in one of Oros's own starting places** (Hollow Refuge, Ashvale, The Nameless Asylum), picked from buttons, instead of a made-up empty town; "Make a town for me" is still there, last. There is no map step: Oros's maps are in the Atlas.
- **Getting started is written for Oros**: its introduction, opening the map, an opening adventure, your characters, your first session, revealing, and peeking at a record.

**Starting a world of your own**

- **The Rules step offers only what fits any world** (Renown); the eight systems that belong to Oros are named as coming with its worldbook.
- **"Draw a world map" opens on a world made for you**, with "From your world" to draw it from your records, not on the map of Oros.
- **Empty pages say what to press**: "No NPCs yet" with "New NPC", "Nothing on the timeline yet" with "Add event", "Add a region here" in an empty realm, and "Clear the filters" only when a filter is on.

**Everywhere**

- **With no campaign, pages offer to make one there and then**: a name and "Create campaign". The dashboard reads "World date: not set" with a link to the calendar, which now shows with no campaign.
- **Getting started** ticks "Peek at a linked record" when you do, adds "Fill in your characters", and says a step can be ticked by hand.
- **Help opens on how to use the app**: at its top, with the contents open and links to making a map, running a session and showing things to players. The install commands are gone from the Quick start, and the "?" on Add and Share leads to bringing your own notes.

## 1.1.26

Your own monsters, items and spells: the thirteenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 13). What you make yourself now reaches the table. Nothing in your worlds changes.

**Your own creatures**

- **"Your own" has a third list, Creatures**, with "New creature": it asks for a name, makes the record and opens its stat block form on "Its own". Searching "monster" or "stat block" finds it.
- **Your creatures are wherever creatures are offered**: in Creatures and Items (marked "Your own"), in the tracker's add box, and in encounter ideas. Adding to the tracker says what was added.
- **The stat block form** starts a new creature on the right choices, keeps Hit Points and Speed in view, and shows why a save was refused beside Save, with the cursor in the field. A book creature's name spelt wrong offers the nearest names before saving it as a note.
- **Hazards are apart from creatures**: the tab is "Creatures and hazards", with a Hazards filter, and a hazard's text keeps its lines.
- **The encounter builder starts from your party's** level and size.

**Items and spells**

- **Adding treasure by hand offers item names** from your books and your own, with rarity and worth filled in; each of your own items has "Add to the party's treasure".
- **What the party's treasure says a character carries shows on their sheet**, with the item's rules.
- **An item record that a book already gives rules shows them**, with "Write your own" opening them filled in.
- **A spell on no class's list can still be found**: the sheet's picker says how many other spells match and offers to show them all, and the spell form says when no class can learn it.

**Your books**

- **"Add books" on Creatures and Items** goes straight to Settings, Rules packs, and Settings has links to each of its parts.
- **Imports say plainly whether they worked**, and a file given to the wrong button says which one to use.
- **Switching a rules pack off says what it hides**, and empty lists say why they are empty.

## 1.1.25

Characters: the twelfth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 12). Making and keeping the party's characters. Nothing in your worlds changes.

**Party and Characters**

- **The roster comes first, then the chosen character's sheet**, with the party's Progress below it. Choosing a character brings its sheet into view.
- **"Add character" offers two ways**: "Build step by step" (the guided builder) or "Blank sheet". The builder now opens in the same window, with "Back to Party and Characters".
- **A character with no class has "Build step by step" on its card**: the builder fills that character's sheet instead of making another, so the names given when the world was set up can be built. It asks before replacing a sheet that has a class.
- **On the builder's last step "Save to the party" comes first**; after saving, the party page says so with the sheet in view, and the builder starts clean.
- **"What the Party Knows"** is the button's name (it was "Party summary").

**The sheet**

- **Choosing a class on a blank sheet offers one "Fill in" bar** that sets saving throws, the Hit Die, training, class features, spell slots and, if none, hit points.
- **"Give a level" has Undo**, and taking back a milestone asks whether to lower the level too. "Level up" is the name of one button only.
- **Spell slots show only the levels a character has**, with "+ another level"; "Add a spell" opens its picker in view.
- **The GM's band says what the player sees**; Status reads Player character, Companion, Retired, Dead; the tab is "Player's notes".

**The builder**

- **Species cards say what a species gives** ("Medium, 30 ft. Darkvision, …") with where it comes from, and the GM is told that players see only what has been revealed.
- **The step count is honest**: Equipment is ticked once opened, Ties is optional, and a finished character reads "9 of 9 steps".
- **A build saved before every score is placed** no longer fails.

## 1.1.24

The handbook on a phone: the eleventh release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 11). What players see on their phones and tablets. Nothing in your worlds changes.

- **A campaign's handbook is headed with the campaign's name**, on a phone too, and in the browser tab.
- **The first screen leads to the player's character**: "Open Brakka" when the phone remembers one, else "Enter my character code", and "Make a character". On a phone, My Character is first in the menu.
- **With nothing revealed**, the home says so and offers the map, the character code and making a character. The map no longer sends the world's named routes: players get a route only once they know both its ends.
- **The map on a phone opens on what the players know**: the party's place in a live session, else the places they have found. "Find the party" brings the map back to them.
- **Realm cards lose their filler line** and sit two to a row on a phone; a map with nothing on it says "Nothing marked yet".
- **The character sheet's Damage, Heal and Temp buttons fit on a tablet.**
- **In the character builder, Back and Next stay at the foot of the window**, with the counters (skills, languages, spells, scores placed). On a phone the title band shows on the first step only. Tapping a spell's name chooses it.
- **"Print my sheet" prints the character**; printing the handbook is "Print the handbook", under World.

## 1.1.23

The record page: the tenth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 10). What you need at the table comes first on a record, and the lists and the new-record form ask less. Nothing in your worlds changes.

**A record**

- **The stat block, the battle map or an item's rules come first** in the side column, and a record no longer drops to one column at window widths around 1440: the side panel opens by itself only on windows wide enough to keep the record's two columns, and closes again when you leave.
- **No empty boxes**: "At a glance" shows only facts that have something in them, and "Add a picture" is one small line (it still takes a dropped picture).
- **Secrets, rumours and the party's ties are under the text**, folded, with how many there are: "Secrets (6)", "Rumours (12)".
- **"GM only" under the title is a button** that opens the tab now called "Reveal to players". "DM notes" are "GM notes".
- **Edit opens on the description**; "Add a fact" adds an empty row, never the word UNDEFINED.
- **A creature with only a "Stat block" note** says the tracker can't use it, and offers to start a real stat block from your books' creature of that name, or from the note.
- **Tags are shown on the record** and can be changed in the editor; each one leads to the records that share it. The tags the app adds itself stay hidden.
- **Ability scores show their modifier** under each score, on every stat block.

**Lists, the form, the graph**

- **Record lists are in view in the Codex sidebar**, above the worlds and realms.
- **A list keeps its filter and sort when you open a record and press Back**; lists are by name, leave out columns that say the same thing on every row, and show where a region or place is. The filter matches tags too.
- **The new-record form asks where once**: picking "Inside" sets the realm and the region or home. A name already in the library is said under the name. Canon status and Template are under "More options", an NPC is "New NPC", and Create record stays in view at the foot of the window.
- **The Relationships graph is readable when it opens**: the linked records stand in columns by how they are linked ("Home of (12)"), at a size you can read, with mentions off at first.
- **Mysteries and Secrets has "New mystery" at the top**; "Update from drafts" is "Refresh from the worldbook".

## 1.1.22

After the session: the ninth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 9). The jobs that follow a session are now in one place. Nothing in your worlds changes.

- **Ending a session takes you to its page**, which opens with "After the session": who was there, the in-world date, the recap, changes to review, experience or levels, treasure, the campaign's date and the next session, each with how it stands and the way to it, and how many are done. It folds, and starts folded once everything is done. Who was there is ticked in the card, or "Everyone was there".
- **The main button is "Open session N's prep"**; reopening a played session is a quieter "Reopen to add to the log", and asks first. A played session's title is one line, with "Edit details".
- **Ending a session gives it the campaign's in-world date** when it had none.
- **Publishing a recap says what it does**: "Published to players", where they read it (their handbook, under Session Recaps), that edits reach them as you type, and whether the table is open. Publishing the untouched draft asks first, and publishing has Undo.
- **The recap is written at full width** on smaller windows, with the players' view beside it on wide ones.
- **A journey is one line in the log** ("15 days on the road from Coldwater to Ashvale…") instead of a line per day; the result can still log a single day.
- **Experience awarded during play is in the session's log**, and can be taken back. In a milestone campaign the tracker says what a fight was worth without offering to award it.
- **Passing a week or more on the Calendar** asks what happened and keeps it as a GM-only event; after a move, a notice says that faction plans, bastions and downtime do not move by themselves, with links to them.
- **Smaller things**: the Review tab says where changes come from; Loot and Quest lines in the log link to Treasure and Quests; the log's kinds use the live page's names; "Last time" on the prep page holds about eight lines and scrolls; notices with links stay ten seconds.

## 1.1.21

The campaign's front page and session prep: the eighth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 8). The app now opens on what comes next. Nothing in your worlds is lost; a session can now be given a planned date, and an older library's dates are kept.

**The front page**

- **The campaign opens on its next session**: "Session 2 · What the Hum Wants", the day it is planned for, how ready its prep is, **Open prep** and **Start live session** (or "Back to the live session" while one runs). The campaign's own details are below, under "Campaign details".
- **The sidebar has "Next session"** under Overview, and its groups now follow what the pages do: Campaign, Prepare, The world moves, For players. "Story Arcs" is gone: Adventures can be grouped by arc instead.
- **An adventure's page leads back** to the campaign, and to the session it is in play for.
- **The worldbook's ready adventures** are on Adventures, under "Ready to run, from your library", each with **Run in this campaign** (a copy for this campaign; another campaign can run it too).
- **The World Dashboard is headed with your world's name.**

**Sessions and their prep**

- **A session can be planned for a day**: "Planned for" on its page, shown on the front page and in the Sessions list. "Played on" takes over once it has been played.
- **"Prepare next session" opens the one already planned** instead of making another blank one; adding one more asks first. A new session's "Last time" comes from the last session played.
- **A session, an adventure and a campaign can be deleted**, each with a question that names it. A session can be deleted until something has been logged in it; an adventure or a campaign is backed up first.
- **The prep page is shorter**: four boxes at the top (Goals and stakes, Last time, Read-aloud, Open questions), and each other note inside the card it belongs to. A short checklist says how ready it is: a date, an adventure in play, encounters, goals. "Fill empty boxes from the world" no longer writes filler, and says what it filled.
- **Smaller things**: Faction Agendas holds the plans; how factions feel about each other and their influence moved to Faction Web. "Moving soon" leads to the Calendar and Faction plans. An adventure's flow diagram is in the page's colours with its buttons in view. A handout has one Write switch.

## 1.1.20

The live page: the seventh release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 7). The tools you use at the table are now in view, and a slip can be taken back. Nothing in your worlds changes.

- **A Table tab** beside Scene, Map and Record holds Quest updates, Reveal to players, Dice, Table display, Who's nearby, Treasure, Handouts and the rest, one click away instead of below the fold. The pane is only as tall as what it shows, and remembers the tab you chose.
- **Clicking a pin on the live map** shows that place in the Record tab, with "Back to the map", instead of throwing the map to the bottom of the page. When the side panel opens (a pinned stat block), the sidebar folds to its icons so the page keeps its two columns.
- **Handouts**: each one has **Show on screen** beside **Give to players**, and the one on the second screen is marked. Every handout is listed, not the first eight.
- **A reveal can be taken back** on the live page: press a revealed section again, or "Take back" beside "Known to players". Each reveal is followed by a notice with **Undo**. The session log says "Players learned of Millbrook".
- **A map on the second screen that shows mostly dark says why**: "Players have found 0 of 60 places on this map, so most of it shows dark", with a link to mark places found, and a tick box to show the whole map without fog. Whose turn it is on the screen is no longer cut short.
- **NPC Quick Reference keeps its pins** when you leave the page, and is in the Live sidebar too. The GM screen shows pinned NPCs beside starred ones.

## 1.1.19

The fight: the sixth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 6). Running a fight takes less scrolling and fewer clicks, and a fight prepared ahead can be run where the session is. Nothing in your worlds changes.

**Running a fight**

- **The turn bar stays at the top** as you scroll: round, whose turn, Previous, **Next turn** (key **N**; Shift+N goes back), Roll missing, Sort, Add party, **Add creature** and, at the far right, End combat. The creature whose turn it is is brought into view.
- **One line per combatant.** Damage, conditions and concentration open under the one whose turn it is, or under any row you open with its arrow. Seven combatants fit on a 1440 × 900 screen.
- **The damage box says what it does**: "Dmg", with **Hit**, **Heal** and **Temp**. Enter deals damage, Shift+Enter heals.
- **End combat and Remove can be undone** from the notice that follows. A finished fight says "Finished after 3 rounds" and offers "Run it again".
- **One box to add a creature or person.** Type "goblin" and pick from your books and your own records together, with challenge rating and source; the stat block, AC and hit points come with it. A name that matches nothing is added as it is.
- **A creature added mid-fight** rolls its initiative and takes its place without moving whose turn it is.
- **Conditions in short**: what Prone, Restrained and the rest do, from the free 2024 rules, on the Conditions page, behind each condition on a combatant and on the GM screen, and in search (Ctrl+K, "restrained").

**A fight prepared ahead**

- **The live page's encounter list offers "Prepared, not yet run"**: pick one and it becomes this session's fight.
- **On a session's prep page**, prepare a fight for that session, or "Use in this session" on one prepared earlier. A fight's page leads back to its session.
- **One list of encounters**, the same under Campaign and Live, each saying which session it belongs to, with a delete you can undo.
- **"Quick initiative"** (was "Initiative") is one quick fight per campaign, with "Clear all"; it no longer makes doubles.
- **The encounter builder keeps you on its page** after "Prepare this encounter", with the other ideas still there.

## 1.1.18

Saving that can be trusted: the fifth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 5). It matters most when the GM app is open in two places at once, a browser beside the desktop app or a tablet beside the computer, and when the app can't be reached for a moment. Nothing in your worlds changes.

**Two windows**

- **A page saves only what you changed in it.** A word typed in an older window no longer puts back a recap, a plan or a fight that another window changed meanwhile. A session's prep, and an adventure's plan, are saved part by part, so two windows can each write their own part.
- **When two windows change the same thing, neither is lost without a word.** The second save is held, and the page says "Also changed in another window. Yours isn't saved yet." with **Keep mine** (save yours over it) and **Take theirs** (show the other window's version here). This covers sessions, adventures, scenes, quests, the campaign's details, fights, handouts, notes, faction plans, random tables and Bastions.
- **What another window changed comes in by itself** when your own next save is answered, for the parts you haven't touched.
- **A fight open in two windows**: a note typed in the window that still showed "Not started" no longer puts the fight back to the start with its initiative gone. The tracker reads the fight again when its window comes back to the front.
- **A record changed in two windows** now offers Keep mine and Take theirs beside Done, where it used to tell you to reload (which lost what you had typed). Keep mine keeps the other version in the record's History; Take theirs copies your text to the clipboard first.
- **Hit points changed on the GM's sheet and a player's phone in the same moment**: the sheet says so under the bar, "Changed elsewhere as well: now 10.", on both screens.

**When the app can't be reached**

- **A save that can't reach the app is tried again every few seconds**, saying "Not saved: can't reach the app. Trying again…" in place of "Save failed: Failed to fetch". It goes through as soon as the app is back.
- **Leaving a page while a change isn't saved asks first.**
- **Typing as soon as a page opens is kept.** The first words typed into a long text, before its full editor has loaded, were lost when the editor appeared; now the editor takes them over and you carry on typing.
- **A page that can't be loaded says why**, instead of "Loading…" for ever: "Can't reach the app." (and loads by itself once it can), or, for a session, adventure, record, fight or map that doesn't exist, "This session isn't in this library." with the way back.

## 1.1.17

The table: the fourth release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 4). Letting the players in is now in plain sight, and the app says so when they cannot see what you give them. Nothing in your worlds changes.

**Opening the table**

- **The top bar always shows the table**: "Table closed" or "Table open". Click it to open the table, or to see the players' address and its QR code, copy the address, or close the table. On narrow windows it is an icon.
- **Closing the table asks first**: "Players' phones stop working until you open it again."
- **The Live page lets players in too.** Before a session, the "No live session" card says whether the table is open, with a button to open it. During a session the same table button sits beside Prep notes.
- **Ending a session can close the table in the same step**: tick "Close the table too" in the End session dialog.
- **The table display's "(open the table first)" is now an "Open the table" button.**
- **Campaign's sidebar has "Players' handbook and links"** under For players, going straight to the players' handbook card.
- The Live tab's dot now comes and goes as soon as a session starts or ends.

**When the table is closed**

- **Giving a handout, revealing something on the Live page, or showing players a quest or a recap while the table is closed now says so** where you pressed it: "The table is closed, so no player can see this yet", with Open the table. The notice goes once the table opens.

**A character's link**

- **Each character's link is in the For the GM band above their sheet**, no longer on the sheet's ninth tab. **Copy link copies the whole address**, where it copied only "/player/me/…", and says "Link copied"; **QR** shows a code to scan. "New code" stays on the GM only tab.
- **The campaign overview lists every character's link** in a "Players' links" card under the handbook card.

**On a player's phone**

- **The phone says when it has lost the table**: "Lost the table. Your GM may have closed it, or your wifi dropped. Trying again…", and greys out Damage, Heal and rolls until it is back.
- **A change it could not save is kept** ("Not saved yet. It's sent when the table is back.") **and sent when the table returns.** A roll that fails says why, where it used to say "Failed to fetch".

## 1.1.16

Keeping: the third release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 3). What you make is kept by a button you can see, and is no longer lost without a word. Nothing in your worlds changes.

**Leaving with work not kept**

- **Following a link while a map or battle map has changes not kept now asks**: Keep, then leave; Leave without keeping; or Stay. Closing or reloading the window brings the browser's own question. (The browser's Back button is not caught; for that, the work waits on the device, below.)

**The world map maker**

- **The keep button is at the top of the page**, with a word saying where the map stands: "Not kept yet", "Kept" or "Changed since it was kept". It reads "Keep in the Atlas" on a new map and "Keep changes in the Atlas" on one already there, with "Open it in the Atlas" beside it once kept.
- **What the maker says back** ("That is the sea…") now appears just above the sheet, where you are working, not at the foot of a card off the screen.
- **Changes to a kept map wait on this device** if you leave another way, and are offered back the next time you open the map: "Keep them in the Atlas" or "Throw them away".
- **Starting another map is plain.** After keeping, "Draw a world map" starts afresh; with a drawing not yet kept you are asked whether to go on with it. "Begin with" on a kept map asks whether to start a new map or replace the kept one. A map still called "The World", or named like another map, is asked for a name of its own.
- **After keeping, the maker says which places have no record and so no pin**, and offers to make them. Making records now asks first, saying how many and where they go.
- The card "Another world" is now "A new world: its shape", second in the column.

**The battle map maker**

- **The keep button and where the battle map stands are at the top**, above the drawing: "Keep this battle map" on a place's own page, "Keep it as a record" under Atlas → Battle maps. The card at the foot is now "Export and share".
- **A battle map not kept is offered back** when you return to it in the same window: "Keep it" or "Discard it".
- **On a place with no battle map kept, your first change by hand keeps it**, and from then on what you change by hand saves itself. The hand tools say "Saving…" or "Kept" beside Done.
- **On a laptop screen (1024 pixels and wider) the choices sit beside the drawing**, and "Draw another" brings the new drawing into view.
- **"Open the map" is a button** right after "Draw the Atlas map again", with a line saying the battle map is a map in the Atlas.
- **When a battle map has changed since its Atlas map was drawn** (by hand, or a place renamed), the page says so, with "Draw it again". Maps made before this version are not checked.

**Forms**

- **The stat block form, and the form for your own items and spells, ask before throwing away what you typed** on Escape, a click beside them, the X or Cancel: "Keep editing" is the answer already chosen. The template editor and your own calendar ask the same on Escape or a click beside them.
- **Removing a stat block asks first**, and says when the worldbook's own stat block will come back.
- **Fixed:** in the app's questions, the safe answer now has the focus as it was meant to; Enter could have chosen the other.

## 1.1.15

Ways in: the second release from the review of the app's screens ([UX_REVIEW.md](UX_REVIEW.md), step 2). Every maker now has more than one door, in the places a GM looks first. Nothing in your worlds changes, but **some pages have moved**: see "Moved" below.

**Moved**

- **"Your Books" is now "Creatures and Items", under Live → Reference**, where stat blocks are needed in play. Its pages are the same.
- **The generators are under Live → "Make it up"**: Names (was Name Generator), People and Shops (was "People, Shops and Places"), and Random Tables, moved there from Live → Reference.
- **The battle map maker is under the Atlas**, on a page of its own, **Atlas → Battle maps**. It was the third tab of the generators; that tab, and any old link to it, now lead there.
- Characters keeps Party and Characters, Make a Character and NPC Quick Reference.

**Battle maps**

- **The app now says "battle map"** for what it called a plan of a place: on the page, in the maker, in its messages and in the guide. Search and Help also find it under "plan", "floor plan" or "dungeon map".
- **A town's, building's or dungeon's record has "Draw a battle map"** beside Edit ("Battle map" once one is kept), and first in its More menu. The record's Battle map panel has a proper "Open the battle map" button.
- **In the maker, what to draw ("A battle map of a…") and "Draw another" are just above the drawing**, on the first screen.
- **A running session's Map tab has "New battle map".**

**The Atlas**

- **The Atlas sidebar has "Make a map":** Draw a world map, Add a map picture and Battle maps. The full-screen map's sidebar has the same three, above "Manage maps".
- **With no maps, the Atlas offers "Draw a world map", "Add a map picture" and the Oros worldbook**, where it said "Open the Atlas" to a GM already in it. Getting started's map step now goes to the Atlas tab.
- **The page where maps are managed is called "Manage maps" everywhere** (it was also "World Atlas" and "The Atlas"). Its New map form starts with "No picture yet? Draw a world map".
- **A place's record has "Show on the map"**, which opens the map on its pin, or "Put it on the map" when it has none yet. **A person's record has "Show on the map"** too, going to the place they live in.

**New and search**

- **The "+ New" menu starts with what you make for the table:** Session, Encounter, Character, Quest, Handout and Note (all but Note need a campaign, and say so when there is none), then Maps: Draw a world map, Add a map picture, Battle map. The record types follow under "Records for the Codex".
- **Search (Ctrl+K) finds the app's own pages and tools**, first, under "Go to", each with the part of the app it is in. Type "dice", "backup", "settings", "version", "world map", "battle map", "handout" or "QR" and the page itself is offered.
- **A town's exact name puts that town first** in search, and a place or person comes before a rule that only mentions it.
- **Help's search knows "battle map"**, puts the how-to guides before the release notes, and when nothing matches points to the nearest guide.

**Finding your place**

- **The sidebar shows where you are** inside a session, an adventure, a fight, a map or a record, where nothing was lit before. A session's page has links back to the campaign and to Sessions.

## 1.1.14

The first release from the review of the app's screens and workflows ([UX_REVIEW.md](UX_REVIEW.md)): its plain faults, things that were simply wrong. Nothing in your worlds changes. Nothing has moved either; that comes in the next releases.

**Before a session**

- **Fixed: "Plan your first session" went nowhere.** The step in Getting started now opens Campaign → Sessions. An address the app has no page for now says "This page isn't in the app" and offers the way back, where it silently went to the front page.
- **Fixed: "Prepare next session" pressed twice in a slow moment made two sessions.** It now locks while it works, and pressing it again gives the session it just made. One side to this: pressed again within fifteen seconds of last changing the newest planned session, it opens that session rather than making another.
- **Search shows an adventure's and a session's text as sentences**, no longer as stored data with braces and quotes. Each library is searched afresh once, the first time this version opens it.
- **Search no longer gets in the way.** Opened with the mouse, Enter opens the record and search stays closed; it used to open again, empty, over the record. Ctrl+K while writing only starts a link; it no longer opens search on top of the editor as well.
- **Fixed: the top bar's Search box and "+ New" printed over each other** on laptop screens 1280 pixels wide and narrower, worse with the table open. The box now shows as much as it has room for. On a phone the settings gear stays on the screen; change the theme in Settings there.
- **Changing the campaign in the top bar says so** ("Now in …"). From a session, adventure, fight or the live page of the old campaign, you are taken to the new campaign's overview, where the old page stayed on the screen.
- **A link opens its page at the top**, where it opened scrolled as far down as the page you left.
- **Fixed: one screen that failed to load made every other screen show the same error.** A screen that could not be loaded now says so in plain words ("The app may have been closed or restarted") and offers **Reload the window**.
- **A roll on a random table reads as text**: bold where it should be, and each person and place by name, as a link.
- **Fixed: a new Bastion showed "undefined with undefined" in red.**

**At the table**

- **Fixed: "Roll missing", or a creature added mid-fight, handed the turn to someone else.** A creature added during a fight without initiative now rolls it at once and takes its place in the order.
- **Fixed: a note saved with Ctrl+Enter carried its linked record over to the next note.** The live page's note panel is now called "Note what happened".
- **Fixed: pins you showed to players vanished from their map when a session went live**, unless each pin's record had been revealed too; pins with no record never showed during play. They stay now. In the map's own explorer you are told when players see only a pin's name, and can reveal its record from there.
- **Fixed: the second screen's title card showed today's real date**, not the campaign's.
- **The players' handbook on a campaign's own address works as it should:** the top bar marks the right part, the side menus for Records, Campaign and My Character are there, and the map has its legend and buttons again.
- **Fixed: "My Character" took the campaign's code for a character's**, and "Try another code" came back to the same. It now asks for the character's code, or opens the character the device remembers.
- **A player who types only the table's address lands in the handbook**, where they saw a GM screen stuck on "Loading". After opening the table you are pointed to the address and QR code in The players' handbook card.
- **In a fight, the players' turn order stays as the player left it.** It opens again only when a fight starts or their turn comes, and on a phone it starts as one line.
- **A place opened on the players' map no longer says "You know of this, but little more."** above what the party does know.

**After a session**

- **The recap draft holds only what players may read.** World changes still to review, the encounter rolls of a journey, the tracker's round-by-round lines and notes meant for you stay out of it; they are beside it in a card "For you, not published". Each fight is one line with its rounds, without anyone hidden from players. A session with nothing logged gives an empty draft.
- **Review changes names the town**, not its filing number, and lists each change once. A change sent to Canon Review shows a link there, where its button could be pressed again and again.
- **Small words:** "Saved" where it said "No changes"; no "Who was there" on a session not yet played; "1 session" and "1 thing".

**Maps and battle maps**

- **Fixed: drawing a region or a route in Manage maps over an existing region opened that region's record and lost the drawing.** Placing a label there did the same.
- **A map just kept, added or deleted shows in the Atlas's side list at once**, not only after leaving the Atlas.
- **Fixed: in Manage maps the Label box kept the last pin's name**, and gave it to the pin chosen next.
- **"Replace image" with a larger or smaller picture of the same map moves every pin, outline, road and the party's trail to fit**, and says so. A picture of another shape asks first, because the pins will stay where they were.
- **"Show on the map" on a session and "Map" on a realm open the right map**, at the party's place, where they opened Manage maps on another map.
- **"Remove the outline of …?"**, where the question said "outline-solid".
- **Fixed: printing a plan gave a blank sheet.** **Take it away** has **Print**: "The plan", or "The plan and its key". Ctrl+P prints your copy with its key, and the players' copy without one.
- **Fixed: an inn kept from Generators warned at once that its key and its text differ**, and the button offered took out three guest rooms. "Take the places from the text" now says what it will change before it does it, and offers the way back after.
- **Fixed: a change made by hand just before leaving a plan was lost.** It is saved as you leave.
- **Joined plans open at their top**, with **Up to …** and **Down to …** in the plan's header.
- **Ctrl+Z and Ctrl+Shift+Z work in the hand editor whatever was clicked last**, and say what they did.
- **Fixed: barrels on a plan changed between two and three** whenever anything else on it was changed.

**Characters, your books and the Library**

- **Fixed: the character builder said "6 of 6 placed" with every score at 8.** A new character starts with no scores placed, and the step is done when each score of the standard array is used once.
- **"Suggest" always gives a name.** For a species with no list of names it uses a general one, and says so.
- **On the Combat tab a weapon takes one line on a wide screen**, with its remove cross beside it.
- **Saving your own item or spell with no name says "Give it a name."** under the name, and the message goes when you type one.
- **An item's Treasure panel names people and places**, as links, where it showed record numbers.
- **Backups made before a worldbook was updated say so**, where they claimed to come from an update of the app, without the pictures. Backups from app updates no longer push them out.
- **Templates no longer marks the Oros worldbook's record types as yours**; they say "Oros".

How it was checked: each fix in a running copy of the app by the one who made it, with tests added where the server or shared code changed (18 new); then all of them together in one copy. Not checked by a person: any of it on a Mac, in Safari or on a real phone.

## 1.1.13

Housekeeping for the app that updates itself. Nothing in your worlds changes, and nothing looks different.

- **Fixed: on Windows, an update left the last version's files in the app's folder.** "Update and restart" on Windows writes the new version's files over the old and removes nothing, so files a newer version no longer has stayed where they were: 72 of them, 3.6 MB, after the update from 1.0.0 to 1.1.12. The app now carries a list of its own files, and when it starts it removes any others from its own folders. Your data folder is elsewhere and is never touched by this. On macOS and Linux an update already replaced the app whole, so nothing was left and nothing changes.
- **Fixed: a handbook published from such an app carried the old files too.** **Publish for Players** and the handbook as a zip took every file in the handbook's folder, and named each for players' devices to keep for reading offline: about a megabyte more for every update the app had made of itself on Windows, of scripts no page used. Only this version's files are published now, even where the app cannot remove the old ones (an app installed for all users of a PC, whose folder it may not change). **If you publish from Windows: publish once more after this update.** The old files then leave the published handbook.
- **Fixed: the library would not open if a version from before 0.6.5 had been installed on Windows and never removed.** Those versions kept the database's driver in another place, and a newer version found the old one first and could not use it: the app started without a library. The old driver now goes with the other old files, before the library is opened.
- **The app says what it found.** **Settings → Help and bug reports → Copy details for a bug report** has a line for the app's own files: how many there are, and whether any were removed, could not be removed, or are missing.
- How it was checked: on Linux, by writing this version's files over those of the released 1.0.0 and 0.6.0 as the Windows installer does, and starting the app on the result. On Windows and macOS, the build of this version leaves one stray file in the installed app's folder and the app must remove it when it starts; it does. An installed older version updating itself on a Windows PC has not been tried.

## 1.1.12

What the owner saw on first looking the map of Oros over, on a phone, put right.

- **Ice is drawn as ice.** It was a net of crack lines, which read as stray lines and not as ice. It is now a pale sheet, soft at its edge, with a few drifts lying on it: low mounds drawn in dots, twenty new engravings from an eighteenth-century map of Bohemia. No lines are drawn across it. Any map with ice on it is drawn so from now on.
- **A canyon that narrows is drawn as one.** A chasm's wall is now as tall at each place as the chasm is wide there, where one height served the whole of a chasm. Paint one with a large brush and finish it with a small one: it has a tall wall where it is broad and ends in a dark crack. The wall is hatched by strokes hanging from its lip, no two alike, where it was a ruled pattern.
- **Fixed: a striped patch in small bays.** Since 1.1.10, a cliff's hatched face filled any narrow inlet or small water among mountains from side to side. A face is now drawn only where there is open water below the shore.
- **Fixed: chasms smeared, and the sea blurred, on a phone.** Chasms and the wavering lines of the sea were drawn by bending a clean shape through a filter, which Safari on a phone draws coarsely once the sheet is drawn larger: a chasm came out as a grey smear. Both are now drawn directly, as lines. This was reproduced only from a screenshot, and is not yet confirmed on a phone.
- **Fixed: small red loops along the lines between regions.** A square or two of one region lying inside another was ringed by a border of its own. Such squares now go to the region about them. The map of Oros had fifty-two of these loops.
- **On Oros: the Rift is one canyon**, broad at the edge of the sheet and narrowing by turns to a crack where it ends. The second, lesser chasm in the ice beside it, which read as another rift, is gone.
- **On Oros: Ashvale is a chief city.** It stands on the north lip of the Rift, and the north-west of Kaelmar is its region, bounded as the painted map draws its red line from the Rift southward. Kaelholm's region is the rest. Ashvale's region is called "Ashvale and the Rift" in the list, after the part of the archive it is filed under, and is tied to no record.
- A map you kept is the same map: its ice, chasms, sea and borders are drawn the new way the next time it is shown. A copy of the old map of Oros that you kept is not changed; **Start from the map of Oros** gives the new one.
- Not checked by a person: whether the ice and the Rift now read right to your eye; any of it on an iPhone or iPad.

## 1.1.11

- **The sheet drawn larger.** Beside Undo and Clear are three buttons: smaller, the size (click it for the whole sheet), and larger, up to four times. Drawn larger, the sheet stays sharp, and every tool works on it as before. Move over it with the wheel, with its bars, or with the arrow keys when the frame has the keyboard; **Ctrl and the wheel** draw it nearer or farther about the pointer.
- **A hand to move the sheet.** The fourth button is a hand: while it is on, a drag anywhere moves the sheet and nothing on it is picked or changed. Without it, Select moves the sheet when you drag bare paper. Choosing a tool puts the hand down.
- **Found for you.** With the sheet drawn larger, a thing chosen in the list beside it, or reached with Tab, is brought into view.
- **Draw a part again.** A new card under The sheet. Choose the whole map or one region, then:
  - **Other places for the towns**: each lesser town is found another place by chance, in its own region, on the land as it is now. Its name, its engraving and its record go with it. On the whole map you can have **the chief cities too**, each on its own land, with their regions and the regions' names following them. You can **leave those tied to a record** where they are.
  - **Other names**, in a manner you choose: the towns and the region, each named to suit where it stands; on the whole map the lands and the sea too. Anything tied to one of your records keeps its record's name.
  - Nothing else on the map is touched, and Undo takes either back. Until now, once a map was changed by hand the app would try nothing on it again.
- Painting with the sheet at four times took about a quarter longer to show than with the whole sheet in view (1.1 to 1.5 seconds against 0.9 to 1.2, in a test browser).
- Not checked by a person: any of it with a finger or a pen (a finger was only imitated); pinching to draw the sheet larger does not work on the sheet itself.

## 1.1.10

- **Cliffs.** Where mountains come down to the sea the shore is now a cliff: below it, on the side that looks south or west, its face is drawn, lit and hatched down its fall, with a line where it meets the water. A fifteenth brush, **A cliff**, makes any shore one; **Lowland** takes a cliff away.
- **Rocks off the shore.** Small rocks stand in the water, thick under a cliff and here and there off any other shore, each an engraving of a rock with the water at its foot. They are put by chance from the map's own number, so the same map always has the same rocks, and none stands under a name.
- **The sea is drawn by a hand.** The ruled lines of the water waver a little, and the two pale lines that follow every shore are broken here and there. Only on a sheet drawn with the engravings.
- **A canyon is as deep as it is wide.** Every chasm had a wall of one depth, so that a narrow crack was drawn as a pit and the Rift no deeper than a crack. The wall is now measured from the chasm's own width, each chasm by itself, and its near lip catches the light.
- **On Oros:** cliffs under the mountains on both shores of the Black Tides and down the west of Aetheris, rocks off them, and the Rift a quarter deeper than it was.
- **Your maps change with it.** A map is drawn afresh from what was kept each time it is shown, so a map kept before this version has the cliffs and rocks too, where its mountains meet its sea. Nothing on it moves: its cities, names, ships and landmarks stay where they were.
- Not checked by a person: the look of any of it other than in pictures of Oros and of one made world; and the wavering of the sea in the desktop app on a Mac (it is drawn by the system's own browser there, which was not tried).

## 1.1.9

- **Three brushes more**, among those that say what lies on the ground. **Ice** freezes land into a sheet broken in plates, each crack dark with a pale line beside it; mountains painted on it stand in it. **Ruined ground** lays land waste: ruins, dead trees, stones and the pits of old blows, thinly. **Farmland** tills it: hedged fields, vineyards and farmhouses. Each takes the place of whatever lay there, and **Open ground** clears them.
- **Open country is no longer bare paper.** On a world the app makes, the ground about each town has its fields and a farmhouse or two, as far out as the town is large, and the open ground beyond has a lone tree or a low rise here and there. A map you paint by hand on a bare land has only what you paint.
- **Twenty-four engravings more**: hedged fields, vineyards and tilled hills, from the same map of Lower Austria as the towns.
- **The far north of Oros is ice.** It was a wall of mountains from the Rift to the sea, which was my mistake in laying Oros out. It is now a sheet of cracked ice, as on the painted map, with its peaks in the north-west. The Hollow Marches, the Bloodmarked Fields and the Veil's marches are ruined ground.
- **Fixed: a wall drawn with the pen (1.1.8) made the whole sheet fail to draw.** One mark in the drawing said the same thing twice, which a browser refuses. Every kind of sheet is now tested for it, and the browser test draws a wall and checks the sheet is still a picture.
- A town standing on ice counts as in the cold north for its name and its record's terrain, wherever on the sheet the ice is.
- Not checked by a person: whether the ice reads as ice to your eye, and the pits as pits (they were judged in pictures of Oros and of one made world).

## 1.1.8

- **A pen.** A fifth tool over the sheet, **Draw**, lays a line point by point: **a river**, **a road** (ruled firm), **a track** (dotted), **a sea way** (dotted pale on the water) or **a wall** (heavy, broken by its towers). Click along it; a double click, or **Finish the line**, ends it; **Take back a point** and **Leave it** undo as you go. Until now rivers and roads found their own way and could not be drawn.
- **Bend it afterwards.** With **Select**, a line is picked like anything else: drag it to move it, drag one of its points to bend it, change what kind of line it is, or take it away. From the keyboard: Tab to a line, Enter to pick it, the arrow keys to move it; Tab to one of its points, the arrow keys to move the point, Delete to take it out. **Remove** takes a line with a click.
- **What the map finds for itself.** Under Draw: **The map finds rivers of its own** and **The map finds roads of its own**. Untick one and the map has only those you have drawn. **Make them mine** turns the ones it found into lines of yours, to bend or take away one by one.
- **Routes in the Atlas.** Each road, track and sea way you have drawn becomes a route on the Atlas map when the map is kept there (for you only until you show it), so it has its length, and its days of travel once the map has a scale.
- **Oros has its one way.** The dotted way of the painted map is on the map of Oros: from the Rift across Kaelmar, over the Black Tides, and into the Hollow Marches. It is all the roads that map has, as on the painted one.
- **A region drawn closer always has its chief city on its sheet**, also where the region is larger than the sheet (in 1.1.7 it could be left off, and the part was then tied to nothing in the Atlas). A part now says what it is a sheet of, so the pin that opens it is the right one whatever is on it.
- Not checked by a person: drawing with a pen or a finger (it was tried with a mouse and the keyboard); a GM using it.

## 1.1.7

The world map is now the way down into the rest of a world.

- **Records made from the map.** **Make records of what has none** (beside Make it a map in the Atlas) turns every region, city and named landmark that is not yet one of your records into one: called what the map calls it, for you only until you show it, a city kept under its region's record. Each has a **Terrain** from the ground it is on (coast, mountains, forest, marsh, barrens, frozen, plains), which is what encounter tables and treasure by region read. On a map kept in the Atlas their pins are put on it at once.
- **A town's plan from the map.** Pick a city or a town and **Its plan** opens a plan of it. If it has none yet, one is laid out to suit where the town stands: a chief city (or a town drawn large) is a city in districts and a town drawn small a village; it has a harbour on a shore and a river where one runs by; it is walled if it is a chief city, large, or among mountains; and it has woods about it in a wood and fields on open ground. A town that is not yet a record is made one first.
- **A part drawn closer.** Pick a region or a city and **Draw it closer**, two, three, four or six times: that part becomes a sheet of its own. Its shores, mountains and woods are the larger map's, seen nearer and with more in them; its cities, landmarks and great places are where they were; the larger map's rivers, roads and borders are laid on it as they ran; and the regions about it are lettered at its edges. It is then a map like any other, to paint, add to and keep. Kept in the Atlas it is filed under the map it is a part of, takes its scale from that map's, and the region's pin on the larger map opens it. The button at the top of the page goes back to the larger map, as you left it.
- **Lines laid on a map.** A sheet drawn closer carries rivers, roads, tracks, sea ways and borders as lines through their points. (Drawing them yourself is the next step.)
- Not checked by a person: a GM using any of it; a part drawn closer of a part drawn closer more than once (it is tested once, to the closest a sheet is drawn, eight times).

## 1.1.6

- **Great places.** Eight places can now be drawn as themselves, each a single picture as large as it is on the painted map of Oros, where every other engraving is one of many of its kind: **a walled city about an arena**, **a city of masks over the water**, **a harbour city with its light and its pier**, **a town in ruins**, **a citadel on a floating rock**, **a gate of light on its hill**, **spires under a storm**, and **a city in the boughs of a great tree**. Pick a chief city or a town and they are in a row of their own, **Or as a great place**, under the engravings. Under **Add**, **A great place** (among the Wonders) puts one down as a landmark. None is ever given by chance.
- **Where they are from.** Each is lifted from the painted map of Oros and its wash turned to the engravings' brown, so that it stands among them as one of them. The harbour city carries its name on a plate across its middle, as the painter wrote it.
- **Oros's chief cities are themselves.** On the map of Oros, Varkhaal is the walled city about its arena, Noctis the city of masks, Kaelholm the harbour, Hollow Refuge the ruined town, the Empyrean Spire the citadel in the air, Zepharyos the spires under their storm, and the Rootspire the city in its great tree, each where the painted map has it and as large. The Luminara Gate is the gate of light.
- **A size for every city.** A picked city or town has a **Size**: Small, Medium or Large. A chief city at its middle size is a third larger than it was, so that the mountains no longer outweigh it; drawn Large, an engraved city has its quarters about it, two lesser towns before its walls. A map you kept draws its chief cities at the new size the next time it is drawn.
- Not checked by a person: whether the great places read as part of the same sheet to your eye (they were judged beside the engravings in pictures of the whole map and of its parts); a picture 4,000 pixels across, where the great places are a little softer than the lettering.

## 1.1.5

- **Names that suit the place.** A new world's towns, regions and lands are named from lists of some 900 town names and 480 region names, each to suit where the thing stands: a harbour's name on the shore, a pass's in the mountains, a wood's in a wood, and no region called a coast or a range that is not one. No two names on a sheet begin alike. **The names it makes up**, under Another world, can tilt them all one way: Grim, Gothic, Elven, Dwarven, Orcish, Of the desert, Ancient, Arcane, Holy, Of the deep places, Otherworldly, Strange. A map you kept before keeps its names.
- **Suggest a name for a plan.** Drawing a plan for no record, **Suggest** beside its name offers one to suit what it is a plan of: a cave, a mine, a temple, a keep, a port, an inn ("The Grinning Fox"). Ask again for another.
- **World maps are drawn with engravings.** The mountains, hills, woods, single trees, scrub, cities, towns, reeds, ships and the compass of a world map are now small engravings cut from maps of the sixteenth to eighteenth centuries, where before they were lines drawn by the app. A wood is clumps of forest where it is thick and single trees at its edges. Each hides what stands behind it, and they are put on from the north down, so ranges and forests overlap as on an old sheet. Every kind of landmark is an engraving too, or is put together of several: none of the app's earlier drawings is left on a sheet. The tones of the land and the age of the paper are laid over the print, and the red lines between regions over that. This is every world map, yours as well as Oros: the map is the same and its picture is new.
- **Some four hundred of them, and yours to choose.** There are 411 engravings: 28 mountains, 15 ranges, 46 hills, 23 cities, 38 towns, 31 single trees, and so on. Left alone, each thing takes one by its place, so no two neighbours need be alike. Pick a city, a town or a landmark and the bar above the sheet shows **Drawn as**: every engraving of its kind, to click. The same row is under **Add**, to choose before a thing is put down.
- **The country, a piece at a time.** Beside the brushes, which grow woods and raise ranges, **Add** now puts down a single **mountain**, **range**, **hill**, **wood**, **pine wood**, **grove**, **tree** or **ship** where you click, each in the engraving you choose, to be moved, sized and taken away like any landmark. A sheet takes 200 landmarks (it was 80).
- **Kinds sorted by what they are.** Under Add, the thirty kinds are in groups: the land, woods and trees, dwellings, strongholds, sacred and old places, wonders, the sea.
- **A great tree is an etching of one,** three times the breadth of a castle, with the wood under its boughs: the Beggar's Oak or the Tutbury Wych Elm, from a book of 1826.
- **No city is drawn on another.** Cities and towns put close together are moved apart on the sheet until none lies on another or on a landmark (a chief city least), and drawn a little smaller if there is still no room. Where you put them is unchanged.
- **Begin with** is over the sheet: **A world made for you**, **A bare land, by hand**, or **The map of Oros**. Whichever you begin with, every part can be changed by hand.
- The engravings are from eight of K. M. Alexander's sets of historical map brushes, which are in the public domain (CC0), and the two great trees from J. G. Strutt's _Sylva Britannica_, in the public domain by age. They are part of the app, work offline, and are carried inside any picture or drawing you take away; what you draw is still yours to use as you like.
- The map of Oros has no great tree in Kaelmar now: the painted sheet has one, in Aetheris.
- **Names on the sheet, or off it.** Pick a city or a landmark and untick **Its name on the sheet** to keep it on the map without lettering it; under the lists of towns and landmarks, **All of them** and **None** do it for every one. The map of Oros now letters only what the painted sheet letters.
- **A name alone can be turned** to run along what it names, a quarter turn at most either way, and is now in capitals. The Rift's runs along the Rift.
- The Rift and other chasms have broken rock for walls; a pool shut within the land is grey and ruled, not the black of the sea; marsh is reeds scattered, not rows; the land fades into the paper toward the frame.
- **The map of Oros is closer to the painted one.** It was compared with the painted sheet, place by place, and worked over: the Rift is now a canyon across the north-west of Kaelmar, with the crack that runs on from it; the Ash Barrens are stippled; the fens of the south-west have their reeds and their two lakes; Kaelmar's eastern forest is pine and the Verdant Rebirth is broad-leaved; the mountains are smaller and stand in ranges; the lettering is smaller and back where the painted sheet has it.
- **Four more brushes.** **Pines** beside **Woods** (which are now always broad-leaved), **Marsh** (reeds and standing water), **Barrens** (a stipple, for ash, sand or stone) and **A chasm**, which opens a canyon or a crack in the land. Lowland closes a chasm; Open ground clears marsh and barrens as it clears woods.
- **Drawn fine.** A choice under **The sheet**: mountains and lesser towns smaller and the lettering smaller, for a sheet that shows a great deal of country. It moves nothing.
- **A name alone.** A new kind of landmark that is lettering with nothing drawn, for what you paint: a range, a wood, a waste, a chasm, a lake.
- **Small names find room.** The names of lesser towns and landmarks are written beneath them where there is room, and otherwise beside or above, so that they lie on one another far less.
- **A margin.** The map stops at its frame, as on a printed sheet.
- On a map cleared and built by hand, rivers wander and run only to seas and lakes that are on the sheet.
- Maps you drew are the same maps, drawn with the engravings like any other. A wood you painted in the north may now be broad-leaved where it was pine: paint it with Pines to have them back.

## 1.1.4

- **The world map page opens on Oros.** The world that comes with the app is drawn there by the maker's own means: its two lands and the sea between them, its regions, its 32 cities and towns and its landmarks, each where the Atlas map has it. It is a map like any other, so every part of it can be moved, painted over, renamed or taken away. If you were drawing a map of your own, the page still opens on that.
- **Pick a thing to work on it.** Click any city, landmark or piece of lettering on the sheet: its name, its record, and (for a landmark) what it is and how large, are in the bar above the sheet, with **Take it away**. Drag it to move it. Nothing is marked on the sheet until the pointer is over it.
- **Everything on the map, one line each.** Beside the sheet, **Towns**, **Regions**, **Landmarks** and **Lands** list what is on the map: type in a line to rename, or click the cross to take away. This replaces the long folded lists.
- **Four tools:** **Select**, **Paint** (which then offers its brushes), **Add** and **Remove**.
- **Add more kinds of thing:** a town, **a chief city with its region**, a landmark, a land's name, or the sea's name. A chief city can now be taken away too, and its region goes with it.
- **Clear.** One button takes everything off the map but its land and water: no cities, lettering, landmarks, regions, mountains or woods. Build it up again by hand; Undo brings it all back.
- **Room for more.** A map worked by hand takes 40 lesser towns (it was 14) and far more brush strokes, and stays quick with thousands of them.
- **Start from the map of Oros** at any time, or **make a new world from the choices**.
- **Regions, not realms, on a world map.** The parts of a drawn map that each have a chief city were called "realms". Elsewhere in the app a realm is a world, a continent or a plane, and what goes on those parts of a map are your region records, so the page now says **Regions** throughout: the count, the names, the brush ("A region's ground") and the lines between them. Nothing about a map changes, and maps you kept open as they were.
- **Try the world map maker in a browser** without installing anything, at the project's demonstration site beside the plan generator.

## 1.1.3

- **Landmarks on a world map.** Twenty-two single places to put on a sheet, each drawn as itself: a great tree, an arena, a floating isle, ruins, a tower, a port, a castle, standing stones, a lighthouse, a burning mountain, a battlefield, a rift, a great gate, a tomb, a vault door, a great skeleton, a cathedral, a sunken city, sea stacks, a dead wood, a forge and a lone house. Choose **Add a landmark** over the sheet and click where it should stand, on land or at sea.
- **Named, and yours.** Under **Names → Landmarks**, give each one its name, say which of your records it is, change what it is, or take it away. A landmark that is a record has a pin in the Atlas that opens it.
- **Small, medium or large.** Choose a landmark's size as you put it down, change it afterwards in the list, or make them all one size at once. Small ones are about half the size, for a sheet with many places on it. A sheet takes up to 80.
- **Moved like a city**: drag it with the Move tool, or Tab to it and use the arrow keys. One can also be put down from the list, without a mouse.
- **Richer cities.** Every walled city now has a gatehouse, and a realm's chief city has towers on its wall and a great hall and keep in its midst. Maps you drew before are the same maps, drawn with these cities.
- This is the last of the four steps planned for world maps.

## 1.1.2

- **Change a world map by hand.** Over the sheet on **Draw a world map** there are now tools. **Move** a city or a piece of lettering by dragging it, or Tab to it and use the arrow keys.
- **Paint the world.** With a brush in three sizes: raise **land** from the sea or sink it, raise **mountains** or level them, grow **woods** or clear them, and give ground to **a realm**. Shores, rivers, borders and roads are drawn again to suit.
- **Add a town** where you click, and **take a town away**. A realm's chief city stays on the map; move it instead.
- **Nothing moves that you did not move.** From your first change every city, every piece of lettering and every name stays where it is. The choices at the side are held from then on; **Start again from the choices** gives up what was moved and painted.
- **Undo and Redo** for what is done by hand. A map changed by hand is kept in the Atlas as it was changed, and its pins follow its cities.
- Painting needs a mouse, a pen or a finger; moving, and taking a town away, can be done from the keyboard.

## 1.1.1

- **A world map named from your world.** On **Draw a world map**, under **Names**, call each land, realm, city and the sea what you call it, and say which of your records it is. Naming a part does not move the map.
- **Put a world's records on the map** in one go: choose a world or a continent, and its continents become the lands, its regions the realms and its settlements the cities, each on its own land, and each city in the realm it is kept under where there is room.
- **Pins that open your records.** Made a map in the Atlas, every part that is a record has a pin there. They are for you only until you show them.
- **A drawn map is kept.** Open it in the Atlas and choose **Change this map** to alter its names, its shape or its records, and draw it again in place. Pins, regions and routes you put on it yourself stay.
- Maps drawn in 1.1.0 by number are the same maps.

## 1.1.0

- **World maps, drawn.** In the Atlas, **Draw a world map**: choose the shape of the world (two lands and a sea between, one great land, islands, an inner sea, or a coast), how much of it is sea, mountains and woods, and how many realms and towns, and the app draws a sheet in the manner of an old engraving, on parchment.
- **Draw another** until it suits. The same number and choices always give the same map.
- **Take it away** as a picture or a drawing, or **make it a map in the Atlas**, to pin your places on and measure across like any map you bring in.
- Its names are made up for now, and its cities are not records yet. Names from your own world, changing a map by hand, and landmarks to place come in the versions after this.

## 1.0.0

**The beta.** Nothing new to learn in this version: it is the one the features stop at for a while, so that it can be used and its faults found.

- **The upgrade promise.** From this version on, every later version opens your libraries with everything in them, a copy is made before any update changes one, and your backups keep working. It is written out in the Data guide ("The upgrade promise"), with what it does not promise.
- **Tested against real old libraries.** Every release is now checked against libraries made by versions 0.5.0, 0.6.0, 0.9.0 and 0.9.14 of the app, kept as they were left: each must open with its records in it.
- It is a beta: keep backups of your own, and say what goes wrong (**Settings → Help and bug reports → Copy details for a bug report**).

## 0.9.30

- **Creatures, hazards and items in a pack you write.** A rules pack of Markdown files can now hold stat blocks, traps and other hazards, and items, beside its spells and character options. Write a creature much as a book sets it out (its numbers as `Key: value` lines, each trait and action beginning with its name in bold) and import the zip in **Settings → Rules packs**.
- They work like a book's: creatures in Your Books, the encounter tracker and NPC cards, for you only; items in treasure and on character sheets.
- What a stat block works out for itself need not be written: XP, Proficiency Bonus, Initiative, passive Perception, and average Hit Points from dice.
- A file that can't be read is named with what is wrong with it, and the rest of the pack still comes in. The format is in the Rules packs guide.

## 0.9.29

- **A painted style for plans.** Under "How it is drawn", choose **Painted**: the same plan on stone, earth, timber and grass from photographs, with shaded walls, for a picture to play on at a table or in a virtual tabletop. Dungeons, caves, buildings, ships and settlements, on every kind of ground.
- **Furnishings, painted.** Beds with pillows and blankets, tables with stools round them and things left on them, barrels, chests with iron bands, shelves of books, altars with their cloth and candles, tombs, thrones, wells, pools, hearths with a fire in them: each with its shadow on the floor.
- **Dressing.** Torches on the walls and the light they throw, firelight, rugs in the rooms of a house, cracks, damp, moss and cobwebs in a dungeon, stones and puddles in a cave. A town has roofs lit on one side, shadows, chimneys, stalls in its square, boats at its piers, hedged fields under different crops, bushes and stones. Dressing is drawing only: none of it is in the key or in anyone's way, and **Dressing** under "How it is drawn" turns it off.
- The app now offers the ground of the realm above a place's own (a place in a domain of the Ethereal Realm is offered adrift), and reads "among the clouds" as aloft.
- **Ink** is still what a plan is drawn in until you choose otherwise, and is the one to print. Ink plans are exactly as they were.
- The choice is about how a plan is shown, not the plan: its rooms, key and numbers are the same in both, and the picture is the same size.
- The photographs are six small textures from Poly Haven, in the public domain (CC0). They are part of the app and work offline.

## 0.9.28

- **Ships.** A fifth kind of plan: a hull and its decks, with masts, a helm, cabins, a hold and ladders between decks, as a boat, a ship or a great ship. Key it, change it by hand, and take it away as a picture like any other plan.
- **The lie of the land.** Any plan can be on ground that is not ordinary: **overgrown** (growth through everything), **shattered** (a rift across it), **aloft** (an island in the sky), **adrift** (fragments in the mist, with lettered doors that open on rooms not next door), **unearthly** (nothing straight) or **the void** (a black sheet of stars). A ship is at sea, in the sky or among the stars.
- The app offers the ground a record's words suggest: "the Floating City" is drawn aloft, a place in a realm called "The Ethereal Realm" adrift.
- Plans you have already kept are not changed.

## 0.9.27

- **Plans join up.** Under a plan's key, **Joined plans** shows the place it is in, what leads to it and what it leads to, with a link each way.
- **A level below.** **Add a level below** makes the next level down as a plan of its own: tunnels under an inn's cellar, caves under a keep, the third level of a dungeon. Stairs are drawn where the way down is, and each plan says how it is reached from the other.
- **A place inside a place.** Tie a numbered place to a record of its own, or press **Make it one**, and its plan is a click away: the inn in the town, with the town's plan saying which number it is.
- **Way on**, a new kind of entry in the key: where a place leads and how, with a link to that place's plan.
- **Towns and cities in districts.** Each district is named for what stands in it, and you can call it what you like. **A plan of its own** draws a district closer, with the same streets and houses, to key and to change by hand.

## 0.9.26

- **Change a plan by hand.** **Change it by hand**, under the drawing, gives you tools: draw a room, move or resize one, cut a passage a square at a time, rub floor out, put a door (or a secret door, an archway, a portcullis, a window) in a wall, and set down stairs, pillars, altars, chests, beds and the rest. A new room gets a number and a place in the key.
- **Ready-made pieces.** Set down a guard post, a shrine, a row of cells, a crypt, a vault, a great hall and more, whole, turned as you like, and join them up.
- **Keep the rooms you like and redraw the rest.** In a dungeon, mark rooms **Keep**, then **Redraw the rest**: they stay as they are while everything else is laid out again around them. **Furnish it again** sets one room's contents down afresh, to suit the name it has now.
- **Settlements too.** Move, turn, resize, add and remove buildings, and give any house a number and a place in the key.
- **Undo and redo**, and everything works from the keyboard: the arrow keys move over the plan a square at a time, and Enter uses the tool.
- A plan changed by hand is its own drawing from then on, kept as you change it. **Start again** goes back to a plan made afresh.

## 0.9.25

- **A plan's places can be keyed.** Click a number on the plan and say what is there: words to read aloud, and any number of encounters, traps, puzzles, hazards, loot, secrets, clues, people and notes. Add, change and remove them as you like.
- **Suggest** offers an encounter from your books for the party and the place, loot to match its wealth, or a trap, a puzzle or a hazard with a DC to fit.
- An encounter's creatures open their stat blocks in the key, and **Put in the tracker** starts the fight.
- **Rename, add, remove and reorder** a plan's rooms in the key itself. Renaming a room no longer redraws the plan.
- Your copy of the plan marks what is keyed to each room. The key is kept as you write it, and **Write the key into the record** puts all of it into the record's text, for you only.

## 0.9.24

- **Plans of places.** Open a town, a building or a dungeon and choose **Draw a plan**: the app lays it out from what its record says and draws it in ink, with a grid. A settlement gets its streets, houses, walls and water from its population and its land; a building gets the rooms of an inn, a temple or a keep, storey by storey; a dungeon or a cave gets the rooms its text names, numbered in the same order.
- **Draw another** until you like it, then **Keep this plan**: it is the same every time you come back.
- **Take it away** as a picture with so many pixels to a square, for a virtual tabletop or a mapping tool, in your copy (numbers, secret doors, traps) or the players' (none of them). Or add it to the record's pictures, or make it a map in the Atlas with a hidden pin on each numbered place.
- **Write the key into the record** lists each room with its size and its ways out. Rename a room there and the plan follows.
- A plan for no record yet is under Characters → People, Shops and Places → **Places**.

## 0.9.23

- **A security fix. Please update.** In every earlier version, a web page open in the same browser as the app could send it requests: open your table to the network, or restore a backup of its own making over your world. A site set up for the purpose could also read your records. The app now answers only its own pages at its own address. It is not known to have been used against anyone.
- **Publishing a handbook is sturdier.** A repository you have only just made, with nothing in it, now works. A first publish makes a handful of requests where it made one for every file, and if GitHub asks the app to slow down, it waits and carries on.
- The security policy now says plainly what each part of the app trusts and what it does not.

## 0.9.22

- **Easier to read.** Headings, the chosen option of a few, the main buttons and small labels were a little too faint against the page; they are now clear in both themes. Links inside a sentence are underlined, not marked by colour alone.
- **Usable with the keyboard alone.** The first Tab on any screen offers **Skip to the page**. Text boxes show clearly when they have the focus. A dialog keeps Tab inside it, closes on `Esc` from anywhere in it, and hands the focus back when it closes.
- **Better with a screen reader.** Going to another screen says which screen it is, and the window's title follows. The long-text editors are called by their field's name ("Premise", "Campaign notes") and not just "Text". Buttons that show a word or a number are named by it.
- **Easier to press on a tablet.** The small diamonds on a character sheet have a finger-sized area each.
- **Reduce motion** on your device is respected: nothing slides or fades.

## 0.9.21

- **Help inside the app.** The guides are now part of the app: press **?** for help with the screen you are on, or open **Help** to read and search all of them. They work offline and match the version you have.
- **What's new**, this page, is shown after an update.
- **The desktop app remembers your preferences** (the theme, the folded menu, how you like the editor). It used to forget them each time it was opened.

## 0.9.20

- **Saving stays fast in a large library.** Saving a record took longer the more records a library had; it now takes the same time at 10,000 records as at 10.
- **The Windows and macOS apps build again.** They had not since 0.9.6.
- Every installer is now started and tried automatically before it is published.

## 0.9.19

- **Help and bug reports** (Settings): **Copy details for a bug report** gathers what is needed to fix a problem, with nothing from your world in it. You can read it before sending.
- The app keeps a small log on your computer of what went wrong.
- A screen that breaks now says so, with a way back, instead of going blank.

## 0.9.18

- **Update and restart** (Settings → Updates, in the desktop app): one click installs the new version and opens the app again. Only updates signed by this project are installed.
- Fixed: downloading a backup saved an empty file.
- Fixed: the Linux AppImage showed no pages.

## 0.9.17

- The app checks once a day whether a newer version is out, and says so in the top bar. It sends nothing about you or your worlds, and you can turn the check off.
- A guide to installing: the systems' warnings about an unsigned app, checking a download, and updating.

## 0.9.16

- The world that comes with the app has a name of its own: **Oros**. "The Worldkeeper" is the app.

## 0.9.15

- **Safe updates.** Before a new version changes how a library is stored, it makes a backup; the change happens whole or not at all; and a library that can't be opened gets a page that says what happened and what to do, instead of an app that won't start.

## 0.9.14

- **The GM app on another device**: a tablet at the table, a laptop in another room. Set a password in Settings and open it to your network when you want it.

## 0.9.13

- **Tags** (Library): rename or remove a tag everywhere.
- **Change many records at once**: tick them in a list to tag, move, reveal or archive them together.
- **Merge two records** into one, keeping every link to either.
- **Find and replace** across every record, with a look at each change first.

## 0.9.12

- **Generators**: people with a name, a look and a want, made from the names of your world's own peoples; a shop with its keeper and its stock, for the town you are in; and the day's weather for the campaign.

## 0.9.11

- **Bring your notes**: an Obsidian vault or a folder of Markdown files becomes records, with their links to each other, their tags and their pictures. You see what each note will become before anything is added.

## 0.9.10

- **Combat**: effects that end on the right turn by themselves, counters for limited uses and recharges, one initiative roll for a group, and the experience from a finished fight handed to the party.

## 0.9.9

- **A table display** for a second screen or a TV: the map as the players know it, a handout or a picture, with the turn order and the latest rolls.

## 0.9.8

- **Rolls the whole table sees.** A player rolls from their sheet and everyone sees it; you can roll behind the screen and show a roll when you choose.

## 0.9.7

- **The table hears at once.** What you change shows on the players' phones without reloading, and what they change on their sheets shows on yours.

## 0.9.6

- **The party's progress**: experience or milestones, who was at each session, and levelling a character up step by step.

## 0.9.5

- **Magic items and spells of your own**, usable everywhere the books' are.
- Fixed: the page of an item you had made yourself showed an error.

## 0.9.4

- **A stat block editor**: write a creature's whole stat block, start from one in the books, or describe a hazard.

## 0.9.3

- **Pictures on any record**, each one for you alone or for the players too.
