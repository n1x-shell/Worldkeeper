# Layout and consistency across the app

Part of [the review of the app's screens and workflows](../UX_REVIEW.md). [Every part](README.md).

**What the reviewer covered.** Ran my own copy (seeded library, port 4520) and drove it with Playwright; server stopped at the end. Nothing in the repository was changed (my copy's data got a few test rows: a session, an encounter, a quest, a note, a handout, a Bastion, a character). Pictures taken and looked at (all under the review's working folder): - 66 pages at 1440x900 light (every sidebar item of Codex, Campaign, Characters, Atlas, Live and every Library menu page, plus a town record, a session page, an encounter) - all 66 looked at as 2x2 contact sheets (sheet_A..N), a dozen at full size. - The same 66 at 1024x768 light - 24 looked at (sheet_N1..N6), the rest only checked by script for sideways scroll (none except the full-bleed map). - 19 pages at 1920x1080 light - 8 looked at (sheet_W1, W2). - 66 pages at 1440x900 dark and 12 at 1024x768 dark - 8 looked at (sheet_D1, D2) plus the record page full size. Theme is the moon/sun button in the top bar (also Settings); I switched it through its stored setting. - Clicked flows: the + New menu, the Library (gear) menu, the campaign chip, a record's More menu and Edit tab, choosing another character, New handout / New note / New map / New Bastion / Add character / New table / Add event / Add a continent / New record type, Prepare next session, Prepare encounter, Add quest, starting a live session (1440 and 1024), expanding the icon rail at 1024, the record page at 1280, both Maps lists on Manage maps, Generators' three tabs, Your Books with a creature open, tall shots of a record, Party, Settings and Manage maps. Not covered: the first-run wizard, the player handbook/table server and phone widths, the character builder, the plan editor (/e/:id/plan) and the world-map maker beyond its first screen, the live session beyond its opening state (no combat run), Canon Review actions, import/export, Publish, the setting-only pages (shards, vaults, etc.), debug mode. The dark theme and 1920 were sampled, not gone through page by page. I read ui/pageHeader.tsx, navigation.ts and DESIGN_OVERHAUL.md; I did not read every ui component.

Each finding below was checked by a second reviewer in a copy of the app of its own. Where the check corrected a finding, the corrected proposal is the one printed, and what was corrected is said.

## layout-2. At 1440 wide the record page drops Picture, Plan, Secrets and Rumours beneath the whole text

**High** (about an hour of work; confirmed by the check).

- **Where:** /e/SET-001 (Codex -\> any town) at 1440x900, first visit
- **What is wrong:** At 1440 the inspector opens by itself (panel.tsx:43). That leaves the page about 830px, just under the 840px the record page needs for its side column (EntityPage.tsx:467), so it falls to one column: At a glance, then all the lore, and only then Add a picture, Plan / 'Draw a plan', Secrets and Rumours - about 1,680px down on Hollow Refuge. At 1280 (no docked inspector) and at 1920 the side column is beside the text; it is exactly the commonest laptop width that hides it. The title also wraps to two lines ('HOLLOW / REFUGE') because the action buttons take the row. This is the owner's fault 3, and this is why it happens on a wide window too.
- **What to do:** (1) EntityPage.tsx:467-472: keep two columns down to 760px with a 260px side column (text column is then about 500px at 1440, still readable). (2) In the side column put PlanPanel directly under the picture and above At a glance for place records, so it is on the first screen at 768 high. (3) Add 'Draw a plan' / 'Open the plan' to the More menu (EntityPage.tsx:216). Do not add a fourth button to the title band at 1440: the title already wraps there; add it to the band only if the 'Add an NPC who lives here' label is shortened.
- **Code:** client/src/pages/EntityPage.tsx:467-472 (layout thresholds), :216 (More menu items); client/src/components/peek/panel.tsx:43 (auto-open at 1440)

## layout-1. On Manage maps the list of places to pin sits two screens below the map it acts on

**Medium** (about an hour of work; confirmed in part, and corrected; the reviewer had it as high).

- **Where:** /atlas/1 (Atlas -\> sidebar Manage maps -\> The World), 1440x900
- **What is wrong:** The page says 'Upload your maps and place locations on them', but the 'Unplaced locations (48)' card with its Place buttons is at the bottom of the right column, under Replace image, Visible, Realm, Layers, an uncapped list of 45 'Regions and routes' rows and a full-width red 'Delete map' button. At 1440x900 it starts about 1,600px down. To pin a town the GM scrolls two screens down, presses Place, scrolls back up to the map and clicks. A new GM sees a small map and a long list of routes and no way to put a place on it. The big red Delete map sits in the path.
- **What to do:** As the reviewer's, minus the new card: in Atlas.tsx render \<Unplaced\> (line 286) above the map-settings card in the right column; give the 'Regions and routes' list (line 515) max-h-64 overflow-auto like the unplaced list has; make 'Delete map' (line 552) a small ghost button at the end of the settings card. No new 'This map' card is needed.
- **What the check corrected:** Seen in the running app at /atlas/1, 1440x900 (shots/vlayout/atlas1_1440_view.png): 'Unplaced locations (48)' starts 1,610px down, 'Delete map' at 1,530px, under 45 uncapped 'Regions and routes' rows; same at 1024x768. So the claim is true for the bundled map 'The World'. What is overstated: 'a new GM sees... no way to put a place on it'. I made a fresh map (New map, abstract) and on it the Unplaced card starts at 474px, fully on screen (the review's working folder): the list is pushed down only by the Regions and routes list, so it is bad on the Oros map and gets worse as the GM draws routes, but a GM's own new map is not affected. There is also a second way to place pins, on the full-screen Atlas ('Not on this map yet:' in its side panel, AtlasExplorer.tsx:605), though that too is about 1,100px down the panel. A job that is slowed, not blocked: medium. The fix is small (Atlas.tsx:286 move, :515 cap).
- **Code:** client/src/pages/Atlas.tsx:187 (three-column grid), :286 (Unplaced placed last), :515 (Regions and routes, no cap), :552 (Delete map), :651-657 (Unplaced)

## layout-3. The top bar's + New menu offers 26 kinds of record and none of the other things a GM makes

**Medium** (about a day of work; confirmed in part, and corrected; the reviewer had it as high).

- **Where:** Any page -\> '+ New' in the top bar
- **What is wrong:** The menu lists World, Continent, Realm... Custom Entry in six groups. There is no Map, World map, Plan of a place, Session, Quest, Handout, Encounter, Adventure, Character or Note. Those are each made somewhere else, by a differently named button (see layout-4). A GM who cannot find 'Draw a world map' or the plan maker tries + New first and concludes the app cannot do it.
- **What to do:** Add two groups above the record types in NewMenu (Layout.tsx:73): 'Maps and plans': 'Draw a world map' (/atlas/world-map), 'Map from a picture' (/atlas with the New map dialog open, via a query flag), 'Plan of a place' (/generators, Places tab); and 'For the table': Session, Quest, Encounter, Handout, Note, Character as plain links to their list pages (not create actions) so it is an S-M change. Put a small heading 'Records' over the existing groups. Optionally let Ctrl+K match these same entries by name.
- **What the check corrected:** Seen in the running app (the review's working folder): the + New menu lists record types only, in six groups; I counted 32 items, not 26. It has no map, plan, session, quest, encounter, handout or character. I also tried the other way in: Ctrl+K search for 'world map', 'plan', 'draw', 'new session' returns only records and help pages, no action or page (search_worldmap.png), so the reviewer is right that there is no global route to 'Draw a world map' or the plan maker. Overstated: the severity. The menu is labelled and built as 'New record' (Layout.tsx:73); sessions, quests, handouts, encounters and notes each have a visible create control at the top of their own sidebar page, so no main job is blocked by this menu; only maps and plans are truly hidden, and those are fixed at source by other findings. Medium. Effort M is right if 'Session' has to create one (needs the active campaign) and 'Map from a picture' has to open the dialog on another page.
- **Code:** client/src/components/Layout.tsx:73 (NewMenu), :370

## layout-5. The same encounters are listed on two pages in two workspaces, and preparing one throws the GM into Live

**Medium** (about a day of work; confirmed by the check).

- **Where:** Campaign -\> Encounters (/campaign/encounters); Live -\> Encounter Tracker (/tracker); Live -\> Initiative (/tracker/quick)
- **What is wrong:** Campaign -\> Encounters shows 'Ambush on the West Road' as a table row with a title box and 'Prepare encounter'. Live -\> Encounter Tracker shows the same encounter as a card with 'New encounter' top right. Typing a title and pressing Prepare encounter on the Campaign page lands on /tracker/4 in the Live workspace, with the Campaign sidebar gone. Live -\> Initiative opens a third thing, an encounter titled 'Quick initiative', under the same heading 'Encounter Tracker'. On an encounter's own page no sidebar item is lit, so the GM cannot tell where they are.
- **What to do:** Keep both entries but make them one page: Campaign -\> Encounters and Live -\> Encounter Tracker render the same list (same table, same 'New encounter' button in the header, same heading 'Encounters'). Keep the sidebar lit on an encounter's page: Layout.tsx:274 drop '/tracker' from the exact-match list. After 'Prepare encounter' from the Campaign page, show a 'Back to Encounters' link that returns to /campaign/encounters. Rename Live -\> 'Initiative' to 'Quick initiative' (navigation.ts:237) and give that page the same heading.
- **Code:** client/src/pages/Campaign.tsx:1810-1821 (nav to /tracker/:id at :1818); client/src/pages/DmTools.tsx:671-688; client/src/components/navigation.ts:157, :236-237; client/src/components/Layout.tsx:274

## layout-6. Choosing a character shows nothing on a small window: the sheet is below the party's Progress panel and roster

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Characters -\> Party and Characters (/campaign/party) at 1024x768 and 1440x900
- **What is wrong:** The order is: summary strip, a 'Progress' card (one row per character with Level up, and a second gold button 'A milestone: the party levels up'), the roster cards, a 'For the GM' bar, then the chosen sheet. At 1440x900 only the top 130px of the sheet shows; at 1024x768 with five characters it starts about 1,000px down, wholly off screen. Clicking another character's card only changes which card is tinted; the page does not move, so it looks as if nothing happened. The Progress card, used once every few sessions, holds the best place on the page. There are also two gold buttons (Add character, A milestone...).
- **What to do:** Campaign.tsx:570-590: roster directly under the summary strip, then the 'For the GM' bar and the sheet, then PartyProgress below the sheet. On a roster card click, scroll the sheet's top into view. Make 'A milestone: the party levels up' a plain button (one gold button on the page: Add character). Leave the 'For the GM' bar where it is, above the sheet.
- **Code:** client/src/pages/Campaign.tsx:534-590 (header, PartySummary :570, PartyProgress :571, roster :584, sheet :590), :670 (For the GM bar)

## layout-8. Manage maps shows the list of maps twice, side by side, and the two lists go to different places

**Medium** (about a day of work; confirmed in part, and corrected).

- **Where:** /atlas and /atlas/1 at 1440x900 and 1024x768
- **What is wrong:** The sidebar has 'Maps: The Ethereal Realm, The World' and, 30px to its right, the page's first column is a 240px card 'Maps: The Ethereal Realm, The World'. Clicking a name in the page's card stays on Manage maps (/atlas/2); clicking the same name in the sidebar leaves for the full-screen map (/atlas/explore/2). The duplicate column and the 300px settings column leave the map - the thing being worked on - about 580px of a 1440 window (about 290px at 1024), drawn small in a mostly empty canvas. The three tools over the map (region, route, label) are bare icons. The page is called 'Manage maps' in the sidebar, 'World Atlas' in its heading and 'The Atlas' on the world-map page's back button.
- **What to do:** Keep one list on Manage maps, the page's own: replace the 240px Maps card with a map picker (a select or popover showing the nested tree and the hidden mark) in the map card's top bar beside the map's name, and make the grid two columns \[1fr_300px\] (Atlas.tsx:187). Hide the sidebar's 'Maps' group while on /atlas and /atlas/:id, or point its links at /atlas/:id there. Give the three tools words ('Draw a region', 'Draw a route', 'Add a label'). Call the page 'Manage maps' in its heading (Atlas.tsx:150) and on the world-map page's back button.
- **What the check corrected:** Seen in the running app at /atlas/1 (the review's working folder): sidebar 'Maps' and, beside it, a 240px page card 'Maps' with the same two names; the sidebar links go to /atlas/explore/:id, the page card to /atlas/:id (Layout.tsx:252, Atlas.tsx:188); the three map tools are bare icons (they do have hover titles); heading 'World Atlas', sidebar 'Manage maps', back button 'The Atlas' (WorldMapMaker.tsx:426). Measured map column: 580px at 1440 (as claimed), 356px at 1024 (the reviewer said about 290). What is wrong with the proposal: the page's Maps card is not a pure duplicate. It nests child maps under their parent and marks maps hidden from players (Atlas.tsx:399-411); the sidebar list is flat, has neither, and is only fetched when the workspace is entered, so a map I had just made showed in the page card and not in the sidebar. Removing the card as proposed loses those unless the sidebar is taught nesting, the hidden mark and a refresh, which is not S.
- **Code:** client/src/pages/Atlas.tsx:149-151 (heading), :187 (grid), :206-216 (icon tools), :416 (Maps card); client/src/components/Layout.tsx:252 (sidebar map links); client/src/components/navigation.ts:217

## layout-9. In the Codex sidebar the record lists (NPCs, Regions, Factions...) are pushed below the fold by the realm tree

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Codex, any page, 1440x900 (and any window up to about 1,150px tall)
- **What is wrong:** The sidebar runs World (7 links), then 'Worlds & Realms' with the full nested tree (13 rows in Oros: world, continents, six Ethereal domains, Manage), then 'Records'. At 900px tall the last thing visible is 'All Lore'; Regions and Settlements, Landmarks, NPCs, Factions, Artifacts, Creatures, Historical Events, Mysteries and Relationships all need the sidebar scrolled. These are the lists a GM opens most. A new GM sees no 'NPCs' anywhere on screen.
- **What to do:** navigation.ts: order the Codex groups World, Records, Secrets and links, Worlds & Realms (the realm tree last, since it is the one that grows). Leave the collapsing tree as a later, separate change.
- **Code:** client/src/components/navigation.ts:88-130 (group order), :296-307 (withRealms); client/src/components/Layout.tsx:252-300

## layout-10. A new Bastion shows 'undefined with undefined: they want Trusted (10).' in red

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Campaign -\> Bastions and Downtime -\> New Bastion
- **What is wrong:** Under the empty 'In whose camp' field of a Bastion with no host faction, red text reads 'undefined with undefined: they want Trusted (10).' It looks like an error the GM caused. Cause: GET /api/bastions/:id/host returns null for no host, the route wrapper turns null into {ok:true} (server/src/routes/util.ts:12), and Bastions.tsx:148 tests only 'host ?'.
- **What to do:** Bastions.tsx:148: show the hint only when host?.name is set. Better still, also have the host route return {host: null} so the client is not handed {ok:true} as a host.
- **Code:** client/src/pages/Bastions.tsx:106, :148-150; server/src/routes/util.ts:12; server/src/routes/campaign.ts:812-818; server/src/repo/bastions.ts:96-103

## layout-11. The Atlas tab opens on the newest map (The Ethereal Realm), not the map the campaign is on or the one last looked at

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Top bar -\> Atlas (/atlas/explore), seeded library with the campaign starting in Millbrook, Oros
- **What is wrong:** The Atlas opens full-screen on 'The Ethereal Realm', a plane the party is not on, because the code takes the first top-level map in the list and the list comes newest first. The campaign's own map, 'The World', is second. Every visit starts with a click to change map; a GM who draws or uploads a new map will find the Atlas opens on that from then on.
- **What to do:** AtlasExplorer.tsx:285 and Atlas.tsx:107: with no map in the address open the map last opened on this device (store its id when a map is opened), else the oldest top-level map. Add 'the map the active campaign's party is on' as the middle rule only if the exploration status call can return that map id cheaply.
- **Code:** client/src/pages/AtlasExplorer.tsx:284-285; client/src/pages/Atlas.tsx (same default)

## layout-13. Settings is one 3,000px column 670px wide, with 'import your books' and the optional modules two and three screens down

**Medium** (about a day of work; confirmed by the check).

- **Where:** Library (gear) -\> Settings (/settings) at 1440x900
- **What is wrong:** Eight cards stacked in a narrow left-hand column: name and theme, Canon, The GM app on another device, Updates, Modules (nine switches, each with per-campaign controls), Rules packs (Import a rules pack / Import your books from 5etools / Add open content), Help and bug reports, Technical details. More than half the window is empty beside them. Nothing on screen says Modules or Rules packs exist until the GM scrolls 900px and 1,800px. Characters -\> Your Books says 'the books you imported' but only its empty state links here. The first card has a 'Save settings' button while every other switch on the page takes effect at once, so the GM cannot tell what needs saving.
- **What to do:** As the reviewer's, with the cheap part first: (S) at the top of Settings a row of jump links to each card (Appearance, Canon, Other devices, Updates, Modules, Rules and books, Help, Technical) that stays in view, and on Your Books a header button 'Import your books' to /settings\#rules-packs; save the application name on blur and remove 'Save settings'. (M) then widen to two columns or one section at a time.
- **Code:** client/src/pages/Library.tsx:1111-1112; client/src/pages/RulesPacks.tsx:97; client/src/pages/ModulesPanel.tsx:47; client/src/pages/Books.tsx:31-41

## layout-14. Rumours draws all 1,155 rumours at once, each with an open note box: a page 140,000px tall

**Medium** (about a day of work; confirmed by the check).

- **Where:** Campaign -\> Rumours (/rumours), seeded library
- **What is wrong:** Under the search and 'New rumour' rows the page lists every rumour in the library, each with Heard, four truth buttons and an always-open 'GM note' field. The scroll bar is a sliver; the GM's own rumours are lost among the worldbook's; there is no order by place. At the table, 'what do they hear in this town' is a search away at best.
- **What to do:** Rumours.tsx: draw the first 30 with 'Show 30 more'; show the GM note box only when a rumour has a note or its row is opened; list the GM's own rumours before the worldbook's. Optional, later: preset the About filter to the party's current place with a visible, removable chip.
- **Code:** client/src/pages/Rumours.tsx:96, :123

## layout-15. Help opens scrolled past its own heading, on a Quick start that begins with 'git clone' and 'npm ci'

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Top bar '?' or Library -\> Help (/help)
- **What is wrong:** The page loads already scrolled 132px: the 'Help' heading is off the top and the guide's title sits flush under the top bar as if cut. The first guide a non-programmer reads starts with a line of links to README files, then '1. Install and start: Requires Node.js 22... git clone... npm ci... npm run build... npm start', then development ports. The GM is already inside the installed app; the part they need ('2. Start your world') is below that.
- **What to do:** Help.tsx:98-105: with no \#part, scroll the page to its top on first arrival, and bring the guide text into view only when the reader has picked a different guide. docs/QUICKSTART.md: move section 1 (Install and start) and the README link row out of the in-app copy, either by moving them to INSTALL.md with one line 'To install on another computer see Installing and updating', or by cutting them in loadGuide (client/src/lib/helpDocs.ts) so the guide opens on 'Start your world'.
- **Code:** client/src/pages/Help.tsx:98-105, :121; docs/QUICKSTART.md:1-20

## layout-4. Making a new thing works seven different ways across like pages, with five different verbs

**Low** (about a day of work; confirmed in part, and corrected; the reviewer had it as medium).

- **Where:** Campaign: /campaign/sessions, /campaign/quests, /campaign/encounters, /campaign/adventures, /campaign/handouts, /campaigns, /agendas, /campaign/bastions; Live: /notes, /tables, /tracker; Codex: /realms; Library: /libraries
- **What is wrong:** Sessions: gold 'Prepare next session' top right, makes one at once and opens it. Handouts, Bastions, Notes, Tables, Encounter Tracker: gold 'New...' top right, makes an untitled one in place ('A new handout', 'New note'). Quests: a title box and a greyed 'Add quest' under the header, nothing top right. Encounters: a title box and 'Prepare encounter'. Adventures: 'Blank adventure' box + 'Create' + a second search box + 'From hook'. All Campaigns: a three-field row + 'Create'. Faction Agendas: two fields + 'Add plan'. Realms and Libraries: the gold button is in a row under the subtitle, not in the header. Maps: a dialog. Characters: 'Add character' silently adds a row called 'New character'. The GM has to hunt for the create control on every page, and New / Add / Create / Prepare all mean the same.
- **What to do:** Smaller and safer: (1) one verb: label every create button 'New \<thing\>' (New quest, New encounter, New adventure, New campaign, New agenda/plan), keeping the inline title boxes where they are; (2) pageHeader.tsx: let the title block shrink (flex-1 min-w-0) and keep actions on the first row (shrink-0) so Realms and Libraries show their gold button top right like the rest; (3) after 'Add character' focus and select the new sheet's name field. Leave Sessions' 'Prepare next session' as it is (it says what it does).
- **What the check corrected:** Checked each page in the running app at 1440x900 by reading out its gold button and where it is: Sessions 'Prepare next session' (header right); Handouts, Bastions, Notes, Tables, Encounter Tracker 'New...' (header right); Quests 'Add quest', Encounters 'Prepare encounter', Adventures 'Create' + 'From hook', All Campaigns 'Create', Faction Agendas 'Add plan' (inline rows, greyed until a title is typed); Realms 'Add a continent' and Libraries 'New library' under the subtitle at the left; Add character posts name 'New character' (Campaign.tsx:524). So the facts are right. Two things are wrong: (a) 'the GM has to hunt for the create control on every page' overstates it: every one of these controls is in the top 200px of its page, on screen, next to a labelled title box (p_campaign_adventures.png, quest_added.png); the cost is unlike wording, not a lost control. (b) Realms and Libraries already pass their button through PageHeader's actions (Realms.tsx:95, Libraries.tsx:119); it drops under the subtitle because the long subtitle fills the row and the header wraps (pageHeader.tsx:9), so the fix is in PageHeader, not in those pages. Also removing the title rows is not clearly better: a typed title then Enter is one step, and All Campaigns needs its three fields. Low, and the full rewrite is nearer L than M (ten pages and their tests).
- **Code:** client/src/pages/Campaign.tsx:118-123 (campaigns), :912-931 (quests), :1008 (sessions), :1810-1821 (encounters), :1882-1908 (adventures), :545 (Add character); client/src/pages/DmTools.tsx:968-985 (plans), :683-688, :1194-1199, :1289-1294; client/src/pages/Handouts.tsx:33-39; client/src/pages/Bastions.tsx:62-78; client/src/pages/Realms.tsx:98; client/src/pages/Libraries.tsx:122; client/src/components/ui/pageHeader.tsx

## layout-7. The app calls its user both GM and DM, sometimes inside one box

**Low** (about an hour of work; confirmed by the check; the reviewer had it as medium).

- **Where:** Every record list (/browse/npcs: 'DM only' badge on each row); record title band; Live sidebar 'DM Screen' (/dm); /world-events 'DM-added timeline events'; a quest card (/campaign/quests) and a record's notes: a red 'GM ONLY' label directly over a field labelled 'DM NOTES'; Rumours placeholder 'GM note:...'; Settings 'The GM app on another device'
- **What is wrong:** About 250 visible strings say GM and about 20 say DM, and the DM ones are among the most seen: the badge on every row of every record list and one of the Live workspace's three main pages. On a quest the stitched box reads 'GM ONLY / DM NOTES'. A new user wonders whether 'DM only' and 'GM only' are two different visibility levels.
- **What to do:** As the reviewer's: GM everywhere in the GM app (badges.tsx:82-83 'GM only'; navigation.ts:230 and DmTools.tsx:1364 'GM Screen', keeping Alt+D and /dm; DmTools.tsx:1156 'Events you added to the timeline'; EntityPage.tsx:486, :516, :996-997 and Campaign.tsx:982, :2149 'GM notes'; Atlas.tsx:520, :628). Update the tests and the help text that quote the old words in the same change.
- **Code:** client/src/components/ui/badges.tsx:82-83; client/src/components/navigation.ts:230; client/src/pages/DmTools.tsx:1156, :1364, :1423; client/src/pages/EntityPage.tsx:486, :516, :996; client/src/pages/Campaign.tsx:982, :2149; client/src/pages/Atlas.tsx:520, :628

## layout-12. Several pages have one name in the menu and another on the page, and 'Record' means two things on the live screen

**Low** (about an hour of work; confirmed by the check; the reviewer had it as medium).

- **Where:** Characters -\> 'People, Shops and Places' (heading 'Generators'); Codex -\> 'Relationships' (buttons elsewhere say 'Graph'; its filter says 'Entity type'); Campaign -\> 'Faction Agendas' (button 'Add plan', 'No plans yet', overview 'Faction plans'); + New -\> Custom Entry (heading 'New custom entry', button 'Create record'); Live Session (a card 'Record' for logging, and a tab 'Record' for a Codex record); DM Screen button 'Live session mode' vs sidebar 'Live Session' vs dashboard 'Go live' vs campaign 'Live session'
- **What is wrong:** A GM who clicked 'People, Shops and Places' lands on 'Generators' and checks whether they mis-clicked. 'Graph' on a record's More menu and on a realm page gives no hint that it is the sidebar's 'Relationships'. On the live screen the left card 'RECORD' (Event / NPC / Place / Quest... 'What happened?') and the right pane's 'Record' tab are 300px apart and unrelated. 'Entity' appears nowhere else in the app's words.
- **What to do:** Generators.tsx:319 heading 'People, Shops and Places'. EntityPage.tsx:216 and WorldPages.tsx:133 'Relationships'. Graph.tsx:164 'Record type'. Pick one of agenda/plan: DmTools.tsx:985 'Add agenda', :1000 'No agendas yet', Campaign.tsx:312 'Faction agendas'. Live.tsx:441 card title 'Log' (aria-label 'Log what happened'), keep the tab 'Record'. One phrase for starting play: 'Go live' on DmTools.tsx:1364, Campaign.tsx:242 and Dashboard.tsx:345. Leave 'Custom Entry' as it is.
- **Code:** client/src/pages/Generators.tsx:319; client/src/pages/EntityPage.tsx:216; client/src/pages/WorldPages.tsx:133; client/src/pages/Graph.tsx:149, :164; client/src/pages/DmTools.tsx:968, :985, :1000, :1364; client/src/pages/Campaign.tsx:242, :312; client/src/pages/NewRecord.tsx:193; client/src/pages/Live.tsx:268, :438-441; client/src/pages/Dashboard.tsx:345

## layout-16. On the DM Screen at 1024 wide the 'What for' box shows 'Wha' and the table's address runs out of its card

**Low** (about an hour of work; confirmed by the check).

- **Where:** Live -\> DM Screen (/dm) at 1024x768
- **What is wrong:** The Dice card is one of three equal columns. At 1024 the 'What for (optional)' field is 48px wide and shows 'Wha'; the address 'http://192.0.2.2:4521/player/c/2ZRESMSS/table.' does not wrap and pokes through the card's right border. The whole 'Table display' control (what the second screen shows) is tucked inside the Dice card under the roll history, while the 'Running encounters / Pinned notes' column beside it is empty.
- **What to do:** TableRolls.tsx:53: in the compact dice row let 'What for' wrap to its own full-width line when the card is narrow. DmTools.tsx:1366-1372: give Table display its own card in the grid (move it out of the Dice card). TableDisplayControl.tsx: break-all on the address and a Copy button beside it.
- **Code:** client/src/pages/DmTools.tsx:1364-1425; client/src/components/TableDisplayControl.tsx:54

## layout-17. Like pages are capped at five different widths and their headers differ (icon or none, action in the header or under it)

**Low** (about an hour of work; confirmed in part, and corrected; the check was mostly by reading the code).

- **Where:** 1440x900 and 1920x1080: /settings (672px column), /publish, /tags, /names (768px), /libraries, /realms, /campaign/journal (896px), /generators, /new (1024px), most others full width; headings with an icon: /publish, /tags, /find-replace, /realm/world; without: every other page
- **What is wrong:** Going down the Library menu the content jumps between a third, a half and the full window, always hard left with the rest blank; at 1920 Settings uses about a third of the page. Tags and Find and Replace have an icon before the heading, their neighbours Templates, Worldbooks and Backups do not. Realms and Libraries put their gold button in a row under the subtitle while Backups, Handouts and Templates put it at the top right. None of it stops a GM, but the app reads as pages by different hands, which is what the design overhaul set out to end ('Cards, tables, headings and spacing differ from page to page').
- **What to do:** pageHeader.tsx:9-17: let the title block shrink (flex-1 min-w-0) and keep the actions on the first row at the right (shrink-0), which puts the Realms and Libraries buttons top right like every other page. Widths: Library.tsx:1111, Publish.tsx:90, BulkTools.tsx:57 and Names.tsx:25/:40 to max-w-4xl; leave Generators and New record. Drop the icon prop on BulkTools.tsx:58, :375 and Publish.tsx:91.
- **What the check corrected:** Checked by reading the code named (low severity), plus the button positions I measured in the running app. The widths are as stated: Settings max-w-2xl (Library.tsx:1111); Publish, Tags and Names max-w-3xl; Libraries, Realms and Find and Replace max-w-4xl; Generators and New record max-w-5xl. Icons on Tags, Find and Replace and Publish headers only: true. One claim and its fix are wrong: Realms and Libraries do not put their gold button 'in a row under the subtitle'; both already pass it through PageHeader's actions (Realms.tsx:95-98, Libraries.tsx:119-122). It shows under the subtitle at the left (measured at x=272, y=164) because the long subtitle fills the capped row and PageHeader wraps (pageHeader.tsx:9). So 'move the button rows into PageHeader's actions' changes nothing; the fix is in PageHeader. Making Generators and New record full width is taste with no cost to a GM either way. Matter of polish: low.
- **Code:** client/src/pages/Library.tsx:1111; client/src/pages/Publish.tsx:90-91; client/src/pages/BulkTools.tsx:57-58, :374-375; client/src/pages/Names.tsx:25, :40; client/src/pages/Libraries.tsx:115-122; client/src/pages/Realms.tsx:91-98; client/src/pages/Generators.tsx:318; client/src/pages/NewRecord.tsx:191; client/src/components/ui/pageHeader.tsx
