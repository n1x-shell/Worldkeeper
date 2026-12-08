# A map picture of your own

Part of [the review of the app's screens and workflows](../UX_REVIEW.md). [Every part](README.md).

This part is from the look for gaps: nobody among the first twelve reviewers had used these screens.

**What the reviewer covered.** Went through, in the running app on port 4610 (table on 4611), with a 2000x1200 PNG made by script ("The Vale of Amber", five named places painted on it), a 1600x1200 town PNG, and 2400x1200 and 1000x600 replacements. (1) Empty library: wizard "Build my own world" through all six steps, picture chosen at "A map", Create my world; then Atlas tab (the map is there at once, one click), Manage maps, opened the table and looked at the handbook on a 390x844 phone before and after "Visible in player view". (2) Seeded library: Atlas tab -\> Manage maps -\> New map (dialog defaults, Create); three records pinned from the Unplaced list, two places with no record pinned with the label tool; marker panel (rename, linked-record picker, local map, DM only, Remove); drag-move a pin; a region and a route; a child map "Harrowmere town" linked to a record; pin -\> local map -\> down and back up in both Manage maps and Explore; Replace image (wider, and half-resolution); Abstract diagram kind; Delete map; Realm select; a second campaign to see the per-campaign chips; Explore GM tools (scale, Measure, Travel to a point, Hidden from players, Not yet discovered, fog toggle, Find a place); a map note (and a second browser profile to see whether it is kept); a live session started and ended; players' map on a phone (390x844), in a 1440 window, and the Table display at 1920x1080, with and without a live session; Manage maps at 1024x768. Steps counted, seeded library, from "I have a picture" to "players see where the party is on it": 1 Atlas tab (opens another world's map, full screen) -\> 2 "Manage maps" at the foot of the sidebar (Manage maps page) -\> 3 "New map" top right -\> 4 name -\> 5 change Parent map back to None -\> 6 Choose File -\> 7 Create map (dialog) -\> 8 "Visible in player view" (Manage maps, right column) -\> per place with a record: filter, Place, click the map, click the pin again, scroll, "DM only" (6 actions) -\> per place with no record: pin tool, click map, click the pin, scroll, type the name, click the pin again, scroll, "DM only" (8 actions) -\> 9 "Explore" (Explore page) -\> 10 scroll the sidebar to GM tools, type the scale -\> 11 "Travel to a point", click the map, "Travel" -\> 12 Campaign tab -\> Overview -\> "Open the table" (Campaign page) -\> 13 Live: start the session -\> 14 for every pinned record, open it in the Codex and reveal it, or its pin vanishes for players during the session. About 14 fixed actions on four pages plus 6 to 8 per pin, and nothing on any page says what the next one is. Not done or only partly: the table was opened through the API, not the Campaign page button; the per-campaign chips were looked at in Manage maps only, not in Explore; the published (GitHub Pages) handbook was not looked at; the "Draw its outline" tool in Explore was read in code but not drawn with; dark theme was not checked. Findings already reported by earlier reviewers were left out on purpose (pin panel two screens down, Unplaced list far from the map, GM tools at the foot of the Explore sidebar, new map missing from the sidebar list, the Atlas opening on the wrong map, the phone map opening zoomed in with its buttons under the header, the dark map on the second screen, "The handbook is empty" beside a visible map).

Each finding below was checked by a second reviewer in a copy of the app of its own. Where the check corrected a finding, the corrected proposal is the one printed, and what was corrected is said.

## ownmap-1. Pins the GM has shown to players vanish from the players' map the moment a session goes live, unless each pin's record has also been revealed; pins with no record never show during play

**High** (about an hour of work; confirmed by the check).

- **Where:** Explore (/atlas/explore/3): click Port Sable -\> "Hidden from players" (becomes "Shown to players") -\> "Not yet discovered" (becomes "Discovered by the party"). In Manage maps make the label pin "The Glass Tarn" visible too. Start a session. Players: http://\<host\>:4611/player/c/\<code\>/maps/3.
- **What is wrong:** With no session live the players' map showed my three shown pins. With the session live it showed none of them, only the party's flag in a dark map, and the handbook said "Explored: 0 of 0 places", though the GM's own map showed Port Sable lit and badged "Discovered". Port Sable came back only after I revealed its record in the Codex; the label pin and Harrowmere never did until the session ended. The GM's panel shows a small "DM only" badge beside "Shown to players" and says nothing about what that will do. At the table this is the moment the map is for, and the GM cannot see it happen from their own screen.
- **What to do:** In MapView.tsx:503 make a pin with no record id count as known (\`pin.entity_id == null \|\|...\`), as TableDisplay.tsx:176 already does. Because the players' data blanks the id of an unrevealed record, this brings back both label pins and shown pins of unrevealed records during play, and leaves the GM's Explore and the "Explored x of y" count unchanged. Then, in the Explore place panel (AtlasExplorer.tsx:175-244), when the pin is shown but the record is DM only, print one line under the buttons: "Players see this pin's name only. \[Reveal the record\]".
- **Code:** client/src/components/map/MapView.tsx:503-510; server/src/player/projection.ts:325-342; server/src/repo/exploration.ts:120-123; client/src/pages/AtlasExplorer.tsx:175-244

## ownmap-2. Turning on "Visible in player view" gives the players a map with no pins on it, and the full-screen map tells the GM "players see the whole map" even when players cannot see the map at all

**Medium** (about a day of work; confirmed in part, and corrected; the reviewer had it as high; the check was mostly by reading the code).

- **Where:** Manage maps (/atlas/3), right column: "Visible in player view". Then the players' handbook -\> Maps -\> The Vale of Amber. Also Atlas tab straight after the first-run wizard with a picture uploaded: sidebar, GM tools.
- **What is wrong:** Every pin is made hidden (placed from the Unplaced list, with the label tool, or by the wizard), and nothing says so when it is placed. So after pinning five places and switching the map on, the players' map had 0 pins. What players get depends on three switches in three places: the map (Manage maps only), each pin ("DM only" in the marker panel, or "Hidden from players" in Explore), and each record (Codex). Meanwhile Explore's GM tools read "No session is live: players see the whole map until one starts" on the wizard's map, which is not visible to players, and Explore has no switch for the map itself. The GM believes the map is out when it is not, or believes the places are on it when they are not.
- **What to do:** As the reviewer, trimmed to what is missing: (1) Manage maps, under the toggle (Atlas.tsx:464-473): "Players see this map with 0 of 5 pins. \[Show all pins\]". (2) Explore GM tools (AtlasExplorer.tsx:540): replace the fixed sentence with the map's state: "Players cannot see this map yet. \[Show it to players\]" or "Players see this map and 2 of 5 pins" (player_visible is already in /api/maps; the switch is the same PATCH Manage maps uses). (3) In Manage maps, after placing from the Unplaced list, keep the new pin selected so its "DM only" button is in view.
- **What the check corrected:** Ran it. True: every pin is created hidden (Atlas.tsx:127, AtlasExplorer.tsx:401); with the map switched on and all pins still hidden the players' map had 0 pins; Manage maps prints nothing under the toggle (b05_visible_on.png); Explore's GM tools said "No session is live: players see the whole map until one starts" on my map while it was NOT visible to players, and Explore has no switch for the map (b01_explore_default.png, sidebar text read out). Overstated: "nothing says so". Explore's legend has a row "Hidden from players 4" (tooltip "Hide them to see the map as players do"), placing a pin in Explore opens its panel with the button "Hidden from players", Manage maps draws hidden pins dashed and faded (Atlas.tsx:82), and the top bar has a player-view eye. So the GM is not blocked, but must find three switches in three places and is told a false sentence; that is medium, not high. I did not rerun the first-run wizard; the false sentence is the same code path (AtlasExplorer.tsx:540).
- **Code:** client/src/pages/Atlas.tsx:127 and :464-473; client/src/pages/AtlasExplorer.tsx:388-407 and :538-543; server/src/repo/maps.ts:19 and :41; client/src/pages/StartWorld.tsx:190-194

## ownmap-3. The New map dialog files the map under whichever map is open, and a map's name, parent and linked record can never be changed afterwards

**Medium** (about an hour of work; confirmed in part, and corrected; the reviewer had it as high).

- **Where:** Atlas -\> Manage maps (opens on The Ethereal Realm) -\> New map. Then the right-hand settings card of any map.
- **What is wrong:** "Parent map" starts on "The Ethereal Realm", so a GM who types a name, chooses the picture and presses Create map has put their world map inside another world's map without choosing to. On the next map it starts on the map just made, so a second top-level map becomes a child too (my diagram did). The settings card then offers Replace image, visibility, Realm, layers and Delete only: there is no Name, Parent map or Linked record field, so the mistake can only be undone by deleting the map and its pins and starting again. The wizard's map is named "Ambervale: the world" for good.
- **What to do:** Start "Parent map" on "None (top level)" (Atlas.tsx:293 pass null, or :687). Add three fields at the top of the settings card (Atlas.tsx:444): Name (saved on leaving the box), Parent map (the dialog's select, leaving out the map itself and its own local maps, because the breadcrumb loop at Atlas.tsx:138-144 would never end on a circle) and Linked record (EntityPicker). The server already accepts all three on PATCH /api/maps/:id.
- **What the check corrected:** Ran it; the facts are right. Atlas -\> Manage maps opens on The Ethereal Realm and New map starts with Parent map = "The Ethereal Realm"; after making my map the next New map started on "The Vale of Amber". The settings card has Replace image, visibility, Realm, layers, Delete only (a02_after_create.png), and I found no other place in the client that changes a map's name, parent or linked record (only player_visible, realm_id and scale_miles are ever patched: Atlas.tsx:467, :479, AtlasExplorer.tsx:385). Wrong on size: not high. The Parent field is in plain view in the dialog and a wrong parent only indents the map in the list; no main job is blocked. The lack of rename is a real gap. The proposed extra button on a pin ("Add a local map for this place") is a new flow and belongs with ownmap-7, not in an S.
- **Code:** client/src/pages/Atlas.tsx:293, :686-712 (dialog), :422-556 (MapSettings)

## ownmap-4. In Manage maps the marker panel keeps the last pin's name in its Label box, and leaving the box renames the pin now selected

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3): click the Harrowmere pin, then click the Port Sable pin, click in the Label box and click away (or tab through it).
- **What is wrong:** The panel is headed "Port Sable" and its linked record is Port Sable, but the Label box still reads "Harrowmere". On leaving the box the pin was saved with the label "Harrowmere", with no message. The GM ends up with two pins of one name and finds out from the players' map.
- **What to do:** \`\<MarkerPanel key={selected.id}...\>\` at Atlas.tsx:276.
- **Code:** client/src/pages/Atlas.tsx:275-285, :558-562, :590

## ownmap-5. A place with no record gets a pin called "Label" that is not opened for naming, cannot become a record from the map, and in the full-screen map cannot be clicked at all

**Medium** (about a day of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3): third unlabelled tool above the map (tooltip "Add a free label marker") -\> click the map. Then click the new pin; type in "Linked record". Then Explore (/atlas/explore/3) and click the same pin.
- **What is wrong:** The pin lands named "Label" and nothing opens. The GM must click it again, find the Marker panel below the settings card and type the name. Typing "Glass Tarn" in Linked record shows nothing at all: no "no record of that name", no offer to make one, so a record means leaving for New, making it, coming back and linking. In Explore the pin shows its name on hover but a click does nothing: it cannot be renamed, shown to players or removed there. Two of my five places took 8 actions each.
- **What to do:** In order of cost: (1) after the click, select the new pin and put the cursor in its Label box with the word selected (Atlas.tsx:127: use the row the POST returns, setSelected). (2) In EntityPicker.tsx:91, when nothing matches, show one row: "No record called 'Glass Tarn'. Make one" opening the New record form with the name filled in. (3) In Explore, a click on a pin with no record opens a short panel: Name, Shown to players, Remove. The "Name this place: \[Just a label\] \[Make a record\]" box at the pin can follow.
- **Code:** client/src/pages/Atlas.tsx:213-219 and :123-134; client/src/components/EntityPicker.tsx:38-47 and :91; client/src/components/map/MapView.tsx:856-859

## ownmap-6. The map's scale is never asked for, is set on a different page from every other map setting, and the Measure tool does not exist until it is set

**Medium** (about a day of work; confirmed by the check).

- **Where:** New map dialog; Manage maps settings card; Explore (/atlas/explore/3) sidebar -\> scroll to GM tools -\> "Scale... miles across".
- **What is wrong:** Neither the dialog, the wizard's map step nor the Manage maps settings card has a scale. It is one small box in Explore's GM tools, at 945 px down in a 900 px window. Until a number is typed there, the Measure button and the scale bar are simply absent from the map, so a GM has no sign that distances exist. The first "Travel to a point" says only that the party has no position; the second says "Set the map's scale (GM tools)", by which time the dialog is open over the box it means.
- **What to do:** As the reviewer. The first sentence alone ("Miles across (optional)" in the New map dialog and in the Manage maps card under Realm, saving \`scale_miles\`) is an S and removes most of the cost; the always-drawn Measure button and the scale box inside the Travel dialog are the M part.
- **Code:** client/src/pages/Atlas.tsx:686-741 and :474-492; client/src/pages/AtlasExplorer.tsx:524-537; client/src/components/map/MapView.tsx:972-973; client/src/components/map/JourneyDialog.tsx:125; client/src/pages/StartWorld.tsx:477-490

## ownmap-7. A new child map is not joined to its place's pin on the parent map; once joined, the pin can no longer be opened in the full-screen map, and the town map has no way up

**Medium** (about a day of work; confirmed in part, and corrected).

- **Where:** Manage maps on The Vale of Amber -\> New map: name "Harrowmere town", Parent map The Vale of Amber, Linked record Harrowmere, picture -\> Create. Then back on the Vale: click the Harrowmere pin -\> scroll to "Local map (drill-down)". Then Explore (/atlas/explore/3) and click the Harrowmere pin.
- **What is wrong:** Parent map and Linked record are both given, yet the Harrowmere pin on the parent stays unjoined. The GM must go back to the parent, click the pin, scroll the panel to a select at about 970 px down (below the fold at 900), and pick the town from a list of every map in the library, Oros's included; the panel then closes. After that, a click on the pin in Explore jumps straight to the town map, so Harrowmere's own panel (Shown to players, Discovered, Travel here) can only be reached through "Find a place". On the town map in Explore there is no link back up: the Maps list is flat and in the order the maps were made.
- **What to do:** (1) On Create with a parent and a linked record, if the parent has a pin for that record set its child_map_id and say "Joined to the Harrowmere pin on The Vale of Amber" (Atlas.tsx:722-733). (2) In Explore let a click open the place's panel as for any pin, with a first button "Open the map of Harrowmere" (MapView.tsx:856-859, button in AtlasExplorer.tsx:177). (3) Indent local maps under their parent in Explore's Maps list as Manage maps does (pass parent ids at AtlasExplorer.tsx:644, draw at MapView.tsx:1068-1082); a separate "‹ parent" link is then not needed.
- **What the check corrected:** Ran it. Made "Harrowmere town" with Parent = The Vale of Amber and Linked record = Harrowmere: the Harrowmere pin on the parent still had no local map (child_map_id null), no message. The "Local map (drill-down)" select was at page y=949 in a 900-high window, listed every map in the library, and the panel closed on choosing. In Explore one click on the pin went straight to /atlas/explore/4; Harrowmere's own panel is then reachable only through "Find a place" (c06_find_harrow.png, it does list it). Overstated: "the town map has no way up". Explore's sidebar Maps list shows "The Vale of Amber" one click away on the town map (same picture); what is missing is any sign that it is the parent: the list is flat and ordered by id (AtlasExplorer.tsx:644).
- **Code:** client/src/pages/Atlas.tsx:607-624 and :722-733; client/src/components/map/MapView.tsx:856-859 and :1068-1082; client/src/pages/AtlasExplorer.tsx:644

## ownmap-8. "Replace image" with a picture of a different size leaves every pin, region and route where it was in the old picture's pixels, so they land in the wrong places or off the map, with no warning

**Medium** (about a day of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3) -\> "Replace image" -\> choose the same map exported at half the size (1000x600 in place of 2000x1200).
- **What is wrong:** The picture changed and all five pins, the region and the road stayed at their old positions, now up and to the right of the picture and mostly outside it. Nothing was said. A better or smaller export of the same map is the usual reason to replace a picture, and the GM would have to drag every pin and redraw every outline.
- **What to do:** On upload to a map that already has a picture: if the new picture has the same shape (within 2%), in one transaction multiply x and y of every pin, every shape point and every trail stop by new width / old width, and say "Pins moved to fit the new picture". If the shape differs, ask before replacing: "The new picture is a different shape. Pins stay where they were and may need moving. Replace?"
- **Code:** server/src/routes/atlas.ts:86-100; client/src/pages/Atlas.tsx:446-463

## ownmap-9. The Unplaced list on the GM's own map is 48 places of another world, some with "Map placement: UNDEFINED unless described above", and a place pinned on one map is gone from the list for every other map

**Medium** (about a day of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3), right column "Unplaced locations (48)"; the same list under GM tools in Explore. In the wizard's library: "Millbrook" with a bare "Region:" under it.
- **What is wrong:** On a map of the Vale of Amber the list offers The Ashen Wastes, The Titan's Fall and 46 more from Oros, eleven of them with a line of the worldbook's own filler, and my three places only after typing in the filter. Setting the map's Realm changes nothing (48 before and after); only a Linked record narrows it, and that cannot be set after the map is made. A place is "unplaced" only if it has no pin on any map, so once Harrowmere is on the world map it cannot be chosen for a regional map.
- **What to do:** As the reviewer: list places with no pin on this map (pass the map id to /api/maps/unplaced, maps.ts:84) with a grey "on The Vale of Amber" beside those pinned elsewhere; when the map has a Realm show that realm's places first and the rest behind the existing "Show all realms" box; drop placement lines whose value is empty or begins "UNDEFINED" (maps.ts:110).
- **Code:** server/src/repo/maps.ts:79-113; client/src/pages/Atlas.tsx:651-684; client/src/pages/AtlasExplorer.tsx:296 and :603-617

## ownmap-10. Any change in the marker panel closes it, so naming, linking and showing one pin means clicking the pin and scrolling back to the panel three times

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3): click a pin, change Label (or Category, Layer, Linked record, Local map, or press "DM only").
- **What is wrong:** After each single change the panel disappears and the pin is deselected. To name a label pin, link it and show it to players I clicked the pin three times and scrolled to the panel three times. Nothing confirms the change was saved; the panel just goes.
- **What to do:** Hold the selected pin's id and take the pin from the fresh data after reload (Atlas.tsx:110, :275-285) instead of \`setSelected(null)\`; close only on the X or on Remove. Do it together with the key from ownmap-4.
- **Code:** client/src/pages/Atlas.tsx:275-285 and :562

## ownmap-11. A road cannot start or end on a pin: while drawing, a click on a pin selects it and the point is dropped without a word

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3): second unlabelled tool (tooltip "Draw route"), click the Harrowmere pin, a point between, the Port Sable pin.
- **What is wrong:** Only the middle click counted ("Click to add points (1)") and the Marker panel opened for Port Sable instead. Clicking just beside the pins, my three-point road was saved with two points because one click still fell on a pin. There is no undo for the last point, the banner is squeezed to four lines of two words beside the Label box, and a saved region or route cannot be renamed, reshaped or recoloured, only deleted. Roads between towns are the first thing a GM draws.
- **What to do:** As the reviewer: in Atlas.tsx:364, when \`mode.kind === 'draw'\` call onClickMap(m.x, m.y) instead of onSelect; add an "Undo" link beside the X that drops the last point; give the banner text \`whitespace-nowrap\` (or a min width) at Atlas.tsx:223.
- **Code:** client/src/pages/Atlas.tsx:222-239, :338, :358-369, :380-396

## ownmap-12. A pin or a region is deleted at one click with no question and no undo, while "Delete map" asks but does not say all that goes

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3): click a pin -\> "Remove"; the bin beside a region or route; "Delete map".
- **What is wrong:** "Remove" and the bin delete at once (no dialog, no message, no undo), and "Remove" sits beside "DM only", the button pressed most. "Delete map" asks "Are you sure? Delete map... and its markers? Encyclopedia records are not affected." It does not say that regions, routes and the party's trail and discoveries on the map go too, that its local maps are kept and become top-level maps, or that there is no way back.
- **What to do:** As the reviewer: after removing a pin or shape show "Port Sable's pin removed. Undo" (re-create the row from the copy held). If that proves awkward, use the existing \`ask\` as Explore does for outlines. Word the map dialog from the map's counts: "Delete 'The Vale of Amber'? Its 5 pins, 2 regions and routes and the party's trail on it are deleted. Its local map Harrowmere town is kept. Records are not touched. This cannot be undone."
- **Code:** client/src/pages/Atlas.tsx:269-272, :532-534, :544-553, :637-645; server/src/db/migrations.ts:337 and :349

## ownmap-13. The GM's own uploaded map opens brown and dim on the Atlas tab, because the party's fog is drawn by default even when no session is live

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Atlas tab after the wizard (or /atlas/explore/3 after New map). The cause is the switch "Show the party's fog here" in GM tools, far down the sidebar.
- **What is wrong:** A bright blue and sand map comes up as muddy brown and slate, with one faint pin. The same sidebar says "No session is live: players see the whole map", so the GM is looking at a darker map than anyone else will see, and nothing near the map says why. Switching the fog off shows the picture as uploaded. A GM's first sight of their own map in the app is the wrong colours.
- **What to do:** Start the switch off unless a session is live (set it once when /api/exploration/status first arrives, AtlasExplorer.tsx:301 and :518). When it is on, put a small chip on the map: "Dimmed where the party has not been. Show clear".
- **Code:** client/src/pages/AtlasExplorer.tsx:301, :323, :540-543, :680

## ownmap-14. With two campaigns, "Shown to: The Loose Thread, Second Table" lists the campaigns that do not see the map, and a pin's button reads "Not shown to everyone"

**Low** (about an hour of work; confirmed in part, and corrected; the check was mostly by reading the code).

- **Where:** Library with two campaigns. Manage maps (/atlas/3): switch off "Visible to everyone in player view"; click a pin and look at the foot of the Marker panel.
- **What is wrong:** The words "Shown to:" are followed by both campaigns' names as pale chips. That reads as a statement that both see it; in fact neither does until a chip is clicked, and the only sign of on is a small tick and a green edge. The same line appears under each hidden region and each pin, so the settings card fills with campaign names. The pin's button "Not shown to everyone" can mean hidden from all or shown to some.
- **What to do:** MapReveals.tsx:28: lead-in "Show only to:" and each campaign as a tick box. In both Atlas.tsx:628-632 and AtlasExplorer.tsx:191, with two or more campaigns use three states: "Hidden from all players" (hidden, no campaign ticked), "Shown to some campaigns" (hidden, one or more ticked), "Shown to all players".
- **What the check corrected:** Checked by reading the code only (low severity). True: MapReveals.tsx:28 prints "Shown to:" followed by a chip for every campaign, the ones not chosen only paler; Atlas.tsx:628 labels the hidden state "Not shown to everyone". Wrong detail: the reviewer says Explore "already uses" the words "Hidden from players"; with two campaigns Explore prints the same "Not shown to everyone" / "Shown to everyone" (AtlasExplorer.tsx:191). And "Hidden from players" would be untrue for a pin that one campaign has been given by chip.
- **Code:** client/src/components/MapReveals.tsx:23-53; client/src/pages/Atlas.tsx:471, :520-524, :625-636

## ownmap-15. "Your notes... Only this device keeps them" does not tell the GM that a map note is outside the library: it is not in backups and is gone in any other window

**Low** (about an hour of work; confirmed in part, and corrected; the check was mostly by reading the code).

- **Where:** Explore (/atlas/explore/3) sidebar: "Your notes" -\> Add -\> click the map -\> type.
- **What is wrong:** I pinned "Bandit camp here: ambush on day 2". The box says "Saved on this device". Opened in a second browser profile the note was not there: it is kept in the browser's own storage, not in the library. To a GM whose whole world is in this app on one computer, "this device" sounds like "saved"; they will write prep on the map and lose it with a restore, a second library window or a reinstall. The bin beside a note deletes it at once.
- **What to do:** For the GM (notesKey "gm"): hint "Scratch notes, kept by this app on this computer only: not part of your library, its backups or exports. Never shown to players." and box footer "Kept on this computer only, not in your library". Leave the players' wording as it is.
- **What the check corrected:** Checked by reading the code only (low severity). True: map notes are written to the browser's own storage (MapView.tsx:448-452 through writePref at :128), the hint reads "Only this device keeps them" (:707), the box says "Saved on this device" (:1133), and the bin deletes at once (:700). They are not in the library, so not in backups or exports. Overstated: "gone in any other window". That storage is shared by every window of the same browser or app on the same address; the note is missing in another browser, on another computer, after a restore or if the app's address changes. So the proposed words "this window only" would be wrong. The "Keep it: add to a record" link is a new feature, not a wording fix. MapView is also the players' map, so the new words must suit both or be passed in by the GM page.
- **Code:** client/src/components/map/MapView.tsx:448-452, :684-707

## ownmap-16. The "Abstract diagram (e.g. Ethereal Realm)" kind is unexplained, opens as an empty grey box, and in the full-screen map is a black sheet of unnamed dots

**Low** (about an hour of work; confirmed by the check).

- **Where:** Manage maps -\> New map -\> Kind: "Abstract diagram (e.g. Ethereal Realm)" -\> Create. Then Explore on that map.
- **What is wrong:** The only explanation is an example from the Oros worldbook, shown in every library. The new map is a blank grey rectangle with the same tools and a button "Upload map image", which if used turns it into an ordinary picture map without saying so. In Explore the diagram is a black rectangle and its pins are dots with no names until hovered, so as a diagram for players it shows nothing.
- **What to do:** As the reviewer: relabel the kinds "A picture of a map" and "A blank sheet for a diagram (pins and lines, no picture)"; on a blank sheet replace the button's surroundings with one line saying what it is and that uploading a picture turns it into a picture map; in MapView draw pin names always when the map has no picture.
- **Code:** client/src/pages/Atlas.tsx:697-702, :333-337, :371, :447

## ownmap-17. At 1024 wide Manage maps keeps three columns, so the uploaded map is a 354-pixel thumbnail in a tall empty box; at 1440 it still fills under a quarter of its card

**Low** (about an hour of work; confirmed by the check).

- **Where:** Manage maps (/atlas/3) at 1024x768 and at 1440x900.
- **What is wrong:** At 1024 the map list, the map and the settings stand side by side and the picture is drawn 354 by 212 pixels with blank space above and below it inside a card 540 tall; the place names painted on it cannot be read, so pins are placed by guess or after zooming. At 1440 the picture is 500 by 300 in a card 578 by 630. The map is the thing being worked on and gets the least room.
- **What to do:** Change \`lg:grid-cols-\[240px_1fr_300px\]\` to \`xl:\` at Atlas.tsx:187 so that under 1280 the three cards stack and the map has the full width; make the first fit exact (zoomSnap 0, or fit with a finer snap) so the picture fills the width of its box. Leave the select and the box height for later.
- **Code:** client/src/pages/Atlas.tsx:187, :331-332, :90-99

## ownmap-18. On the table display each pin's name is printed in large outlined type on top of the name already painted on the GM's picture, and the map cannot be sent to the display from the Atlas

**Low** (about an hour of work; confirmed in part, and corrected; the check was mostly by reading the code).

- **Where:** Table display: http://\<host\>:4611/player/c/\<code\>/table at 1920x1080 with The Vale of Amber chosen. The choice is made only in Live -\> Table display -\> "A map...".
- **What is wrong:** The map is shown whole and in its true colours, which is right. But a picture a GM uploads nearly always has its names on it, and the display writes "HARROWMERE" and "PORT SABLE" again, bigger, across the lettering and the road beside it. And while looking at the map in the Atlas the GM has no way to put it on the screen: they must go to the Live page, find the Table display section and pick the map from a select.
- **What to do:** Add to Explore's GM tools (AtlasExplorer.tsx:538, when a campaign is active) a button "Show on the table display" calling \`showOnDisplay(campaignId, { kind: 'map', map_id }, map name)\`. Treat the doubled names separately and later, as a per-map switch "Show pins as dots only" if the owner wants it.
- **What the check corrected:** Checked by reading the code only (low severity). True: the display writes every pin's name in large outlined type above its dot (TableDisplay.tsx:209-216), so a picture with painted names gets them twice; and nothing in the Atlas sends a map to the display. Wrong detail: the choice is not only in Live; the same Table display control is on the DM Screen (DmTools.tsx:1370). The tick box "the picture already has names" is a new per-map setting (new column, three readers), not an S and close to a new feature; the button is the real gap and is small because \`showOnDisplay\` already exists and already says why a map cannot be shown (TableDisplayControl.tsx:26-35).
- **Code:** client/src/player/TableDisplay.tsx:172-222; client/src/components/TableDisplayControl.tsx:26-35 and :70-83; client/src/pages/AtlasExplorer.tsx:520-620
