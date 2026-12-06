# Ten jobs, done as a new GM

Part of [the review of the app's screens and workflows](../UX_REVIEW.md). [Every part](README.md).

**What the reviewer covered.** Done in the running app (seeded library, port 4530, table on 4531), by clicking only from the front page, at 1440x900 with spot checks at 1024x768 and one phone view at 390x844. All ten jobs were walked. Clicks per job (taken / should take): 1. Draw a world map of my own world: 4 clicks to reach the maker (Atlas, the small "Manage maps" link, "Draw a world map", "A world made for you"), then a scroll to find the save button, 5 in all. Wrong turns first: the Atlas map view itself, the New menu, search for "draw a map". Should be 2 (Atlas, "Draw a world map"). 2. Battle map of a tavern: 3 clicks (Characters, "People, Shops and Places", "Places"), then two screens of scrolling and 1 select to change Dungeon to Building. Wrong turns first: Atlas, Manage maps, "New map" (upload only); search for "battle map" and "tavern"; the Live tab. I would have given up here without the owner's hint. Should be 2 (Live or Atlas, "Plan of a place", with Tavern offered first). 3. New town with an innkeeper: 5 clicks (New, Settlement, Create record, "Add an NPC who lives here", Create record). This one works well. Should be 5. 4. One person and where they are on the map: 2 actions to the record (search, Enter), then 4 more to the map by hand (read "Lives in Kaelholm", Atlas, pick the right "The World", type the town). Should be 3 (search, Enter, "Show on the map"). 5. Prepare tonight's session: 2 clicks (Sessions, the session). Should be 1 from the opening page. 6. Start the session and fight three goblins: 2 clicks to go live (Live, "Start session \#1"), then 7 more (New encounter, name it, Create, pick the goblin from the third box, count 3, Add, Add party, Roll missing, Start combat). Should be about 6. 7. Picture handout on the players' phones: 4 clicks (Handouts, New handout, Add a picture, "Give to the players"), then 2 more that nothing points to (Overview, "Open the table"). Should be 4, with the table offered at the moment of giving. 8. Show a town but not its secrets: from the record, 2 clicks plus one tick per section (Player view tab, the switch, 4 to 5 ticks); from Live, a scroll, type the name, then a chip per section. Should be 2 to 3 ("Show players", "all sections that are not GM-only"). 9. Handbook on the internet: 2 clicks to the page (gear, "Publish for Players"), then the GitHub set-up. I did not publish for real (no token), so the publish step itself and its result are untested. 10. Back up everything, version, update: Backups is 2 clicks, "Back up everything" is 4 (it is on another page), the version is 2 clicks and a scroll (gear, Settings, fourth card). Should be 2 each. "Check now" was not pressed (the update check is switched off in this copy). Not covered: the first-run wizard, the character sheet and builder, the place-plan hand editor, the pen tools of the world map maker, the Codex browse lists, the DM Screen, the separate Encounter Tracker page, ending a session and its recap, restoring a backup, and the dark theme. The handout was not opened on the phone beyond its banner, and "Reveal that it exists" was not followed through to the phone. One note for whoever looks at the seeded copy after me: my copy's data now holds a second map called "The World", a town "Fenwick", an NPC "Marta Hollin", one handout and one encounter. Nothing inside the repository was changed, and the server on 4530 is stopped.

Each finding below was checked by a second reviewer in a copy of the app of its own. Where the check corrected a finding, the corrected proposal is the one printed, and what was corrected is said.

## jobs-1. "Give to the players" says nothing when the table is closed, and the only "Open the table" button is in a side panel of the campaign overview

**High** (about a day of work; confirmed by the check).

- **Where:** /campaign/handouts: Campaign, Handouts, New handout, Add a picture, "Give to the players". Then /campaign, right-hand column, "The players' handbook" panel, "Open the table". The same holds for Live, "Start session".
- **What is wrong:** With the table closed I pressed "Give to the players". The button turned into "Take it back" and nothing else happened: no message, no warning. The players' address (port 4531) refused the connection, so no phone could have shown it. A GM at the table believes the picture is out and waits. The switch that makes every player-facing feature work (handouts, turn order, reveals, rolls) is only in the right-hand panel of the campaign overview, at about y=750 of a 900-high window at 1440 wide. The top bar shows a table icon only once the table is already open, so a closed table is invisible everywhere else. Starting a live session does not mention it either.
- **What to do:** As the reviewer's, in this order of value: (1) in Handouts.tsx and LiveTools QuickHandouts, when /api/table says closed, pressing "Give to the players" shows in place: "The table is closed, so no player can see this yet. \[Open the table\]"; (2) show the top-bar table button always: grey "Table closed" opening a small menu with "Open the table", the address and QR; green "Table open" as now; (3) on Live's "No live session" card add a tick "Open the table for the players too" beside "Start session", and put the same table button beside "End session".
- **Code:** client/src/pages/Handouts.tsx:121-137; client/src/components/HandbookAddress.tsx:125-152 (TableIndicator returns null when closed); client/src/pages/Campaign.tsx:316; client/src/pages/LiveTools.tsx:342-349; client/src/components/Layout.tsx:414

## jobs-2. A battle map of a tavern cannot be found from Atlas, Live, New or search, and the maker opens on a dungeon with the kind chooser two screens down

**High** (about a day of work; confirmed by the check).

- **Where:** Wrong turns: Atlas, Manage maps, "New map" (/atlas); Ctrl K "battle map" or "tavern"; Live (/campaign/live); New menu. Real route: Characters, "People, Shops and Places" (/generators), "Places" tab, scroll to "A plan of a", choose Building.
- **What is wrong:** "The party walks into a tavern and a fight starts." As a new GM I tried the Atlas first: "New map" only uploads an image. Search for "battle map" returns lore (The Titan's Fall, Hollow Refuge); the app's own word is "plan", which no GM would type. The Live page has no link to it. The tool is under Characters, in a page titled "Generators", behind a third tab. Once there it shows a dungeon. The choice of what to draw ("A plan of a: Dungeon / Cave / Building...") is a select about 1,500 px down at 1440 wide, below the drawing and the whole room key, because the options column only sits beside the drawing from 1536 px wide. "Tavern or inn" appears only after choosing Building. Without the owner's hint I would have given up after the Atlas and search.
- **What to do:** The reviewer's, plus: make the tab addressable (/generators?tab=places) so the new links can land on it. Then: "Plan of a place" in the Atlas sidebar under Manage, in the New menu under a group "Maps and plans" (with "World map"), and "Battle map" in the Live sidebar under Combat; in the plan maker one row above the drawing "A plan of a \[Tavern or inn / Shop / Temple / Dungeon / Cave / Town / Ship\]" with "Draw another" beside it; rename the sidebar item "People, shops and place plans".
- **Code:** client/src/pages/PlacePlan.tsx:625-628 and 657 (options are order-3 below 2xl); client/src/components/navigation.ts:201 and 213-217; client/src/pages/Generators.tsx:320-350; client/src/components/Layout.tsx:73-137 (New menu)

## jobs-3. During a live session, Handouts, Reveal to players, Dice and Table display sit below a tall, mostly empty pane and are off screen

**High** (about a day of work; confirmed by the check).

- **Where:** /campaign/live with a session started, at 1440x900 and at 1024x768.
- **What is wrong:** At 1440x900 the right-hand column is a Scene / Map / Record pane fixed to the height of the window. With no adventure picked it shows "No scenes to pick" and one chip, about 700 px of blank. The table tools start under it: "Reveal to players" at y≈1030, Handouts at y≈1370. None are visible without scrolling, so a GM who wants to hand over a picture or reveal a town mid-scene sees no control for it. At 1024 wide the page is one column 2,600 px tall and Handouts is the very last thing on it (y≈2595).
- **What to do:** As the reviewer's: add a fourth tab "Table" to the Scene / Map / Record pane holding Reveal to players, Handouts, Dice and Table display; or, smaller, let the pane take its content's height unless the Map tab is showing (Live.tsx:272) and put Reveal and Handouts first under it, open. In one-column layout put the table tools above the session log.
- **Code:** client/src/pages/Live.tsx:272 (h-\[clamp(26rem,calc(100vh-15rem),56rem)\]), 292-303, 373-385; client/src/pages/LiveTools.tsx:342-349

## jobs-4. The Atlas tab still opens on a full-screen map with no way to make a map except a small "Manage maps" link at the bottom of the sidebar

**High** (about an hour of work; confirmed by the check).

- **Where:** Top bar, Atlas (/atlas/explore). Then the "Manage maps" link at the foot of the sidebar (/atlas), "Draw a world map" at top right (/atlas/world-map).
- **What is wrong:** This is the owner's fault 1, still present in the copy I ran. Atlas opens on the last map (the Ethereal Realm) edge to edge. The sidebar lists maps, layers, notes and GM tools; the only way on is a 12 px "Manage maps" link in the bottom-left corner. The New menu has no map entry, and a search for "draw a map" puts five lore records ahead of the help article. "Manage maps" does not sound like "make a map". It took me 4 clicks and three wrong turns.
- **What to do:** Do the S part first: in the Atlas sidebar under the Maps list, two plain buttons, "Draw a world map" (to /atlas/world-map) and "Add a map picture" (to /atlas?new=1, which opens the New map dialog); rename the foot link "Manage maps" to "Maps, pins and regions" (Layout.tsx:461 and navigation.ts:217). Then, as a second step, "World map" in the New menu and a "+ Map" button on the map when the sidebar is collapsed.
- **Code:** client/src/components/navigation.ts:207-219; client/src/components/Layout.tsx:248-253 and 457-468; client/src/pages/Atlas.tsx:149-170

## jobs-5. A person's or a town's record has no link to where it is on the map, and the map's search does not find people

**Medium** (about a day of work; confirmed by the check; the reviewer had it as high).

- **Where:** Search "Hesper", Enter (/e/NPC-378). Then her town (/e/SET-302). Then Atlas, The World, the "Find a place on this map" box.
- **What is wrong:** Finding everything about Hesper Ondry is quick: two actions. "Where is she on the map?" has no answer on her page, nor on her town's page: I counted the links to the Atlas on both and there are none. The "More" menu offers Graph, Duplicate, Stat block, Merge, Export, Archive. I had to read "Lives in Kaelholm", go to the Atlas, pick the right map, and type the town. Typing "Hesper" in the map's own search answers "No place by that name on this map", although the map has a "Who is here (229)" layer. The same gap means a new town (Fenwick) has no "put it on the map" step from its page; that is only in Manage maps, "Unplaced locations".
- **What to do:** As the reviewer's: on a record's header beside Edit, "Show on the map" (to /atlas/explore/\<map\>?place=\<id\>) for a place with a pin, "Put it on the map" for one without, and for a person "Show on the map" going to the pin of the place they live in. Make the map's find box also match people in the "Who is here" layer and go to their town; label it "Find a place or person".
- **Code:** client/src/pages/EntityPage.tsx:170-210 (header actions); client/src/pages/AtlasExplorer.tsx (the find box and the ?place= handling)

## jobs-6. Clicking the Search box, typing and pressing Enter opens the record and then reopens an empty search over it

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Any page: click the "Search…" box in the top bar (not Ctrl K), type "Hesper", press Enter.
- **What is wrong:** The record opens, and at once the search panel is back, empty, with the page dimmed behind it. The GM has to press Esc to read what they just looked up. It happens only when search was opened with the mouse, the way a new user opens it; opened with Ctrl K it does not. Cause, from the code: Enter closes the panel, focus goes back to the Search button, and the same key press then presses that button. Seen in the Playwright Chromium; the desktop app uses a Chromium-based view on Windows, but I did not try it there.
- **What to do:** In SearchPalette.tsx's onKeyDown, call e.preventDefault() in the Enter branch before go()/nav(). Do the same on the result rows if they close on Enter.
- **Code:** client/src/components/SearchPalette.tsx:98-108 (onKeyDown, Enter branch) and 69 (useOverlay returns focus); client/src/components/Layout.tsx:357-368

## jobs-7. Search finds none of the app's own pages or tools, and a town's exact name is not the first result

**Medium** (about a day of work; confirmed by the check).

- **Where:** Ctrl K, then "backup", "handout", "dice", "publish", "version", "plan", "Kaelholm".
- **What is wrong:** A new GM who cannot find a thing in five workspaces and an 18-item gear menu will type its name. "backup" gives a lore record first, then help articles; the Backups page is not offered. "handout" gives three help articles. "dice" gives a rule and a deity. "version" gives a crystal shard. "plan" gives lore only. The page itself is never offered. Separately, "Kaelholm" plus Enter opens the rule "Standing with Kaelholm", not the town called exactly Kaelholm, which is second.
- **What to do:** As the reviewer's: match the typed text against every label in WORKSPACES and LIBRARY (navigation.ts) plus a few extra words per page ("battle map", "floor plan" for the plan maker; "version", "update" for Settings; "phone", "QR" for the table) and list those first under "Go to". In /api/search put an exact title match first, and a place or person before a rule of the same rank.
- **Code:** client/src/components/SearchPalette.tsx:70-84; client/src/components/navigation.ts:85-278 (the labels to match); the ranking is in the server's /api/search

## jobs-8. In the world map maker the button that saves the map, and the choices that shape a new world, are below the fold in the left column under archaic labels

**Medium** (about a day of work; confirmed by the check).

- **Where:** /atlas/world-map at 1440x900 and 1024x768.
- **What is wrong:** The page opens with the bundled Oros map loaded, so "my own world" starts by noticing the "Begin with: A world made for you" row. After that the map is drawn, but the button that keeps it, "Make it a map in the Atlas", is in the second card of the left column at y≈1216: a full screen down. At 1024 wide the whole left column drops under the map. The choices for the world's shape (two lands, islands, sea, mountains, number of regions) are in the fourth card, "Another world", about 1,900 px down, under "Draw a part again". After saving, the button becomes "Draw the Atlas map again", which reads as starting over; it means update. The new map takes the default title "The World", so the Atlas then lists two maps called "The World", and the sidebar's map list does not show the new one until you leave the Atlas and come back.
- **What to do:** As the reviewer's: move the save button into the toolbar above the drawing beside Undo / Redo / Clear as "Save to the Atlas" (after the first save "Update the map in the Atlas" with "Open it in the Atlas" beside it); move "Another world" up to second place titled "A new world: its shape" and "Draw a part again" last; ask for another name when the title matches an existing map; reload the sidebar's map list after a save.
- **Code:** client/src/pages/WorldMapMaker.tsx:500; client/src/components/WorldMapStudio.tsx:669, 717, 775, 831, 908; client/src/components/Layout.tsx:200-206 (maps reloaded only when the workspace changes)

## jobs-9. Typing "Goblin" in the Name box with count 3 adds three goblins with no hit points; the stats come only from a third box that needs an exact pick

**Medium** (about a day of work; confirmed by the check).

- **Where:** /campaign/live, New encounter, "Add combatants" (the same form is on the Encounter Tracker).
- **What is wrong:** The form has three boxes side by side for one question, "who is fighting": Name, Linked record (optional), From your books. The first box is where anyone types. "Goblin", count 3, Add gives Goblin 1 to 3 with AC blank and HP 0/0 and no stat block. Only the third box fills AC 12, HP 7 and the stat block, and only when the text matches a list entry exactly ("Goblin Minion (CR 1/8)"); the list holds 431 creatures in a plain browser drop-down. A GM with players waiting will run the fight with empty goblins and not know the stat block was one box away.
- **What to do:** As the reviewer's: one box "Add a creature or person" that lists matches from the books and from the GM's records together (name, CR, source); picking one fills AC, HP and the stat block; Enter on text that matches nothing adds a plain named combatant. Until that is built, an S stopgap: show the explanatory sentence to everyone (take it out of \<Dev\>) and make the Name box offer the book list as it is typed.
- **Code:** client/src/pages/DmTools.tsx:591-642 (the three fields; datalist at 607-612)

## jobs-10. An encounter prepared beforehand cannot be picked in the live session; the Encounter list there offers only "No encounter"

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Campaign, Encounters (/campaign/encounters): "Ambush on the West Road" is prepared. Session 1's prep (/session/1) lists it under Encounters as "None for this session yet. Prepared and not yet run". Then Live (/campaign/live), the Encounter drop-down.
- **What is wrong:** I prepared for tonight, started the session, and the Encounter drop-down held one entry: "No encounter". The ambush I could see on the prep page is not there, because Live lists only encounters tied to this session, and neither the Encounters page nor the prep page has a control to tie one to a session. The GM either rebuilds the fight at the table or leaves the live page for the separate Encounter Tracker.
- **What to do:** As the reviewer's: in Live's Encounter select list this session's encounters, then an option group "Prepared, not yet run" with the campaign's other prepared encounters; choosing one patches its session_id to this session and selects it. On the session prep page give each "Prepared and not yet run" row a button "Use in this session".
- **Code:** client/src/pages/Live.tsx:139 (/api/encounters?session_id=) and 197-215; client/src/pages/Campaign.tsx:1350 and 1802

## jobs-12. On a record, the "DM only" chip does nothing when clicked, and the tab that reveals to players is called "Player view", the same name as a top-bar button that does something else

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /e/SET-302 (Kaelholm): the "DM only" chip under the title; the "Player view" tab; the eye icon "Player View" in the top bar.
- **What is wrong:** To let the players see a town I looked for the thing that says they cannot: the "DM only" chip. Clicking it does nothing. The control is the fourth tab, "Player view", which sounds like a preview. It is also the name of the top-bar eye button, which opens the players' handbook in a new tab. Inside the tab it is a switch plus one tick per section, with no way to show all the open sections at once (6 clicks for this town). The chip says "DM" while the secret sections say "GM only": the code has "DM only" in 3 places and "GM only" in 48.
- **What to do:** As the reviewer's: make the chip a button "Hidden from players · Show…" that opens the tab; rename the tab "Show players"; add "Show all sections that are not GM-only" beside the switch; change "DM only" to "GM only" in badges.tsx and Atlas.tsx.
- **Code:** client/src/components/ui/badges.tsx:82-83; client/src/pages/EntityPage.tsx:178 and 268, the tab body from 1161; client/src/pages/Atlas.tsx:628; client/src/components/Layout.tsx:419-421

## jobs-14. "Back up everything" is not on the Backups page, and "Back up now" gives no word that it worked or where the file is

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Gear, Backups (/backups). Then the text link "Libraries → Back up everything" (/libraries).
- **What is wrong:** The Backups page's one gold button, "Back up now", backs up this library only. The real "everything" button (every library, the books' rules, the worldbooks) is on another page, reached by a link in the small print under the file chooser. After pressing "Back up now" a row is added to the table and nothing else: no message, no folder. The page never says the backups are kept on this same computer, nor that the unlabelled arrow icon in each row is how to save a copy elsewhere.
- **What to do:** As the reviewer's: two buttons at the top of Backups, "Back up this library" and "Back up everything (one file to keep elsewhere)" (the existing download link); after "Back up this library" a notice "Backup made. It is kept in \<folder\> on this computer. To keep a copy somewhere else: \[Save a copy\]"; give the row's icon button the visible label "Save a copy".
- **Code:** client/src/pages/Library.tsx:964-1010 (BackupsPage; button at 1008); client/src/pages/Libraries.tsx (Back up everything)

## jobs-15. The Publish page's only bright button is "Match the published handbook" (reveal 643 records); the real Publish button is last and grey with no reason given

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Gear, "Publish for Players" (/publish).
- **What is wrong:** The page reads top to bottom: What players will see (0 entries); Match the published handbook, a dense paragraph about the bundled setting with the page's one gold button, which would reveal 643 records to players (it does ask first); Connect GitHub; and last, Publish, with its button greyed out and no word why. A GM who wants "put the handbook online" meets a different action as the main one. The steps start at "create a fine-grained token" and never say that a GitHub account and a repository are needed first. The repository box shows "n1x-shell/Worldkeeper" in grey, which looks filled in. Also, nothing in the Campaign workspace points here: its "For players" group has only "What the Party Knows", and the players' handbook panel on the overview has no "put it online" link.
- **What to do:** As the reviewer's: number the page 1 "What players will see", 2 "Connect GitHub" (first line: "You need a free GitHub account and an empty repository"), 3 "Publish" with a line under the disabled button "Connect GitHub first (step 2)"; move "Match the published handbook" to the bottom under "For the Oros worldbook only" with a plain button; placeholder "your-name/your-repository"; add "Publish the handbook online" to the Campaign sidebar's "For players" group and as a link in the overview's handbook panel.
- **Code:** client/src/pages/Publish.tsx:100, 128-156 (placeholder at 144), 172-175, 251-288; client/src/components/navigation.ts:176-179 and 260

## jobs-11. The page the app opens on is a settings form for the campaign and does not name the next session or offer to prepare or run it

**Low** (about an hour of work; confirmed in part, and corrected; the reviewer had it as medium).

- **Where:** Start the app with a campaign: it lands on /campaign.
- **What is wrong:** "Prepare tonight's session" starts here, and the page shows Title, Status, Starting date, Current in-world date, Starting location, Premise, Active factions, Players, Campaign notes: things set once. The two sessions waiting to be run are not named. The way on is a "Sessions (2)" button at the top right, or the sidebar; then pick the session. The "Live session" button beside it does not say which session it would start.
- **What to do:** Put a "Next session" card at the top of the overview, above the form (and above Getting started): "Session 1: The Dead Man at the Crooked Nail" with two buttons, "Prepare" (to /session/\<id\>) and "Run it" (to /campaign/live); move the form under a heading "Campaign details". The prep count can be left out of the first version.
- **What the check corrected:** Seen: the app lands on /campaign, which shows a Getting started card (while it has open items), then the form Title, Status, dates, Starting location, Premise, Active factions, Players, notes; no session is named on the page (the review's working folder). What the claim leaves out: the gold "Live session" button at the top right is one click to a page that does name it and offers both actions: "Session 1: The Dead Man at the Crooked Nail is prepared and ready to run. \[Start session \#1\] \[Open its prep\]" (seen before I started the session). So the way on is not only "Sessions (2)" or the sidebar. What remains true: the opening page leads with things set once, and the button's label does not say that it leads to the next session. S is fair because the overview already loads the sessions (Campaign.tsx:219, data.sessions); showing "Prep 2 of 11 written" needs the count now made inside the session page, a little more.
- **Code:** client/src/pages/Campaign.tsx:217-320 (ActiveCampaign; buttons at 242-245); client/src/components/Layout.tsx:218-224 (opens on /campaign)

## jobs-13. The version and the update check are the fourth card on Settings, below the fold, and are not shown anywhere else

**Low** (about an hour of work; confirmed in part, and corrected; the reviewer had it as medium).

- **Where:** Gear icon, Settings (/settings), scroll to "Updates".
- **What is wrong:** "Which version do I have, and is there a newer one?" The gear menu has 15 entries and none says version or updates. Help has "Installing and updating" as text only. On Settings the first three cards are Application name and theme, Canon, and "The GM app on another device"; "Updates: You have version 1.1.13" begins at y≈870 of a 900-high window, so only its heading shows.
- **What to do:** Add a last, quiet line to the gear menu: "Version 1.1.13" linking to /settings\#updates (it becomes "Version 1.1.13 · update available" when there is one). Move the Updates card above "The GM app on another device". The Help title line is optional.
- **What the check corrected:** Seen: on /settings at 1440x900 the cards are name and theme, Canon (y=401), "The GM app on another device" (y=591), then "Updates" with its heading at y=859, so only the heading shows; "You have version 1.1.13." is under the fold. The gear menu's entries (Search, Publish for Players... Settings, Help) have none for version or updates; the Help page shows no version number. What is overstated: "is there a newer one?" IS answered elsewhere. When a newer release exists the top bar shows a gold update button on every page, tooltip "Version X is out (you have Y)", linking to /settings\#updates (Updates.tsx:26-34, Layout.tsx:415); it was absent in the review copies only because they run with the update check switched off. So the gap is only that the number of the version you have is hard to find when no update is waiting. That is a low cost, met rarely.
- **Code:** client/src/components/Updates.tsx:144; client/src/pages/Library.tsx:1086-1182 (order of the cards); client/src/components/Layout.tsx:431-451 (gear menu)

## jobs-16. The new-record form asks the same thing twice (Inside and Region, Inside and Home), shows "Canon status" and "Template" first, and titles an NPC "New npc"

**Low** (about a day of work; confirmed in part, and corrected; the check was mostly by reading the code).

- **Where:** New, Settlement (/new?type=settlement); a town's "Add an NPC who lives here" (/new?type=npc&parent=...).
- **What is wrong:** Making a town and its innkeeper works in 5 clicks, which is good. The form itself slows a first-timer. Step 1 for a town has "Inside: where it is or belongs: a region..." and, six fields later, "Region: name the region or nation it belongs to". For an NPC, "Inside" is already Fenwick and "Home: name the place they live" is blank beside it. The first card also carries "Canon status: PROPOSED" (seven options in capitals) and "Template: Settlement (built-in) / (from your archive)", and the subtitle says new records "start as Proposed until you approve them in Canon Review": to a GM alone with their own world that reads as a chore owed to nobody. The page title is "New npc". There is no box for what the person does (innkeeper), though the People generator asks for exactly that. "Create record" and "Next" are below the fold on step 1.
- **What to do:** In order of value: title from the type's own label ("New NPC"); keep Back / Next / Create record in a bar fixed to the foot of the form; prefill Home from Inside and hide the Region fact when Inside is filled; move Canon status and Template into a closed "More options" line at the foot of the first card; when Canon review is on, subtitle "Only you can see a new record until you show it to players." An "Occupation" fact on the NPC template is optional.
- **What the check corrected:** Low severity; checked by the code named and one run of the two forms. True: the title is lower-cased, "New npc" (NewRecord.tsx:193); the first card holds Name, Type, Inside, Realm, then "Canon status" and "Template"; the settlement facts include "Region" as well as "Inside"; the NPC form opened from Kaelholm has "Inside: Kaelholm" and an empty "Home"; NPC facts are Pronouns, Species, Class, Looks, Manner, Home, with nothing for what they do. Two details off: (1) Next / Create record are under the fold for a settlement (y=941 at 900 high) but on screen for an NPC (y=867), so "below the fold on step 1" depends on the type; (2) the subtitle about Canon Review is shown only while the Canon review setting is on; with it off the page says "New records are Canon at once" (NewRecord.tsx:188). Also, "Add an Occupation fact" is a new field, small but a feature. M is right for the whole list; the title and the fixed button bar alone are S.
- **Code:** client/src/pages/NewRecord.tsx:193 (title lower-cased), 224, 308-309, 374, 398; the fact fields come from the built-in templates in shared

## jobs-17. In a fight each combatant takes two tall rows, so a seven-strong fight shows three or four of them, and at 1024 wide the Search box runs into "New" in the top bar

**Low** (about a day of work; confirmed by the check).

- **Where:** /campaign/live with an encounter running (3 goblins and 4 characters), at 1440x900 and 1024x768.
- **What is wrong:** Each combatant is about 115 px tall: a line for initiative, name, AC and HP, then a second line for damage, heal, temporary hit points, condition and concentration. At 1440x900 three and a half of seven are visible; at 1024x768 three. The GM scrolls to see who is next or to hit the fourth character, while the right-hand pane beside it stands empty (jobs-3). At 1024 wide with a session live and the table open, the top bar runs out of room: the Search box shrinks under its own text and reads "Searc+..New".
- **What to do:** As the reviewer's: show the second line (damage, heal, temporary HP, condition, concentration) only for the combatant whose turn it is and for a row the GM clicks; others one line of about 48 px. In the top bar show Search as an icon only below 1280 px (the label is "lg:not-sr-only" now; make it xl) so it cannot run into New.
- **Code:** client/src/pages/DmTools.tsx:465-546 (the two lines of a row); client/src/components/Layout.tsx:357-368 (search button: shrink, min-w-8, lg:w-48)

## jobs-18. A handout has two "Write" switches one above the other, and "Fill the empty prep fields" reports a different count from the one on the page

**Low** (about an hour of work; confirmed by the check; the check was mostly by reading the code).

- **Where:** /campaign/handouts with a handout open; /session/1, Preparation tab.
- **What is wrong:** On a handout, a "Write \| What players see" switch sits directly above the text editor's own "Write \| Split \| Preview" switch: two controls named Write, and two previews, a few pixels apart. On session prep, "Fill the empty prep fields" says "Filled 3 empty fields" while the heading beside it goes from "0 of 11 written" to "2 of 11 written". The same page shows "Played on" and "Who was there" at the top of a session not yet played, ahead of the prep.
- **What to do:** As the reviewer's: on a handout keep the one switch "Write \| What players see" and hide the editor's own Write / Split / Preview (leave its toolbar); make the toast say what it filled in the counter's terms ("Filled 2 prep fields and the list of relevant records"); on a planned session fold "Played on" and "Who was there" into a closed "After the session" line until it has been run.
- **Code:** client/src/pages/Handouts.tsx:82-101; client/src/pages/Campaign.tsx:1501-1610 (SessionPage; "Played on" at 1603)
