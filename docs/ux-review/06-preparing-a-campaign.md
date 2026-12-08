# The campaign: preparing

Part of [the review of the app's screens and workflows](../UX_REVIEW.md). [Every part](README.md).

**What the reviewer covered.** Driven in the running app (seeded library, port 4470, 1440x900 and 1024x768) and read in code: /campaigns, /campaign (overview, which is where the app opens), /campaign/sessions, /session/1, /session/2 and a new /session/3 (Preparation, Recorded log, Recap, Review changes tabs; "Fill the empty prep fields"; every link on the "From the world" board), /campaign/adventures, /campaign/arcs, /adventure/1 (a bundled one) and /adventure/16 (one I made: Plan, Scenes, Flow diagram), /campaign/quests (added a quest), /campaign/handouts (new handout), /campaign/encounters and the hand-off to /tracker/2, /agendas, /rumours, /world-events, /campaign/standing, /campaign/faction-web, /campaign/regions, /campaign/treasure (rolled a hoard), /campaign/bastions, /campaign/calendar, /campaign/journal, /campaign/party-export, /campaign/return (module off: only the "switched off" notice), the Codex dashboard's campaign card, /campaign/live before a session is started, and the global search for an adventure. The job "prepare session 2 for Friday", walked end to end: 10 different pages (Overview, Sessions, Session 2, Adventures, the adventure, Encounters, Encounter Tracker, Quests, Handouts, Treasure) and about 29 clicks, not counting typing. About 10 of those clicks are only "get back to session 2" (sidebar Sessions, then the row; twice that after the tracker, which is in another workspace), because no page links back to the session. At the end the session page still said "None for this session yet" for the encounter I had prepared for it, showed nothing of the handout or the rolled treasure, and Friday's date sat in a field called "Played on". Not done: running a live session through to its end (so the Recorded log, Recap draft and Review changes tabs were seen empty only); the table/player side (port 4471 never opened); Bastions, Downtime, Calendar date-setting and Faction Standing were looked at but not worked through with real data; The Return and its module; phone width (390) was not tried, since this is desk prep; dark theme.

Each finding below was checked by a second reviewer in a copy of the app of its own. Where the check corrected a finding, the corrected proposal is the one printed, and what was corrected is said.

## campaign-1. The bundled world's 15 ready-made adventures cannot be reached from the campaign: Adventures says "No adventures yet"

**High** (about a day of work; confirmed by the check).

- **Where:** /campaign/adventures, /campaign/arcs, /campaign (At a glance: Adventures 0), /session/2 (Adventures in play). Seeded library with Oros added and the campaign "The Loose Thread" active.
- **What is wrong:** The library holds 15 adventures marked ready, 7 of them in an arc called "The Loose Thread", but they belong to no campaign, and the Adventures page lists only the active campaign's. So the GM sees "No adventures yet", the overview counts 0, and the session's "Put in play" list offers none of them. The only ways in are the global search (typing a title you already know) or typing /adventure/1. Because the app always opens with a campaign active, the unfiltered list is never shown. A GM who added the world to run its adventures will conclude there are none.
- **What to do:** As the reviewer says: on Adventures (and the arc view) add a section "From your library (15)" grouped by arc, each card with "Use in this campaign"; change the empty text to "No adventures in this campaign yet. 15 ready-made ones are in your library below."; on /adventure/\<id\> of an adventure in no campaign show a strip "Not in The Loose Thread yet. \[Use in this campaign\]"; offer library adventures in the session's Put in play list. Add: make "Use in this campaign" a copy (adventure, scenes, scene links) so a second campaign can use it too, and when the GM picks a source hook that already has a ready-made adventure, offer that adventure instead of creating a blank one.
- **Code:** client/src/pages/Campaign.tsx:1871 (list filtered by campaign), :1939 (empty text), :1457 and :1426-1443 (session board), :265 (overview count)

## campaign-2. An encounter prepared for a session cannot be tied to it, and preparing one drops the GM into the Live workspace with no way back

**High** (about a day of work; confirmed by the check).

- **Where:** /session/2 -\> Encounters card -\> "Prepare an encounter" -\> /campaign/encounters -\> type a title -\> "Prepare encounter" -\> /tracker/2
- **What is wrong:** From session 2's prep I followed "Prepare an encounter". It leads to the general Encounters list, then to the Encounter Tracker, where the top bar switches to Live and the Campaign sidebar is gone. The tracker's only link is "All encounters". Back on session 2 the card still reads "None for this session yet. Prepared and not yet run:" with a count badge of 2. In code an encounter gets its session only when it is created inside a running live session, so during prep this sentence can never become false. The GM cannot tell which encounters are Friday's.
- **What to do:** The reviewer's, plus one part. On the session's Encounters card: a title box and "Prepare for this session" (creates the encounter with this session's id, opens the tracker); on each row under "Prepared and not yet run" a button "Use in this session"; the badge counts this session's encounters only. In the tracker header show "Back to Session 2 prep" beside "All encounters" when the encounter has a session. Added: in live mode, list in the Encounter picker this session's encounters first and then the campaign's other prepared encounters (Live.tsx:139), setting the session on the one chosen.
- **Code:** client/src/pages/Campaign.tsx:1344-1371 (card), :1817 (encounter created without a session); client/src/pages/Live.tsx:209 (the only place a session is set)

## campaign-3. Nothing made for a session leads back to it: each side trip costs two or more clicks to return, and the session is not in the sidebar

**Medium** (about a day of work; confirmed in part, and corrected; the reviewer had it as high).

- **Where:** From /session/2 to /adventure/16, /campaign/quests, /campaign/handouts, /campaign/treasure, /tracker/2, and back
- **What is wrong:** The session's prep page sends the GM out to seven other pages (Adventures, Quests, Encounters, Mysteries, Faction Agendas, Treasure, the Atlas). None of them has a link back. The return is always sidebar Sessions, then the row (from the tracker: Campaign, Sessions, the row). In my walk about 10 of 29 clicks were this. The desktop app has no Back button in its top bar, and the adventure, session and tracker pages have no "up" link to their lists either. Handouts and rolled treasure cannot be attached to the session at all, so the session page never shows them.
- **What to do:** Do the navigation part: (1) in the Campaign sidebar under Overview add an item "Next session: 2 · What the Hum Wants" (the live session, else the lowest-numbered planned one), built in Layout.tsx the way the Atlas's map list is (Layout.tsx:252); (2) make the campaign name above the session title a link, shown as "The Loose Thread › Sessions"; add "‹ Adventures" above the title on /adventure/\<id\>; on the tracker add "Back to Session N prep" when the encounter has a session (see campaign-2). Leave the Handouts card and "Copy to session 2's prep" on Treasure as separate, later items.
- **What the check corrected:** Seen in the running app and read in code. True: /adventure/\<id\> has no link at all in its body (I listed the links: none); the tracker has only "All encounters"; the session header's "THE LOOSE THREAD" line is plain text, not a link (Campaign.tsx:1558-1560); the top bar has no Back button (picture 01_home_1440.png); the Campaign sidebar has no entry for a session; Handouts.tsx has no mention of a session and Treasure's only action on a roll is "Add to the party's treasure" (Treasure.tsx:190). Overstated: the return is two clicks (sidebar Sessions, then the row), which slows but does not stop anything, so not high; the browser history does work (my goBack returned to the page before); and there are ways back from play: the live header has "Prep notes" -\> /session/2, the No live session card has "Open its prep", the dashboard has "Prep the next session". The "10 of 29 clicks" count cannot be checked. The proposal mixes a navigation fix with two new features (a Handouts card on the board, copying a rolled hoard into a session's prep).
- **Code:** client/src/components/navigation.ts:138-146; client/src/pages/Campaign.tsx:1557-1566 (session header), :1998 (adventure header), :1465-1494 (board); client/src/pages/Treasure.tsx; client/src/pages/Handouts.tsx

## campaign-4. The app opens on the campaign Overview, which is a settings form and says nothing about the next session

**Medium** (about a day of work; confirmed by the check; the reviewer had it as high).

- **Where:** / (redirects to /campaign when a campaign is active) and /campaign
- **What is wrong:** On launch the GM sees a "Getting started" list about Codex chores, then a form (Title, Status, Starting date, Premise, Players, Notes) and, on the right, counts, the players' handbook QR code and "Campaign-specific world changes". The next session, its date and how far its prep has got appear nowhere. The only way on is a plain button "Sessions (2)" at the top right. The card that does answer "what next" (Next session, Latest session, "Prep the next session", "Go live") exists, but on the World Dashboard in the Codex workspace, which the app no longer opens on.
- **What to do:** As the reviewer says: a "Next session" band at the top of /campaign above Getting started ("Session 2 · What the Hum Wants · planned date · prep N of 11 written") with "Open prep" (primary) and "Start live session", and "Last played: Session N" beside it; the form moves lower under a heading "Campaign details"; At a glance and the handbook card stay at the right. Then drop the header's "Sessions (N)" button, which the band and the sidebar replace.
- **Code:** client/src/pages/Campaign.tsx:235-320; client/src/pages/Dashboard.tsx:252-355 (the card to reuse); client/src/components/Layout.tsx:223 (the redirect)

## campaign-5. A session cannot be given a planned date: the only date field is "Played on", free text, and it takes the word "Friday"

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /session/2 header; /campaign/sessions
- **What is wrong:** To prepare for Friday the GM looks for a date. The header of a session not yet played offers "Played on" (a plain text box with the hint YYYY-MM-DD, no date picker) and "Who was there" with a tick box per character. I typed "Friday"; it was saved and shown beside the "Planned" badge. After I typed 2026-12-11 the Sessions list showed status "planned" with "Played 2026-12-11", which reads as a contradiction. The date shows nowhere else (not on the overview, dashboard or calendar).
- **What to do:** As the reviewer says: while the session is planned, label the field "Planned for" and make it a date input; once live or played, "Played on". "Who is coming" before play, "Who was there" after. Sessions table column "Date", shown as "Fri 11 Dec". Header line "Planned for Fri 11 Dec" in place of "Not played yet". Added: when a session is started, set the date to today even if a planned date was there (routes/campaign.ts:389), and keep showing an old value that is not a date (such as "Friday") as text so it is not silently lost.
- **Code:** client/src/pages/Campaign.tsx:1603-1605 (field), :1570 (header line), :1022 (table column), :1608 and client/src/pages/PartyProgress.tsx:297 (attendance)

## campaign-6. "Prepare next session" makes a new session at once, and a session, an adventure or a campaign can never be deleted

**Medium** (about a day of work; confirmed in part, and corrected).

- **Where:** /campaign/sessions -\> "Prepare next session"; /session/3; /adventure/16; /campaigns
- **What is wrong:** With sessions 1 and 2 both still "planned" and unwritten, I pressed "Prepare next session" expecting to open session 2's prep. It created an empty, untitled Session 3 without asking and opened it. There is no Delete on a session page or in the Sessions table, so the stray row stays for good. The same holds for an adventure made by mistake (status can be set to "shelved", nothing more) and for a campaign. A session's status also cannot be set by hand: a session played on paper before the GM had the app stays "planned", and "Go live" keeps offering it ("Session 1 is prepared and ready to run", with 0 of 11 prep fields written).
- **What to do:** Rename the button "New session"; when a planned session exists ask first: "Session 2 is planned and not played. Open its prep, or add Session 3?". Add "Delete session" (confirmed, refused once it has a log) on the session header and as a bin on each Sessions row, as the Encounters table already has; add "Delete adventure" on the adventure page. Add a status control on the session header (Planned / Played) so a session run on paper can be marked played. For campaigns, drop the "Archive" button from the proposal (the status exists on the Overview); instead show the status as a small select on each card in All Campaigns, and add "Delete campaign" there behind a typed confirmation.
- **What the check corrected:** Seen in the running app. With sessions 1 and 2 both planned, "Prepare next session" made an untitled Session 3 at once and opened it (/session/3). The session page's buttons are Start live session, Pick, Everyone, the four tabs and Fill the empty prep fields: no delete, and the Sessions table has none. The adventure page's buttons are the three tabs and Add clue; status goes no further than "shelved". /campaigns offers Create, Open, Export, Import: no delete. A session's status has no control and is never sent (Campaign.tsx:1516-1526); /campaign/live read "Session 1: The Dead Man at the Crooked Nail is prepared and ready to run." with nothing written. Server delete exists for all three (mountCrud). Wrong detail: a campaign CAN be archived already; the Overview's Status box offers planning, active, paused, completed, archived (Campaign.tsx:260), so "Archive on a campaign card" is not missing, only far from the list. the review's working folder, the review's working folder
- **Code:** client/src/pages/Campaign.tsx:1001-1009 (button), :1516-1527 (status never sent), :1996-2014 (adventure header), :176-212 (campaign cards); client/src/pages/Live.tsx:88; server/src/routes/campaign.ts:396 (delete exists on the server)

## campaign-7. The session's prep is eleven equal text boxes, several of which repeat cards lower on the same page, and "Fill the empty prep fields" writes filler

**Medium** (more than a day of work; confirmed by the check).

- **Where:** /session/2, Preparation tab
- **What is wrong:** "Your prep" is a grid of 11 boxes of the same size with no order of importance: Goals and stakes, Planned scenes, Previous session recap, Current party location, NPC notes, Read-aloud, Clues, Encounter references, Treasure, Possible consequences, Open questions. Below it, "From the world" shows cards for the same subjects (Where the party is, Likely NPCs, Clues to find, Encounters, Adventures in play with their scenes, Tables). So the party's place, the NPCs, the clues, the encounters and the scenes each exist twice, once as text and once as a card, far apart. The progress note "0 of 11 written" counts boxes, so a session with an adventure, an encounter and a quest ready still reads as nearly unprepared. Pressing "Fill the empty prep fields" put "Millbrook" in Current party location and "Treasure tool: From the SRD and your books, levels 1-4." in Treasure, which is no help at the table. At 1024 wide the boxes fill two full screens before the first card.
- **What to do:** Step 1 (S): put the "From the world" cards above "Your prep" so the party's place, encounters and adventures in play are on the first screen; drop the "Treasure tool:..." line from the fill (Briefing.tsx:37) and do not copy the place name into a box that repeats the card; replace "N of 11 written" with a checklist line "Date set · Adventure in play · 1 encounter · Goals written". Step 2 (L, the reviewer's): pair each card with its note in one row (Where the party is + note; Likely NPCs + NPC notes; Clues to find + Clues; Encounters + note; Adventures in play + Planned scenes; Tables and treasure + Treasure), with three free boxes full width on top: Goals and stakes, Read-aloud, Open questions and consequences.
- **Code:** client/src/pages/Campaign.tsx:1031-1043 (the boxes), :1622-1661 (layout), :1553 (the count); client/src/pages/Briefing.tsx:29-48 (the fill, :37 the treasure line)

## campaign-8. The sidebar group called "Prep" does not hold session prep, and the Campaign sidebar's groups do not match what the pages do

**Medium** (about an hour of work; confirmed by the check).

- **Where:** Campaign sidebar on any campaign page
- **What is wrong:** A GM about to prepare looks under "Prep" and finds Encounters, Faction Agendas, Rumours and World Events. The session's Preparation page is under "Campaign" -\> Sessions -\> a row. World Events is not prep at all: it is a read-only log of what has changed in play. Treasure, where hoards are rolled for a session, is under "World state". The sidebar has 20 items in five groups and its last item is cut off at a 900-high window.
- **What to do:** Regroup in navigation.ts. "Campaign": Overview, (Next session, see campaign-3), Sessions, Session Journal, Calendar, All Campaigns last. "Prepare": Adventures, Encounters, Quests, Handouts, Treasure, Rumours. "The world moves": Faction Agendas, Faction Standing, Faction Web, State of the World, The Return (when its module is on), World Events, Bastions and Downtime. "For players": What the Party Knows.
- **Code:** client/src/components/navigation.ts:136-180

## campaign-10. "Open the Atlas" on the session's "Where the party is" card opens Manage maps, not the map

**Medium** (about an hour of work; confirmed in part, and corrected).

- **Where:** /session/2 -\> card "Where the party is" -\> "Open the Atlas"
- **What is wrong:** The GM wants to see where the party stands. The link lands on /atlas, the "World Atlas: upload your maps and place locations on them" management page, open on the first map in the list (The Ethereal Realm), not the map the party is on. This is the same wrong turn as the owner's first reported fault, from the other side: the full map view is at /atlas/explore.
- **What to do:** At Campaign.tsx:1185 point the link to /atlas/explore, with ?place=\<the party's place\> when the briefing has its record id, and label it "Show on the map". Leave Live.tsx:659 as it is, but reword it "Add a map in the Atlas" so it says what it does.
- **What the check corrected:** Seen in the running app: on /session/2 the card "Where the party is" has the link "Open the Atlas", which lands on /atlas, the page "World Atlas: Upload your maps and place locations on them", open on The Ethereal Realm, not the party's map (Campaign.tsx:1185). The Atlas tab itself opens /atlas/explore (navigation.ts:212), so this link does disagree with the tab. Wrong detail: the link in live mode (Live.tsx:659) is not "identical"; it is the action of the empty state "No maps yet.", where the page for adding maps is the right place to send the GM. Live mode's real map link already goes to /atlas/explore/\<map\> (Live.tsx:677). The explorer already takes ?place=\<record\> to select a pin (AtlasExplorer.tsx:306), so selecting the party's place is cheap.
- **Code:** client/src/pages/Campaign.tsx:1185; client/src/pages/Live.tsx:659

## campaign-13. Rumours puts all 1,155 rumours on one page, each with an open note box

**Medium** (about a day of work; confirmed by the check).

- **Where:** /rumours
- **What is wrong:** The page lists every rumour in the library in one scroll (1,155 tick boxes counted on the page), each row with "Heard", four truth buttons and an always-open "GM note" box, so about eight fit on a screen. For Friday the GM needs the handful about where the party is; the page opens on the whole world with no filter set. The button "Update from handbook" does not say what it will change.
- **What to do:** Open the page with About set to the party's current place, shown as a chip "About: Millbrook ×" (add the region as a second record if the list call is extended to take two). Show 50 at a time with "Show more". Collapse the GM note to a small "Add note" link until it has text. Rename the button "Bring in new rumours from the records" with a hint under it that nothing of the GM's is overwritten.
- **Code:** client/src/pages/Rumours.tsx:123-137 (header and button), :190-210 (the list)

## campaign-9. "Story Arcs" is the Adventures page again, and an arc cannot be made there

**Low** (about an hour of work; confirmed by the check; the reviewer had it as medium).

- **Where:** /campaign/arcs and /campaign/adventures
- **What is wrong:** Both pages show the same form ("Blank adventure" / "...or start from a source hook") and the same cards. Arcs only adds a heading per arc ("No arc"). There is no way to create or name an arc on the Story Arcs page: an arc exists only as words typed into the "Story arc" box on each adventure, so a spelling difference makes two arcs. The GM gets two sidebar entries for one list and looks in vain for "New arc".
- **What to do:** Remove the "Story Arcs" sidebar item and send /campaign/arcs to /campaign/adventures. On Adventures add a switch at the top right, "Group by arc" (remembered, on by default once any adventure has an arc). On the adventure page make "Story arc" suggest the arcs already in use (a datalist) so an arc is picked, not retyped.
- **Code:** client/src/pages/Campaign.tsx:1869-1943 (one component, byArc flag), :2010-2012 (free-text arc); client/src/components/navigation.ts:151

## campaign-11. Faction Agendas is mostly not agendas: a relations grid and an influence panel fill it, repeating Faction Web

**Low** (about a day of work; confirmed in part, and corrected; the reviewer had it as medium).

- **Where:** /agendas, /campaign/faction-web, /campaign/standing
- **What is wrong:** Faction Agendas is 1,870 pixels tall at 1440 wide. The agenda part is one form and "No plans yet"; the rest is "How factions feel about each other" (three grids) and "Influence by region". Faction Web, in another sidebar group, draws the same alliances and enmities as a diagram with reveal switches. Faction Standing, a third page, opens as a list of every faction in the library at "Neutral, Renown 0" with unlabelled buttons "-2 – + +2 +3". Three pages share the word "Faction" and the GM cannot tell which one answers "who is doing what before Friday".
- **What to do:** Move "How factions feel about each other" and "Influence by region" from Faction Agendas to Faction Web as a second tab ("Diagram" / "Grid"), leaving Agendas with the add form and the plan cards. On Faction Standing, when the party has no Renown anywhere, show "The party has no standing yet. Track a faction to begin." under the existing "Track another faction..." box, with a "Show all 30 factions" link, in place of the full list; put the word "Renown" directly before the buttons. Give each of the three pages a one-line note saying what the other two are for.
- **What the check corrected:** Seen in the running app. /agendas at 1440 wide is 1,796 px tall: the add form and "No plans yet / Factions in the library: 30." end by about y=320, "How factions feel about each other" runs from 353 to about 1,690, "Influence by region" from 1,707. /campaign/faction-web shows the same alliances and enmities as a diagram with reveal switches. /campaign/standing opens on all 30 factions at Neutral, Renown 0 (Standing.tsx:61-63). Overstated: the agenda form and any plans come first on the page, so nothing is hidden or pushed down; the grid is extra length below, not an obstacle. The Renown buttons are not unlabelled: they show "-2 − + +2 +3", each has a name ("-2 Renown" and so on), and "Renown 0" is written on the same row, though far to the left. So the cost is three like-named pages and a long empty-looking Standing list: low. the review's working folder
- **Code:** client/src/pages/Rumours.tsx:259 (the grid card shown on Agendas); client/src/pages/DmTools.tsx (agendas page); client/src/pages/ReturnAndWeb.tsx (Faction Web); client/src/pages/Standing.tsx:61-63 (falls back to every faction)

## campaign-12. One thing has several names: faction plans or agendas, world changes or events, DM or GM, player journal

**Low** (about an hour of work; confirmed by the check; the check was mostly by reading the code).

- **Where:** /campaign, /agendas, /world-events, /session/2 (Review changes tab), /campaign/quests, /adventure/16 Scenes tab, Codex dashboard
- **What is wrong:** Seen side by side: the overview counts "Faction plans", the sidebar says "Faction Agendas", the page's button is "Add plan". The same rows of in-play changes are "Campaign-specific world changes" on the overview, "World Events" in the sidebar, "Campaign world events" on the dashboard and "Review changes" on a session. The red box on quests and scenes is headed "GM ONLY" and directly under it "DM NOTES"; World Events has "DM-added timeline events". Quests says ticking "Players see" puts a quest in "the player journal", a name used nowhere else (the players' side is "The Players' Handbook" and "What the Party Knows"). Starting play is "Live session", "Start live session", "Go live" and "Live mode". Each pair makes a new GM wonder whether these are two things.
- **What to do:** As the reviewer says: "Faction Plans" for the sidebar item and page title; "Changes in play" for the overview card, the sidebar item and the dashboard card (the session tab stays "Review changes"); "GM notes" for every "DM notes" and "Your timeline events" for "DM-added timeline events"; on Quests "Tick 'Players see' to show a quest in the players' handbook."; "Start live session" on every button that starts one. Also decide "GM Screen" or keep "DM Screen" as a known term, once.
- **Code:** client/src/pages/Campaign.tsx:912, :982, :2149, :266, :324, :243, :1590; client/src/pages/DmTools.tsx:1132, :1156; client/src/components/navigation.ts:160-162; client/src/pages/Dashboard.tsx:340-345

## campaign-14. Search shows an adventure's text as raw code after it has been edited

**Low** (about an hour of work; confirmed in part, and corrected).

- **Where:** Ctrl+K, type "Lamplighter" (seeded library)
- **What is wrong:** In the search box the result "The Long Way Out — Adventure" shows its snippet as {"premise":"The Lamplighter is himself again... : the stored data, braces and quotes included. Other adventures show plain text. The GM reads code where a sentence should be.
- **What to do:** In both places (campaigns.ts:187 and search.ts:108) index an adventure as plain text: the values of its fields (premise, hook, stakes, clue texts and so on) joined by line breaks, not the JSON. Do the same for a session's prep (campaigns.ts:279, search.ts:97). Rebuild the search index once on upgrade so existing libraries are corrected.
- **What the check corrected:** The fault is real and I saw it: Ctrl+K, "Lamplighter", last result "The Long Way Out - Adventure" with the snippet {"premise":"The Lamplighter is himself again.... But two details are wrong. It does not need an edit: it showed in the fresh seeded copy before I touched anything, and was the same after I edited that adventure. And the cause is not a difference between save and rebuild: both index the raw stored JSON (server/src/repo/campaigns.ts:187 uses JSON.stringify(r.data); server/src/repo/search.ts:108 passes a.data, which is the same JSON text). Other adventures look clean only because the matched word falls in the middle of the text, so the snippet does not reach the opening brace and field name. Sessions have the same fault for their prep (campaigns.ts:279 and search.ts:97).
- **Code:** server/src/repo/campaigns.ts:187 (JSON.stringify(r.data)) against server/src/repo/search.ts:108

## campaign-15. The session's "Moving soon" card lists calendar festivals but its link goes to Faction Agendas, and the treasure link is labelled like a sentence fragment

**Low** (about an hour of work; confirmed by the check).

- **Where:** /session/2, cards "Moving soon" and "Tables for here"
- **What is wrong:** "Moving soon" showed three items, all festivals from the calendar (First Light today, Bloom Eve today, First Morning tomorrow). The only link under them is "Faction Agendas", a page with nothing on it about them. "Tables for here" has one link reading "Treasure: From the SRD and your books, levels 1-4", which goes to the Treasure roller but reads like a source note. The session board has no link to the Calendar at all.
- **What to do:** As the reviewer says: under "Moving soon" show two links, "Calendar" and "Faction plans"; relabel the treasure link "Roll treasure for levels 1-4"; rename the card "Tables and treasure".
- **Code:** client/src/pages/Campaign.tsx:1373-1381 (Moving soon link), :1465-1483 (Tables for here)

## campaign-16. An adventure's Flow diagram is a black panel in the parchment theme, with its Refresh button below the window

**Low** (about an hour of work; confirmed by the check).

- **Where:** /adventure/16 -\> tab "Flow diagram" (light theme, 1440x900)
- **What is wrong:** The diagram is a near-black canvas set in the cream page, unlike every other panel, and it is tall enough that the "Refresh" button under it sits below the bottom of a 900-high window. A scene added on the Scenes tab appears as one box with no hint of how to add another from here.
- **What to do:** As the reviewer says: pass the current theme to the canvas as Graph.tsx does (dark only in the dark theme); cap the canvas height at the window less the header so the row under it shows; move "Refresh" up beside the instruction line with an "Add scene" button next to it.
- **Code:** client/src/pages/Campaign.tsx:2159-2210 (SceneFlow; Refresh at :2203)
