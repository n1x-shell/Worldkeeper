# The Codex: records

Part of [the review of the app's screens and workflows](../UX_REVIEW.md). [Every part](README.md).

**What the reviewer covered.** Went through in the running app (seeded library, port 4440, Playwright, screenshots looked at): record pages in reading view for a town (Ashvale SET-301, Coldwater SET-320), a person (Captain Marrek Vaal NPC-005), a creature (Myconid CRE-301), an item (Widow's Ring ITM-001) at 800, 1024, 1100, 1280, 1366, 1439, 1440, 1470, 1495, 1500, 1536, 1600, 1680, 1775, 1780 and 1920 wide, measuring where each panel of the right-hand column lands; every tab of a record (Record, NPC profile, Edit, Relationships, Player view, Campaign, History) and the More menu; the editor (typing, @ link, Add field, autosave, Done); revealing a record and a section to players; adding a picture; More \> Stat block or hazard; Draw a plan from the record (first screen of the plan page only); the record lists /browse/all, /browse/npcs, /browse/regions, /browse/artifacts (filter, open, Back, Select mode, no-match state, 1024 and 390 wide); the top bar New menu; /new guided for a settlement through all 9 steps to a created record, the duplicate-name warning, the Inside picker, and Advanced; /world, /realms, /realm/kaelmar and its buttons, /timeline (Add event, Eras), /graph (default, focus on Ashvale, mentions off), /mysteries (open one, the bottom of the page), /documents, and the Codex sidebar at 900 tall. Not reached: the empty (first-run) library, so empty states of a library with no records were only read in code; the faction record (shot taken at 1024, not studied); History tab's restore; Merge, Duplicate, Archive, Export; the stat block editor's form itself; the plan maker beyond its first screen; search; dark theme; pictures' Edit pictures dialog; parent/children editing beyond seeing the Parent record field; /documents beyond one look (it is a debug-only page). Atlas, Campaign, Characters and Live were left to the other reviewers except where a Codex button led there.

Each finding below was checked by a second reviewer in a copy of the app of its own. Where the check corrected a finding, the corrected proposal is the one printed, and what was corrected is said.

## codex-1. At a window 1440 to 1495 wide a record page drops to one column, so the Plan, the stat block and the picture fall below all the text

**High** (about an hour of work; confirmed by the check).

- **Where:** /e/SET-301 (Ashvale) or any record, window 1440x900, a fresh visit. Compare the same page at 1439 wide.
- **What is wrong:** At 1440 and wider the inspector (360px, 'This page / Peek / Pinned') opens by itself on a record. That leaves the record 784px, under the 840px it needs for a second column, so everything from the right-hand column is stacked under the lore. Measured: Ashvale's Plan panel is at y=646 at 1439 wide (three columns) and at y=1620 at 1440, 1470 and 1495 wide (one column), nearly two screens down. Two columns only return at 1500 and three at 1780. So the commonest laptop sizes (1440x900, 1470x956) get the worst layout, and this is how 'Draw a plan' was missed. The inspector then stays open and empty ('Nothing peeked yet') on the next pages (All Lore, the plan page), taking a quarter of the window and wrapping the list's filters.
- **What to do:** As the reviewer says: in client/src/components/peek/panel.tsx line 43 open the inspector by itself only from 1780px wide (the record keeps three columns there), not 1440. In PeekProvider, when the page that opened it by itself is left and nothing is peeked or pinned, close it again. Below 1780 the links, mentions and changes stay in the record's own column, as at 1280. (1500 would also do as the threshold: two columns survive there, but the lore is only 520px.)
- **Code:** client/src/components/peek/panel.tsx:45; client/src/pages/EntityPage.tsx:467-471; client/src/components/peek/PeekProvider.tsx:83,108-120

## codex-2. A place's plan and a creature's stat block have no button at the top of the record; the only way in is a panel in the side column

**High** (about an hour of work; confirmed in part, and corrected).

- **Where:** /e/SET-301: the header buttons (star, 'Add an NPC who lives here', Edit, More) and the More menu.
- **What is wrong:** The header of a town offers one action, 'Add an NPC who lives here'. More lists Graph, Duplicate as draft, Stat block or hazard, Merge, Export, Archive. Neither mentions the plan. 'Draw a plan' exists only in the Plan panel, which is third in the side column at best and under all the text at 800 wide and at 1440 to 1495 wide. A GM who wants the battle map of the town they are reading has nothing near the title to press.
- **What to do:** In EntityPage's header (lines 194-244), for a record whose type is a single place, add a button beside Edit: 'Draw a plan' when none is kept, 'Open the plan' when one is, linking to /e/\<id\>/plan (same test and request as PlanPanel, PlacePlan.tsx 1182). Put the same item first in More. Drop the 'Stat block' header link for creatures; codex-1 and codex-3 cover that.
- **What the check corrected:** Seen in the running app. Ashvale's header has star, 'Add an NPC who lives here', Edit, More; More lists Graph, Duplicate as draft, Stat block or hazard, Merge another record into this, Export, Archive. No plan anywhere near the title. Other ways in I looked for: search 'draw a plan' gives only a Help article ('Plans of places') that says 'in the panel beside its text'; the New menu has none. What is overstated: at 1280x800 and at 1500+ the Plan panel is in view (y=663); it is under all the text only at 800 wide (y=1705) and at 1440-1495 (codex-1). So this is the same fault as codex-1 seen from the other side, but worth doing on its own because it does not depend on window width, and it is the owner's fault no. 3. The 'Stat block' link for a creature is a weaker idea: the stat block is already in view at 1280 and 1920 (y=575). Effort: the header needs the same request PlanPanel makes (/api/entities/\<id\>/plan) to know 'Draw' from 'Open'; still about an hour.; the review's working folder
- **Code:** client/src/pages/EntityPage.tsx:194-244 (header actions and More items); client/src/pages/PlacePlan.tsx:1182-1217 (PlanPanel)

## codex-3. An empty 'Add a picture' frame and an empty 'At a glance' box come before the stat block and the Plan in the side column

**Medium** (about an hour of work; confirmed in part, and corrected; the reviewer had it as high).

- **Where:** /e/CRE-301 (Myconid) and /e/NPC-005 at 1440x900; /e/ITM-001 at 1024; a record just made with New \> Settlement \> Create record.
- **What is wrong:** The side column's order is fixed: pictures, At a glance, Plan, stat block, details, item rules, treasure, party ties, secrets, rumours. With no picture the first thing is a dashed frame 176px tall. On a creature at 1440x900 the stat block, the one thing needed in a fight, starts at y=926, below the fold; on Captain Vaal at y=1057. When a record has no facts the next box reads only 'No further details recorded.' and on a newly made settlement it shows seven labels (Population, Ruled by, What people say, Region, Terrain, Danger, Wealth) with nothing beside them, which looks broken.
- **What to do:** In RecordTab's aside (EntityPage.tsx 523-534): put StatBlockPanel first for a creature or a person and PlanPanel first for a place, then At a glance, then pictures. With no picture show a one-line 'Add a picture' button that is still a drop target, not the 176px frame (RecordPictures.tsx 63-90). Leave out facts whose value is blank (EntityPage.tsx 139, also for the GM's own records, which that line does not filter today) and do not draw At a glance when no fact has a value.
- **What the check corrected:** Seen in the running app. True: the dashed 'Add a picture' frame is 176px and comes first; a creature and Captain Vaal show an 'At a glance' box saying only 'No further details recorded.'; a settlement made with New \> Create record shows seven bare labels (Population, Ruled by, What people say, Region, Terrain, Danger, Wealth) with no values. Wrong cause for the headline number: the stat block at y=926 (Myconid) and y=1057 (Vaal) at 1440x900 is because the whole side column drops under the lore there (codex-1), not because of the order inside it. At 1280 and 1920 wide the stat block starts at y=575, in view. Reordering alone would lift it to y=734 / 865 at 1440, and to y=289 at 1280. So the reorder helps, but 'high' belongs to codex-1; here it is medium.; the review's working folder
- **Code:** client/src/pages/EntityPage.tsx:523-534, 139, 592-600; client/src/components/RecordPictures.tsx:63-90

## codex-4. Secrets and Rumours sit in the 300px side column, which runs five times longer than the text beside it

**Medium** (about a day of work; confirmed by the check).

- **Where:** /e/SET-301 at 1100x800 (two columns), scroll down; the same at 1920.
- **What is wrong:** Ashvale has 6 secrets and 12 rumours. Each rumour has a 'Heard' tick, four True/Partly true/False/Not decided buttons and a GM note box, all squeezed into 300px. The side column ends about 5,600px down while the lore ends at about 1,340px, so below the text the wide left part of the window is blank for four screens and the GM scrolls a thin strip. On a person, the stat block is squeezed the same way (1,108px tall in 300px) beside a short description.
- **What to do:** As the reviewer says: move SecretsPanel, RumoursPanel and PartyTiesPanel out of the aside to under the lore in the main column, each a folded section with its count in the heading ('Secrets (6)', 'Rumours (12)'). Keep the aside for stat block or Plan, At a glance, pictures, connections, treasure. The wider stat block for short records can wait; do the move first.
- **Code:** client/src/pages/EntityPage.tsx:471, 523-534; client/src/pages/Mysteries.tsx:324; client/src/pages/Rumours.tsx:212

## codex-5. In the Codex sidebar the list of twelve worlds and realms pushes NPCs, Creatures and the other record lists off the bottom

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Any Codex page at 1440x900, the left sidebar.
- **What is wrong:** The sidebar's order is World (7 links), Worlds & Realms (12 nested realms and 'Manage worlds & realms'), then Records. At 900 tall only 'All Lore' of the Records group shows; Regions and Settlements, Landmarks and Buildings, NPCs, Factions and Cults, Shards and Artifacts, Creatures, Historical Events, Mysteries and Secrets and Relationships are all below the fold and need the sidebar scrolled. Those are the lists a GM opens most; the seven Ethereal domains are opened rarely.
- **What to do:** In navigation.ts put the 'Records' group (and 'Secrets and links') straight after 'World', and 'Worlds & Realms' last. That alone is S and puts all the lists in view at 900 tall. Folding realms deeper than depth 1 under a chevron is a second, M-sized step; do it only if the realm list still feels long at the bottom.
- **Code:** client/src/components/navigation.ts:92-128 (group order), 318-327 (withRealms); client/src/components/Layout.tsx:296-297

## codex-6. A record list forgets its filter when the GM opens a record and presses Back

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /browse/npcs: type 'hesk' in 'Filter by name', choose realm Kaelmar (2 rows), click a row, press the browser's Back.
- **What is wrong:** The list comes back with the filter box empty, realm 'All realms' and all 262 people. The address never changed while filtering (/browse/npcs). Looking through the people of one continent one after another means setting the filters again after every record. Sorting by a column is lost the same way.
- **What to do:** As the reviewer says: keep the filter text, realm, type, canon status, 'Include archived' in the address with useSearchParams (replace), e.g. /browse/npcs?q=hesk&realm=kaelmar, and read them back on load. Add the sort to the address as well if it is cheap (DataTable needs an onSort callback), else leave it for later.
- **Code:** client/src/pages/EntityList.tsx:115-130; client/src/components/ui/data.tsx:56

## codex-9. The new-record form asks where the place is three times, and choosing 'Inside' fills in neither of the other two

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /new?type=settlement: in 'Inside' pick 'The Central Bloom Country' (a region of Kaelmar).
- **What is wrong:** After the pick, Realm still says 'Oros' and the fact 'Region' ('Name the region or nation it belongs to') is still empty. The GM must set the realm by hand and type the region's name again, or the town is filed under the wrong realm and misses from Kaelmar's page and the Kaelmar filter. The parent's realm is only taken when the page was opened from an 'Add here' button.
- **What to do:** As the reviewer says, with one care: in the Inside picker's onChange set basics.realm to the picked record's realm (from the index) and fill the fact factsFromParent would fill ('Region' for a settlement) only where the GM has not typed anything yet, so nothing typed is overwritten. Put Realm after Inside with the hint 'Taken from where it is'.
- **Code:** client/src/pages/NewRecord.tsx:72-83, 96-100, 374-386

## codex-10. Pressing Edit opens on the filing fields; the description is a screen down, and 'Add field' fills the new fact with the word UNDEFINED

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /e/SET-320 (Coldwater) \> Edit, at 1440x900; then 'Add field' under At a glance.
- **What is wrong:** The editor's order is a notice, the save bar with 'Reason for change', Identity (name, type, realm, canon status, parent, aliases, five labels), At a glance, and only then Description, whose heading is at y=802 of 900. Nearly every edit is to the text. 'Add field' makes a row reading 'New field' and 'UNDEFINED'; the GM has to delete both words, and a fact left as UNDEFINED is silently not shown on the record.
- **What to do:** As the reviewer says: order the editor Description, DM notes, At a glance, Identity (keep the save bar on top). Make 'Add field' add an empty row with placeholders 'Fact, e.g. Population' and 'Value', call the button 'Add a fact', and do not save a row whose name is empty.
- **Code:** client/src/pages/EntityPage.tsx:888-999, 986

## codex-12. The NPC profile tab prints the word UNDEFINED beside every fact the lore does not give

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /e/NPC-005 \> 'NPC profile' tab.
- **What is wrong:** Under 'From your lore', Pronouns, Species / people, Appearance, Voice and mannerisms, What the NPC knows, Disguise or alternate identity and Game statistics each read 'UNDEFINED' in capitals. It is a programmer's word, it reads as a fault, and it fills the column a GM scans for what is known about the person.
- **What to do:** In Profile.tsx 178 and 278 show a dim dash with the title 'Your lore does not say' in place of the word UNDEFINED. In Atlas.tsx's Unplaced list leave out a placement line that begins 'UNDEFINED' (or pass it through the same cleaner the record page uses).
- **Code:** client/src/pages/Profile.tsx:178, 278

## codex-13. On a continent's page the 'Atlas' button opens Manage maps on another realm's map, and the page has no button to add a record to that continent

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /realm/kaelmar \> 'Atlas' (top right).
- **What is wrong:** The button goes to /atlas, the Manage maps page, which opened showing 'The Ethereal Realm', not Kaelmar. The GM asked for Kaelmar's map and got the upload-and-pins screen for a different place. The page's only buttons are Atlas and Graph: there is no 'New record' here, though this is the natural place to add a town to Kaelmar (the lists have the button).
- **What to do:** As the reviewer says: link the button to /atlas/explore/\<mapId\> for the map whose realm is this realm or the nearest one above it, label it 'Map', and hide it when no map covers the realm. Add a primary 'New record' button to RealmPage's header linking to /new?realm=\<id\>.
- **Code:** client/src/pages/WorldPages.tsx:126-136

## codex-14. The Relationships graph opens as one ring of boxes with lettering too small to read

**Medium** (about a day of work; confirmed by the check).

- **Where:** /graph (opens on The World); /graph?focus=SET-301 (More \> Graph on Ashvale).
- **What is wrong:** Every linked record is placed on one circle and the whole is shrunk to fit: about 200 boxes for The World, 110 for Ashvale, with names around 3px tall. Nothing can be read until the GM zooms and pans, and the zoom buttons are half below the fold at 900 tall. With 'Include mentions' unticked Ashvale still shows about 40 unreadable boxes in a third of the canvas. The filters are labelled 'Entity type' and 'Continent' where the lists say 'Type' and 'Realm'.
- **What to do:** First, as S: start with 'Include mentions' off, open zoomed so names are at least 11px with the focus record centred (a minimum zoom of about 0.7 at first; the GM pans outward), rename the filters 'Type' and 'Realm', and make the graph box no taller than the window so all zoom buttons show. Then, as the M part: group the ring by relationship ('Home of', 'Contains', 'Related to') with a label per group.
- **Code:** client/src/pages/Graph.tsx:132-139, 164, 173, 228-229

## codex-7. Record lists open in the order the records were filed, not by name, and spend columns on 'NPC' and 'CANON' repeated on every row while not saying where anyone is

**Low** (about an hour of work; confirmed in part, and corrected; the reviewer had it as medium).

- **Where:** /browse/npcs and /browse/all at 1440.
- **What is wrong:** The NPC list begins The Blind Seer, Vyrithar, Vyrathus, Old Vara, Captain Marrek Vaal: the hidden record number's order, which to the GM is no order. All Lore begins with twenty artifacts. To find a person by eye the GM must first click the Name heading. In the NPC list the Type column says 'NPC' 262 times and Canon says 'CANON' on nearly every row, yet nothing shows the town or group a person belongs to, which is what tells two half-remembered names apart at the table.
- **What to do:** In EntityTable pass initialSort={{ key: 'name' }} to DataTable. When the list holds one type, drop the Type column. Show an 'In' column from parent_id only on the place lists (Regions and Settlements, Landmarks and Buildings), where it is filled. For people, an 'In' column needs the server to add the 'Lives in' place to the summary: a separate M job, not part of this.
- **What the check corrected:** Seen in the running app: /browse/npcs opens The Blind Seer, Vyrithar, Vyrathus, Old Vara, Captain Marrek Vaal; All Lore opens with a run of artifacts; the Type column says NPC and Canon says CANON on every row (all 262 people are CANON). The sort fix is real and tiny: DataTable already takes an initialSort prop (data.tsx 49). What is wrong is the 'In' column: I asked the server and none of the 262 people has a parent_id (0 of 262; 32 of 34 settlements do). A person's home is a 'Lives in' relationship, not the parent, and the list's summary does not carry it. So the column as proposed would be empty for every person; filling it needs the server to add a home to the summary, which is M. Severity: the filter box and one click on Name already find a person, so low.
- **Code:** client/src/pages/EntityList.tsx:39-104; client/src/components/ui/data.tsx:56

## codex-8. When making a record, the warning that the name is already in the library appears below the fold, under the facts form

**Low** (about an hour of work; confirmed in part, and corrected; the reviewer had it as medium).

- **Where:** /new?type=settlement at 1440x900: type 'Ashvale' in Name.
- **What is wrong:** The card 'Already in your library? Link to one of these instead of making a second' is drawn after the whole 'Settlement facts' card, at y=958 in a 900-tall window. The GM types the name, sees nothing, and can press 'Create record' (which is in view) and make a second Ashvale.
- **What to do:** In NewRecord.tsx show the similar-names note directly under the Name field in the basics card instead of at line 272. Sort it so a record with exactly the typed name comes first, then names that start with it, and show at most three on one line: 'Already in your library: Ashvale (Settlement). Open it'.
- **What the check corrected:** Seen in the running app at 1440x900: with 'Ashvale' typed the 'Already in your library?' card is at y=958, below the fold, under the whole facts card. But the claim that 'Create record' is in view is wrong: it is at y=1169, below the warning. To press Next or Create record the GM must scroll, and the warning is the last thing above those buttons, so it is seen before a second Ashvale is made; what it costs is the facts typed before seeing it. A worse detail the reviewer missed: the exact match is last in the list (server order: The Hesks of Ashvale, The Founding of Ashvale, Ashvale Waygate, The Rift, Starting in Ashvale, Ashvale in One Page, then Ashvale), so the one-line form 'Ashvale (Settlement). Open it' needs the exact name sorted first.
- **Code:** client/src/pages/NewRecord.tsx:108-112, 272-283, 368-371

## codex-11. The 'DM only' badge on a record cannot be pressed, and revealing is under a tab called 'Player view', the same name as the eye button in the top bar that does something else

**Low** (about an hour of work; confirmed by the check; the reviewer had it as medium).

- **Where:** /e/SET-320: click the 'DM only' badge under the title; then the 'Player view' tab; compare the top bar's eye button, whose label is 'Player View'.
- **What is wrong:** Clicking 'DM only' does nothing (the tab stays on Record). To show a town to the players the GM must guess that 'Player view' is where the switch 'Players know this record exists' lives. The top bar's 'Player View' opens the players' handbook, so one name means two things. More has no reveal item either.
- **What to do:** As the reviewer says: rename the tab 'Reveal to players' (EntityPage.tsx 268) and make the header badge a button that opens it, for both 'DM only' and 'Revealed' (line 178). Keep 'Player View' for the top bar alone.
- **Code:** client/src/pages/EntityPage.tsx:178, 268; client/src/components/ui/badges.tsx:76-86

## codex-15. A record's tags can be added in bulk from a list but cannot be seen or changed on the record itself

**Low** (about an hour of work; confirmed by the check; the check was mostly by reading the code).

- **Where:** /browse/regions \> Select \> tick two rows: the bar offers 'Add tag' and 'Take tag off'. Then open one of them and press Edit.
- **What is wrong:** The editor has no tags field and the record page shows no tags; in code both appear only in debug mode. A GM who tags six towns 'visited' cannot afterwards see on a town that it carries the tag, or remove it there. The list's filter box does match tags, but nothing says so (its placeholder is 'Filter by name').
- **What to do:** As the reviewer says: show the tags input in the editor's Identity card for everyone (out of the debug block), show the record's own tags as small chips under At a glance linking to /search?tag=..., leaving out the automatic ones (realm/, cat/, status/, vis/), and change the list placeholder to 'Filter by name or tag'.
- **Code:** client/src/pages/EntityPage.tsx:601-609, 964-973; client/src/pages/EntityList.tsx:127, 150

## codex-16. On Mysteries and Secrets the form to add a mystery is at the bottom of the page, and the one button at the top says 'Update from drafts'

**Low** (about an hour of work; confirmed by the check).

- **Where:** /mysteries at 1440x900.
- **What is wrong:** The 'New mystery' title and question fields come after all the mysteries (y=2719 in this library) and before a long table 'Records with secret material'. A GM looking for 'add' at the top finds only 'Update from drafts', which does not say what drafts, or that it re-reads the worldbook's secrets and clues.
- **What to do:** As the reviewer says: a primary 'New mystery' button in the page header that opens the two fields at the top of the list; rename the other button 'Refresh from the worldbook' with a title saying it reads the worldbook's secrets and clues again and keeps the GM's own; change the empty text that names 'Update from drafts' to match; put 'Records with secret material' behind a fold.
- **Code:** client/src/pages/Mysteries.tsx:270-300

## codex-17. The same thing is called 'DM only' in one place and 'GM only' in the next, on one page

**Low** (about an hour of work; confirmed in part, and corrected; the check was mostly by reading the code).

- **Where:** /e/NPC-005: the header badge 'DM only', the lore box 'GM ONLY', the stat block's 'GM only', the 'DM notes' entry; the lists' Players column 'DM only'.
- **What is wrong:** Two names for one idea on a single record page make a new GM wonder whether they are two settings. In the client's pages 'GM only' and its variants are written about 48 times and 'DM only / DM notes' 9 times.
- **What to do:** Use GM throughout: 'GM only' in VisibilityBadge (badges.tsx 82-83) and Atlas.tsx 628; 'GM notes' in EntityPage.tsx 486, 516, 996-997 and Campaign.tsx 982, 2149; and also 'GM Screen' in navigation.ts 230, DmTools.tsx 1156, 1364, 1423 and Library.tsx 1165 (the Alt+D shortcut can stay). Update the same words in scripts/e2e-smoke.mjs, and check importer.ts still reads a 'DM notes' heading from old files.
- **What the check corrected:** Checked by reading the code only (severity low); I also saw 'DM only' in the header and 'GM only' in the stat block on the same record in my pictures. The counts are right: 9 'DM only / DM notes' against 48 'GM only' and its variants in the client. But the proposal's list is not 'GM throughout': the app also says 'DM Screen' (navigation.ts 230, DmTools.tsx 1364, 'Star NPCs to keep them on the DM screen' 1423, 'DM-added timeline events' 1156, the shortcut text 'Alt+D DM screen' in Library.tsx 1165). Changing the nine lines and leaving those keeps two names. The strings 'DM only / DM notes' are also in scripts/e2e-smoke.mjs and server/src/import/importer.ts, which must change with them or the smoke test fails.
- **Code:** client/src/components/ui/badges.tsx:82-83; client/src/pages/EntityPage.tsx:486, 516, 996-997; client/src/pages/Campaign.tsx:982, 2149; client/src/pages/Atlas.tsx:628

## codex-18. An item's Treasure panel shows a record's filing number in square brackets in the middle of a sentence

**Low** (about an hour of work; confirmed in part, and corrected).

- **Where:** /e/ITM-001 (Widow's Ring), the Treasure panel in the side column, 'Who wants it'.
- **What is wrong:** It reads 'Sister Elyra Vale \[NPC-006\], who must record it for the Order.' Record numbers are hidden everywhere else outside debug mode, and the name is not a link, so the GM cannot go to her from here. The same item also states its rarity three times (in the lore, in Treasure, and a Rules panel that says 'None of its own yet').
- **What to do:** In Treasure.tsx 341 and 355 render 'Where it turns up' and 'Who wants it' through the same Markdown and reference cleaner the lore uses, so 'Name \[ID\]' becomes a link on the name. Leave the two panels separate; if the repeated rarity bothers, hide the Rules panel's 'None of its own yet' text when the Treasure panel already gives a rarity.
- **What the check corrected:** The bug is real and seen in the running app: /e/ITM-001's Treasure panel reads 'Sister Elyra Vale \[NPC-006\], who must record it for the Order.', plain text, no link. Code: Treasure.tsx 341 and 355 print data.where and data.wants in a bare \<p\>. Rarity is said in the lore ('Uncommon, attunement') and in Treasure ('Uncommon'), and the Rules panel says 'None of its own yet. Give it a rarity', so two statements and one request, not three statements. The second half of the proposal, merging the Rules and Treasure panels, is a redesign of two components (Homebrew.tsx and Treasure.tsx) and not part of an S fix.
- **Code:** client/src/pages/Treasure.tsx:323-357; client/src/components/Homebrew.tsx:332
