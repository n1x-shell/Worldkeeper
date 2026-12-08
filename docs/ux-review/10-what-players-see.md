# What players see

Part of [the review of the app's screens and workflows](../UX_REVIEW.md). [Every part](README.md).

**What the reviewer covered.** Went through, in the running app (GM app on 4510, table server on 4511, seeded library, then once more from the untouched seed): - The handbook with nothing revealed (home, menu, map, My Character) at 390 and 1440. - After revealing 25 records, 11 map pins, 4 timeline rows, 3 quests, a recap, a handout, 3 treasure rows and standing: every handbook page at 390x844, 820x1180 and 1440x900 on the campaign address /player/c/\<code\>/... and the main ones again on the plain address /player/... (home, all lore, places, people, a place's page, a person's page, map, quests, recaps, timeline, standing, treasure, handouts, calendar, realm page, search, print, character builder step 1, My Character with and without a code, two character sheets); a few at 1024x768. - Phone flows clicked through: open menu, My Character, Try another code, enter a code on the plain address, the map's Legend, open a place on the map. - A live session with a fight, a handout and rolls: the live cards over the home, map with fog, sheet and handouts at three sizes; hiding the turn order and what brings it back; the table display. - GM side: the campaign overview's handbook card at 1440 and 1024, Party -\> a character -\> the player's link (and what Copy link puts on the clipboard), Player View inside the GM app. - The table server's bare address and GM addresses (/, /codex, /campaign), a wrong record id, a lower-case campaign code. Not reached: the character builder beyond step 1 (steps 2-10 and "send to my sheet" read in code only); the sheet's Combat, Spells, Inventory, Features, Story, Thinning, Notes and Log tabs; the faction web, Around the World and Signs and Omens pages (no data for them); the Ethereal Realm map; printing itself; "Only campaign addresses on the table" switched on (read in code only); the published static handbook; dark theme. One seeded oddity not reported because it may come from my own API seeding: Party Treasure showed 140 gold pieces with a blank quantity and worth 1.

Each finding below was checked by a second reviewer in a copy of the app of its own. Where the check corrected a finding, the corrected proposal is the one printed, and what was corrected is said.

## players-1. On a campaign's own handbook address the handbook thinks every page is "World", so the side menus for Records, Campaign and My Character never appear and the map loses its controls

**High** (about an hour of work; confirmed by the check).

- **Where:** Table server, any page under /player/c/\<code\>/ (the address and QR code the GM is given on Campaign -\> Overview). E.g. http://\<host\>:4511/player/c/\<code\>/quests,.../maps,.../browse/all,.../me/\<code\>, at 820 and 1440 wide. Compare the same pages under /player/.
- **What is wrong:** The top bar always underlines World and the left menu always lists Home and the realms. A player on a tablet or laptop who presses Campaign lands on Quests and has no way to reach Session Recaps, Timeline, Faction Standing, Party Treasure, Handouts or Calendar: that menu is never shown (only the phone drawer lists them). Records shows no Places / People / Factions menu; My Character shows no Make a Character. On Maps the map is laid over the whole window instead of under the top bar: its Legend button and the buttons that switch maps sit hidden behind the top bar and cannot be pressed (measured at 390, 820 and 1440), there is no legend or map list at all, and the page gains a sideways scroll (document 812 wide on a 390 phone). On a phone, a place opened on the map has its name and its Close button hidden under the top bar. The plain address /player works properly, so the GM never sees this in Player View.
- **What to do:** As the reviewer says: in playerWorkspaceFor (client/src/player/categories.ts:84) strip the campaign prefix too, /^\\/player(\\/c\\/\[^/\]+)?(?=\\/\|$)/, add timeline to the Campaign list on line 87, and add cases for /player/c/X/maps, /player/c/X/quests and /player/timeline to tests/playerBundle.test.ts.
- **Code:** client/src/player/categories.ts:83-90 (playerWorkspaceFor); used at client/src/player/PlayerLayout.tsx:171-175

## players-2. "My Character" in a campaign's handbook is a dead end: it takes the campaign's code for a character code and "Try another code" comes straight back to the same message

**High** (about an hour of work; confirmed by the check).

- **Where:** Table server, phone: open http://\<host\>:4511/player/c/\<code\>, menu -\> My Character (address /player/c/\<code\>/me). Also reached from a character's page via "My campaign's handbook" and then My Character.
- **What is wrong:** The player sees "No character has the code ADRT3AUJ. Check it with your GM." (that is the campaign's code, which they never typed). Pressing "Try another code" reloads the same message; the box for typing a character code never appears, even when this phone already remembers their character. So a player who scans the campaign's QR code cannot get to their own sheet from the handbook at all; only the separate /player/me link works.
- **What to do:** As the reviewer says: rename the character route to me/:character in PlayerApp.tsx and read that in PlayerMe.tsx:39 (const { character: code = '' } = useParams()), so /player/c/\<code\>/me shows the code box or goes to the remembered character. Add a test for the campaign address.
- **Code:** client/src/player/PlayerMe.tsx:39 (const { code = '' } = useParams()); client/src/player/PlayerApp.tsx:92-107 (routes me and me/:code); client/src/App.tsx:108 (/player/c/:code/\*)

## players-4. The link the GM gives a player for their character is hidden under the sheet's "GM only" tab, and "Copy link" copies "/player/me/CODE", which is not an address anyone can open

**High** (about a day of work; confirmed by the check).

- **Where:** GM app: Characters -\> Party and Characters -\> pick a character -\> sheet tab "GM only" (ninth of ten tabs) -\> "The player's link".
- **What is wrong:** To hand a player their sheet the GM must find a section inside a tab named for things players must not see. Copy link puts only "/player/me/W9V4CYSX" on the clipboard (checked), with no computer address or port and no "copied" message; pasted into a chat it does nothing. There is no QR code here, though the campaign's handbook card has one. Four players means doing this four times.
- **What to do:** In PlayerLink (client/src/pages/Campaign.tsx:780-803) build the full address from /api/campaigns/\<id\>/handbook as HandbookAddress.tsx:45-46 does, http://\<address\>:\<port\>/player/me/\<character code\>, show it in full, copy that, and toast "Link copied". Move the section out of the GM only tab to the "For the GM" strip above the sheet (beside Player and Status), with a QR button. In The players' handbook card on the campaign overview list each character's name with its code and a Copy button, so one screen hands out everything.
- **Code:** client/src/pages/Campaign.tsx:780-803 (PlayerLink: const link = \`/player/me/${code}\`); client/src/components/HandbookAddress.tsx:41-46 (how the full address is built)

## players-6. During a fight the turn-order card covers the bottom half of a phone, and hiding it does not last: it reopens whenever anything at the table changes

**High** (about an hour of work; confirmed by the check).

- **Where:** Table server, phone 390x844, a live session with a running encounter: /player/me/\<code\> (also the map and every other page).
- **What is wrong:** The stack of cards (last roll, "The GM hands you something", turn order) is 417 px tall on an 844 px screen and sits over the character sheet, exactly when the player needs their abilities and attacks. Pressing the arrow to hide the turn order shrinks it to 200 px, but the next roll by any other player brought it back to 417 px (measured). At 1440 the same stack covers the party's own spot on the fogged map, and on a phone it hides the notice "Live session: places you haven't found yet are hidden".
- **What to do:** In PlayerLiveCard (LivePlay.tsx:123-125) reopen the turn order only when a fight begins (no fight on the last refresh, one now) or when it becomes this player's turn; keep the player's choice otherwise. Below 640 px wide start it collapsed to its header ("Round 1 · Ilse Varn's turn · Next: you"), which the card already has. Docking the stack elsewhere on the map page is a separate, larger change and can wait.
- **Code:** client/src/player/LivePlay.tsx:123-126 (useEffect on \[fight?.round, fight\] sets open again on every refresh); :145 (fixed stack)

## players-3. A player who types only the table's address gets the GM app's frame stuck on "Loading…" instead of the handbook

**Medium** (about an hour of work; confirmed by the check; the reviewer had it as high).

- **Where:** Table server: http://\<host\>:4511/ (also /codex, /campaign). The GM is led there by the toast after pressing Open the table: "The table is open: players on your network can reach it on port 4511".
- **What is wrong:** At the bare address the player sees the GM's top bar (Search, New, Help, Settings icons) and "Loading…" for ever; /campaign shows "No active campaign. Create or choose a campaign first." Nothing says where the handbook is. A GM reading the toast aloud ("go to my address, port 4511") sends every player to this screen.
- **What to do:** On the table server (mode 'player') redirect any address that is not /player..., /api/... or a static file to /player, in app.ts before the catch-all on line 98. Change the toast in HandbookAddress.tsx:25 to "The table is open. Give players the address or QR code in The players' handbook card." (the reply to /api/table has no campaign code, so pointing at the card is the small change).
- **Code:** server/src/app.ts:98 (every non-API address serves the whole app); client/src/components/HandbookAddress.tsx:27 (the toast)

## players-5. "Open the table" and the players' QR code are only in a card low in the right-hand column of the campaign's overview

**Medium** (about a day of work; confirmed by the check; the reviewer had it as high).

- **Where:** GM app: Campaign -\> Overview, right column, third card "The players' handbook" (under Getting started and At a glance). 1440x900 and 1024x768.
- **What is wrong:** This is the one switch that lets players in, and it is a small text button whose card starts 617 px down. At 1440x900 the QR code is cut by the bottom of the window; at 1024x768 the code, address and QR are all below the fold. Nothing in the top bar, the Live page or the sidebar's "For players" group opens the table; the top bar's radio icon appears only after it is already open. Same kind of fault as the town's Plan panel.
- **What to do:** Show the top bar's table control always (HandbookAddress.tsx:130-155, Layout.tsx:414): closed it reads "Share with players" and opens a pop-over with Open the table; open it shows the QR code, address, Copy and Close the table. Put an "Open the table" button in the Live page's Table display section where it now says "(open the table first)" (TableDisplayControl.tsx:101). Add "Players' handbook and links" to the sidebar's For players group (navigation.ts:176-179) pointing at the card. On the overview put the card above At a glance (Campaign.tsx:304-316).
- **Code:** client/src/pages/Campaign.tsx:316 (card placed third in the side column); client/src/components/HandbookAddress.tsx:130-155 (TableIndicator shows only when open); client/src/components/navigation.ts:176-179 (For players group); client/src/components/Layout.tsx:419

## players-7. Nothing on the handbook's first screen leads to the player's own character; on a phone it is the last group of a long menu

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Table server: /player or /player/c/\<code\> at 390x844; menu button top left.
- **What is wrong:** The home shows the handbook's title, last session, quests, realms, kinds and maps, with no link to My Character (0 links counted). On a phone the player opens the menu and scrolls past about 22 entries (the menu is 1127 px tall in a 736 px panel) to reach My Character at the bottom. At the table this is the page a player opens most.
- **What to do:** On the home's title card (PlayerPages.tsx:290-300) add a primary button: "My character" ("Open \<name\>" when this device remembers one, "Enter my character code" when not). In the phone drawer put the My Character group first (PlayerLayout.tsx:155-165 order, drawer only). The fixed bottom bar is a larger new piece and is not needed for this.
- **Code:** client/src/player/PlayerPages.tsx:281-300 (home title card); client/src/player/PlayerLayout.tsx:155-165 (workspace order), :330-339 (drawer)

## players-8. On a phone the map opens zoomed into the middle of the sea, with the party's places off the screen (and all dark during a live session)

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Table server, phone 390x844: /player/maps (the plain address, where the map's buttons do work).
- **What is wrong:** The map is made to cover the window, so on an upright phone a wide world map shows only its middle fifth: "The Black Tides" and some coast. The towns the party knows, and during a session the lit area around the party, are off to the side. With fog on, the first screen is almost entirely dark, with nothing to say where the party is.
- **What to do:** Give MapView's Viewport an optional opening centre and have MapExplorer.tsx pass it: the party's position when it has one (the last point of the trail, MapView.tsx:524), else the middle of the pins the player can see, else the map's centre as now; keep the cover zoom. Add a "Find the party" button beside the legend button while the party has a position.
- **Code:** client/src/components/map/MapView.tsx:167-183 (Viewport: setView(b.getCenter(), cover())); client/src/player/MapExplorer.tsx:128-146

## players-9. With nothing revealed the home says "The handbook is empty", yet Maps already shows the whole painted world with 35 named travel routes

**Medium** (about a day of work; confirmed in part, and corrected).

- **Where:** Untouched seeded library, table open: /player (home) and /player/maps; hover a dashed route.
- **What is wrong:** The GM reads "Your Dungeon Master hasn't revealed anything yet" and takes it that players see nothing. But the menu has Maps and Campaign (Calendar), the map shows both continents and every region name, and hovering a route gives "Hollow Refuge to the Crossroads of Fate: about three days, watched, usually safe": places and dangers the party has not met. During a live session the same routes stay bright across the fog and point at the hidden places. The empty card also gives no way to enter a character code or open the map.
- **What to do:** In the players' projection (server/src/player/projection.ts:343) send a route only when both its end points lie on pins the campaign can see (match a route's first and last point to a pin's position; routes that start or end on no pin stay as now), and under fog only when both are discovered. Reword the empty home (PlayerPages.tsx:224-234): "Nothing has been revealed yet. You can look at the map, make a character, or open your character with the code from your GM", with buttons Maps (when a map is visible), Make a character and My character. Leave the map's existing "Visible in player view" switch where it is.
- **What the check corrected:** Checked in the running app on a fresh seeded library with the table open and nothing revealed. /player says "The handbook is empty. Your Dungeon Master hasn't revealed anything yet. You can still read up on the classes and make a character." with two buttons, Species and Classes and Make a character; the top bar still offers Maps, Campaign and My Character. /player/maps shows the painted world, 0 pins and 35 routes; hovering the first gives "Hollow Refuge to the Crossroads of Fate: about three days, watched, usually safe". In the live-session picture the routes run bright across the fog. Code: projection.ts:343-344 sends every shape not marked hidden; a route carries no link to a place, only its points and label. What is wrong in the claim: the empty card does offer Make a character (it lacks the map and the character code); and the switch asked for already exists, Atlas -\> Manage maps -\> a map -\> "Visible in player view" (Atlas.tsx:464-472), so the third part of the proposal is a matter of where it sits, not a missing control. the review's working folder
- **Code:** server/src/player/projection.ts:343-344 (every shape not marked hidden is sent); client/src/player/PlayerPages.tsx:219-236 (empty home)

## players-10. On a tablet the character sheet's Damage, Heal and Temp buttons are squeezed on top of one another and cut off

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Table server, 820x1180: /player/me/\<code\>, the Hit points box at the top of the sheet.
- **What is wrong:** With the side menu open the box is too narrow: the buttons read "Damag", "Heal", "Temp" with icons overlapping the next button. These are the buttons a player presses most in a fight, on the device many players bring. At 1024 and at 390 they fit.
- **What to do:** In FullSheet.tsx:198 keep the phone layout (Hit points on its own full-width row, AC / Initiative / Speed in a row of three under it) up to the lg breakpoint, switching to the one-row grid only from 1024 px; and let HpStepper wrap (flex-wrap) so it can never clip. Starting the side menu collapsed on My Character is optional.
- **Code:** client/src/player/sheet/FullSheet.tsx:228 (HpStepper in the header grid); client/src/components/ui/data.tsx:149-171 (HpStepper: inline-flex, no wrap)

## players-11. In the character builder on a phone, "Next" is under a list of about 48 peoples: nearly six screens of scrolling after choosing the first one

**Low** (about an hour of work; confirmed in part, and corrected; the reviewer had it as medium).

- **Where:** Table server, phone 390x844: /player/builder, step 1 "Choose a people".
- **What is wrong:** The page is 4,739 px tall on an 844 px screen. A player taps Human at the top and sees nothing happen; the only way on is the "Next: Class" button at the very bottom, past every other species card. The step numbers at the top run off the right edge ("Skills" is cut) with no hint they scroll.
- **What to do:** Make StepNav (client/src/player/builder/parts.tsx:142) stick to the bottom of the scrolling page on phones: sticky bottom-0 with the panel's background and a top border, so Back and Next are always under the thumb on all ten steps. Give the step strip a fade at its right edge. Collapsing the other species is optional.
- **What the check corrected:** Checked in the running app at 390x844 on /player/builder. True: the step is 4,739 px tall, "Next: Class" is at 4,623 px, not sticky, under 49 species cards (Human, then "Other species in your rules"); the step strip is 768 px wide in a 366 px box, with "5 Skills" cut at the right edge. Not true: tapping Human does show a result at once (the card gets a tick and border, Progress goes to "1 of 10 steps", circle 1 fills, the summary bar reads Human); and Next is not the only way on, since the numbered circles at the top are buttons and tapping "2 Class" opens the class step. There is also a "Find a people" box above the list. So the player is slowed, not stopped: low. Code: StepNav at builder/parts.tsx:140-151. the review's working folder
- **Code:** client/src/player/builder/parts.tsx:140-151 (StepNav); client/src/player/builder/steps.tsx (people step list)

## players-12. "Print" under My Character prints the handbook, not the character

**Low** (about an hour of work; confirmed by the check; the check was mostly by reading the code).

- **Where:** Handbook menu: My Character -\> Print (/player/print). Phone drawer and the desktop side menu.
- **What is wrong:** A player looking to print their sheet picks My Character -\> Print and gets "Handbook · Print: choose what to print" with Table cards, Places, People, Factions. The sheet's own Print button is on the character page. Two things called Print, the one under My Character being about something else.
- **What to do:** Rename the menu entry "Print the handbook" and move it to the end of the World group (PlayerLayout.tsx:163), moving print from the character list to world in playerWorkspaceFor (categories.ts:88) so the right menu shows on that page. Label the sheet's button "Print my sheet" (PlayerMe.tsx:206).
- **Code:** client/src/player/PlayerLayout.tsx:160-164 (Print in the character workspace); client/src/player/PlayerMe.tsx:205 (the sheet's Print)

## players-13. A campaign's handbook never shows the campaign's name on a phone: the big title is the app's name

**Low** (about an hour of work; confirmed by the check).

- **Where:** Table server: /player/c/\<code\> at 390 and 820 wide (and the title card at any width).
- **What is wrong:** The home's heading reads "Player Handbook / The Worldkeeper". The campaign's name, The Loose Thread, appears only as small print beside the logo at 1024 and wider, and cut short in the phone drawer ("THE LOOSE THREAD · HAND…"). With two groups, a player cannot tell from the first screen whose handbook they opened. The browser tab reads "The Worldkeeper · The Loose Thread · The Worldkeeper".
- **What to do:** On a campaign address make the home heading the campaign's title (PlayerPages.tsx:293: info.campaign?.title ?? info.appName) under the eyebrow "Player handbook". For the tab, pass the announcer app = "\<campaign\> · Handbook" on campaign addresses (PlayerLayout.tsx:254) so the home reads "The Loose Thread · Handbook" and other pages "Quests · The Loose Thread · Handbook".
- **Code:** client/src/player/PlayerPages.tsx:284-285 (title={info?.appName...}); client/src/player/PlayerLayout.tsx:251-254 (subtitle hidden below lg); client/src/player/PlayerApp.tsx:44

## players-14. A place opened on the map says "You know of this, but little more." directly above several paragraphs about it

**Low** (about an hour of work; confirmed by the check).

- **Where:** Handbook map: /player/maps?place=SET-001 (tap Hollow Refuge), phone and tablet.
- **What is wrong:** The panel opens with the grey line "You know of this, but little more." and then shows Overview, Sites and services and Relevant people in full. The line is shown whenever the record has no opening summary, whatever else was revealed. It reads as a mistake and tells the player to expect nothing.
- **What to do:** As the reviewer says: in MapExplorer.tsx:73 show the line only when there is no summary and no revealed section (e.summary ? md(e.summary) : !e.sections?.length && \<p\>…\</p\>).
- **Code:** client/src/player/MapExplorer.tsx:73

## players-15. The home's realm cards all carry the same filler line, and the home lists a map with "0 places marked"

**Low** (about an hour of work; confirmed in part, and corrected).

- **Where:** Handbook home: /player or /player/c/\<code\>, sections "Worlds & Realms" and "Maps", any width.
- **What is wrong:** Four cards (Oros, Aetheris, Kaelmar, The Ethereal Realm) each say "What your party has learned of it." and "Explore"; on a phone they fill a screen and a half between the quests and the kinds of record, saying nothing. Under Maps, "The Ethereal Realm: 0 places marked" invites a tap onto a map with nothing on it. Meanwhile the newest handout and the party's standing are not on the home at all.
- **What to do:** When a realm has no introduction text, leave the filler paragraph out so the card is its header and "Explore" only (PlayerPages.tsx:403-405), two to a row on phones. Under Maps word an empty map "nothing marked yet" instead of "0 places marked". Drop the handout card from this finding.
- **What the check corrected:** Low severity; facts checked in the running app at 390 wide and in the code. True: the home shows "What your party has learned of it." four times (one per realm card, PlayerPages.tsx:404) and lists "The Ethereal Realm 0 places marked" under Maps. What is wrong: the cost to a player is small (a screen and a half of scrolling on a phone, a tap onto an empty map), and the "Newest handout" card is a new feature, not a fix to what is there. (top of the home).
- **Code:** client/src/player/PlayerPages.tsx:404 (r.line \|\| 'What your party has learned of it.'); client/src/player/PlayerPages.tsx:238-246

## players-16. Players are told about "Your Dungeon Master" on some screens and "your GM" on others

**Low** (about an hour of work; confirmed by the check; the check was mostly by reading the code).

- **Where:** Handbook: the empty home and an unknown record say "Your Dungeon Master"; My Character, Handouts, the builder and the wrong-code screen say "your GM".
- **What is wrong:** Two names for one person in the same handbook; the GM app itself says GM throughout. Small, but it is on the very first screen a new player sees.
- **What to do:** As the reviewer says: PlayerPages.tsx:226 "Your GM hasn't revealed anything yet." and :645 "Your GM may not have revealed it yet."
- **Code:** client/src/player/PlayerPages.tsx:226, :645; client/src/player/PlayerMe.tsx:63, :180
