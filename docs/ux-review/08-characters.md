# Characters

Part of [the review of the app's screens and workflows](../UX_REVIEW.md). [Every part](README.md).

**What the reviewer covered.** Went through in the running app (seeded library, port 4490; table server on 4491): - /campaign/party at 1440x900, 1440 tall, 1024x768 and 1024 tall: summary strip, Progress panel (Level up, Take back dialog), roster cards, the "For the GM" band, every sheet tab (Abilities, Combat, Spells, Inventory, Features, Story, Thinning, Player notes, GM only, Log) on two characters; damage on hit points; adding a weapon; the add-spell picker; "Add character" (blank sheet), choosing a class on it, "Fill in Cleric basics", then deleting it; a full level-up (Progress "Level up" -\> banner -\> dialog -\> "Take level 4"). - "Make a Character" (/player/builder) from nothing to a saved level-3 Dwarf Wizard (Evoker, Sage), every one of the 10 steps at 1440, then "Save to Party and Characters" and what the party page and the builder look like afterwards; "Send to my sheet" as the GM. The same builder on a 390x844 phone on the table server (steps 1, 2, 4, 5, 7, 8, 10). - Opening the table from the campaign overview, "Copy link" on the GM only tab (read the clipboard), the player's character page on the table server by both addresses at 1440 and 390, and tapping "My Character" in the campaign handbook as a first-time player. - /books (Creatures with a stat block, Items, Encounters, Your Own; 1440 and 1024) and /npc-ref (pinning, leaving and returning). Not done: uploading a portrait; printing; the Experience (XP) mode and the award dialog; rests, Hit Dice and rolls sent to the table; Thinning tab contents; editing the sheet as a player (only opened it); the subclass choice inside the level-up dialog (the built character already had one); dark theme; the first-run (empty) library; Name Generator and People, Shops and Places. Note: an early script click landed on Progress -\> "Level up" for Ilse Varn twice (she went from level 2 to 4 with no question asked). It only touched my own copy of the data, and it is the fault described in characters-7.

Each finding below was checked by a second reviewer in a copy of the app of its own. Where the check corrected a finding, the corrected proposal is the one printed, and what was corrected is said.

## characters-1. In a campaign's handbook, "My Character" shows an error instead of asking for the character code, and "Try another code" leads back to the same error

**High** (about an hour of work; confirmed by the check).

- **Where:** Table server: http://\<table\>:4491/player/c/\<campaign code\>/me. Steps: open the table (Campaign -\> Overview -\> Open the table), open the campaign handbook address on a device that has never opened a character, click "My Character" in the top bar.
- **What is wrong:** The player sees "No character has the code U5ESXS6T. Check it with your GM." where U5ESXS6T is the campaign's handbook code, not anything they typed. The only button, "Try another code", reloads the same page with the same error, so there is no way to type the character code. The campaign address is the one the GM hands out, so at the table every new player hits this and the GM has to work out that the full link with the code on the end must be typed by hand. (On the plain /player/me address the code form does appear.) On the same page the top bar also underlines "World" instead of "My Character".
- **What to do:** As the reviewer says: in client/src/player/PlayerApp.tsx name the route "me/:charCode" and in PlayerMe.tsx read useParams().charCode, so /player/c/\<campaign\>/me with nothing remembered shows the "Character code" form, with a code remembered goes straight to the sheet, and "Try another code" works. Also make the top bar mark "My Character" (not "World") as current under /player/c/\<code\>/me. Test both first visit and coming back from World.
- **Code:** client/src/player/PlayerMe.tsx:40 (const { code = '' } = useParams() takes the outer route's :code) and :182-190 (Try another code -\> \`${base}/me\`); client/src/player/PlayerApp.tsx:90-104 (routes me and me/:code); client/src/App.tsx:108 (path="/player/c/:code/\*")

## characters-2. On Party and Characters the character sheet starts a full screen down, so adding or choosing a character seems to do nothing

**Medium** (about a day of work; confirmed in part, and corrected; the reviewer had it as high).

- **Where:** /campaign/party. Steps: open it on a 1440x900 or 1024x768 window; click a roster card; or click "Add character"; or arrive from the builder's "Save to Party and Characters".
- **What is wrong:** Above the sheet sit the page header, the five-number summary strip, the Progress panel (one row per character plus every past award) and the roster. Measured: the sheet's top edge is at y=1000 on a 900-tall window after "Add character" and at y=963 on 1024x768. After "Add character" the only visible change is half of a new card at the bottom edge; after saving from the builder the GM lands on a screen with no sheet in sight and no message. Clicking a roster card changes the sheet below the fold without scrolling to it. Each new character and each award pushes the sheet further down. This is the same fault as the town's "Plan" panel: the main thing is out of sight.
- **What to do:** The reviewer's proposal stands. Smallest useful part first (S): in Campaign.tsx, when a roster card is clicked, a character is added, or the page opens with ?character=, scroll the sheet's "For the GM" band to the top of the window, and after "Add character" put the cursor in the name field. Then (M) reorder: header, roster cards, sheet; fold the summary strip and the Progress panel into one line under the header that opens on click, or move both below the sheet.
- **What the check corrected:** Measured on /campaign/party. Untouched seed (4 characters, no awards) at 1440x900: the sheet's "For the GM" band starts at y=683, so the band and the top of the name header ARE on screen (about 215px of it); "a full screen down" is true there only after something is added: after one award plus "Add character" I measured y=908, and after the builder's "Save to Party and Characters" y=945 (nothing of the sheet in view, no message). At 1024x768 it is true from the start: sheet at y=815, and clicking a roster card (Kit) changes only the card's highlight, no scroll. "Add character" does not scroll and leaves focus on the page body. So the fault is real and grows with every character and award, but the main job is not blocked (the new/selected card is highlighted and the page plainly scrolls), so medium, not high.,.../vcharacters/p_party_cardclick_1024.png,.../vcharacters/c2_after_add_1440.png
- **Code:** client/src/pages/Campaign.tsx:570-600 (PartySummary, PartyProgress, roster, CharacterSheet in that order), :508-519 (setSel does not scroll), :522-531 (add)

## characters-3. The guided builder is a small sidebar link that opens the players' handbook in a new tab with no way back, while the page's main button "Add character" silently makes a blank sheet

**Medium** (about a day of work; confirmed in part, and corrected; the reviewer had it as high).

- **Where:** /campaign/party -\> gold "Add character" button (top right); Characters sidebar -\> "Make a Character" (/player/builder).
- **What is wrong:** A GM who wants a new character presses the one gold button. It creates a sheet called "New character" at once, with no question and no mention that a step-by-step builder exists (the builder is offered on the page only when the party is empty). The builder itself is the second sidebar item; it opens in a new tab inside the Player Handbook shell (top bar World / Records / Maps / Campaign / My Character, sidebar My Character / Make a Character / Print) with nothing that says "this is still your GM app" and no link back to Party and Characters. The GM ends up with two tabs and a different menu.
- **What to do:** As proposed: make "Add character" offer two choices, "Build step by step" (first) and "Blank sheet". Open the builder in the same tab (drop target=\_blank in Layout.tsx:256 for this item and in Campaign.tsx:560) and, when the builder knows it is in the GM app (gm campaigns loaded), show a bar above the title band: "\<- Back to Party and Characters \| Making a character for The Loose Thread".
- **What the check corrected:** Seen: the gold "Add character" makes a sheet named "New character" at once with no question and no toast; the sidebar "Make a Character" opens a NEW TAB at /player/builder inside the Player Handbook shell (top bar World/Records/Maps/Campaign/My Character; I counted 0 links to the GM app); the builder is offered on the party page only in the empty state (Campaign.tsx:551-566). Two things overstated: (1) the builder is not hidden, it is the second item of the Characters sidebar, directly under "Party and Characters" (though at 1024 wide the sidebar is icons only); (2) there IS a way back at the end: "Save to Party and Characters" on step 10 takes that tab to /campaign/party?character=\<id\> in the GM app; only leaving without saving has no way back. Not a blocked job, so medium. (handbook shell),.../vcharacters/c2_after_add_1440.png
- **Code:** client/src/pages/Campaign.tsx:522-531 and :543-547 (Add character), :551-566 (builder offered only in the empty state); client/src/components/navigation.ts:193 (external: true); client/src/components/Layout.tsx:256; client/src/player/PlayerLayout.tsx:173-175 (no link back)

## characters-4. The builder's last step puts "Save to Party and Characters" third, never names it in the text, and keeps the old character in the builder after saving

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /player/builder -\> step 10 "Sheet" (opened from the GM app). Then press "Save to Party and Characters", then open Make a Character again.
- **What is wrong:** The step says "Print it, send it to your sheet at the table, or copy it to keep." and "Complete. Print it, or send it to your sheet." The gold button is "Print the sheet"; next is "Send to my sheet", which asks the GM for "The code from your GM"; the button the GM wants is a plain third one. After saving there is no message on the party page. Going back to Make a Character shows the last character still filled in ("Dorrin Ashmantle", 9 of 10 steps) and opens on step 1; the only way to clear it is "Start again", a faint button at the far right of step 10. A GM making four characters for a party meets this each time.
- **What to do:** As proposed: in the GM app make "Save to the party" the gold first button, hide "Send to my sheet", change the texts to "Save it to the party, print it, or copy it to keep."; after a save clear the build and show "\<name\> was added to the party" on the party page (with the sheet scrolled into view, see characters-2); put "Start again" in the builder's header beside Starting level.
- **Code:** client/src/player/CharacterBuilder.tsx:359, :377 (texts), :381-401 (button order), :172-183 (saveToParty does not clear the build), :425-432 (Start again), :50 (always opens on step 1)

## characters-5. The ability-score step says "6 of 6 placed" in green before anything is placed, with every score at 8

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /player/builder -\> step 4 "Abilities", on a fresh build (Standard array is the method chosen by default).
- **What is wrong:** All six boxes show 8, the badge reads "6 of 6 placed", the step gets its tick as soon as the background's increases are set, and "all six ability scores" never appears under Still to choose. A new GM or player can walk on with six 8s (all modifiers -1) and the builder calls the sheet complete. The standard array has only one 8, so the starting state is not even a legal one.
- **What to do:** As proposed: start a new build with no scores placed (base all 0, boxes "-", badge "0 of 6 placed"), and for Standard array count the step done only when the six scores are exactly 15, 14, 13, 12, 10, 8, each used once.
- **Code:** client/src/player/builder/compute.ts:83-84 (method 'standard' with base all 8); client/src/player/builder/steps.tsx:142, :180 (assigned = scores above 0); client/src/player/builder/parts.tsx:39

## characters-6. On a blank sheet, choosing a class fills in nothing; the fill-in helpers are four small links on four different tabs

**Medium** (about a day of work; confirmed in part, and corrected).

- **Where:** /campaign/party -\> Add character -\> Identity panel -\> Class: Cleric. Then look at the header, the bottom of Identity, and the Features, Spells and Combat tabs.
- **What is wrong:** After choosing Cleric the sheet still shows hit points "0 / max", Hit Dice d8 by default, no saving throws, no armour training, "None yet" for class features and all spell slots 0. The helpers exist but are scattered: "Fill in Cleric basics" is the last thing in the Identity side panel (about 1000px down the sheet); "Cleric features to level 1" is a small link at the right of the Features tab; "Use Wisdom" and "Set totals for Cleric 1" are links on the Spells tab; "Set for Cleric 1" is on the Combat tab. None of them sets hit points. The seeded party shows the result: a level-4 Wizard with d8 Hit Dice, no spellcasting ability and no slots.
- **What to do:** Make the existing "Fill in \<Class\> basics" do the whole job and move it up: when a class is chosen and the basics are missing, show a bar under the sheet header (where the level-up bar goes) "Fill in Cleric 1: saving throws, Hit Die, hit points, training, features, spell slots, class resources" with one gold "Fill in" button that also adds the class features, sets the spell-slot totals and sets level-1 hit points (Hit Die maximum + Constitution modifier). Keep the two tab links for redoing one part later.
- **What the check corrected:** Seen: Add character -\> Class: Cleric fills in nothing, and nothing sets hit points (FullSheet.tsx:369-380). But the helpers are less scattered than claimed. "Fill in Cleric basics" is not on a tab: it is a full-width button at the foot of the Identity panel, about 330px below the Class field and on screen together with it on a 900-tall window (my picture), and it sets saving throws, Hit Die, armour and weapon training, tools, the spellcasting ability AND class resources in one go, so "Use Wisdom" (Spells) and "Set for Cleric 1" (Combat) are not needed after it. What is truly left on other tabs is two links: "Cleric features to level 1" (Features) and "Set totals for Cleric 1" (Spells), plus hit points by hand. The "level-4 Wizard" example is the reviewer's own levelled-up seed character (the seed has Wizard 2), not something the app did.
- **Code:** client/src/player/sheet/FullSheet.tsx:387-400 (applyBasics, no hit points), :501-508 (button at the foot of Identity), :842 (Set for...); client/src/player/sheet/FeaturesTab.tsx:156; client/src/player/sheet/SpellsTab.tsx:85

## characters-7. "Level up" in the Progress panel raises a level on one click with no question, "Take back" does not lower it again, and three different buttons are all called "Level up"

**Medium** (about a day of work; confirmed by the check).

- **Where:** /campaign/party -\> Progress panel -\> "Level up" at the right of a character's row; then "Take back" under Awards so far. Also the sheet's gold bar "Level N is waiting... Level up" and Identity -\> "Level up" under the Level box.
- **What is wrong:** The row button is a faint link at the far right of each row; one click makes the character a level higher and tells the player's sheet. My own script hit it twice by accident and a level-2 wizard became level 4. "Take back" then asks: "Take back the note of this milestone (the level itself stays: lower it on the sheet if you mean to)?", so undoing a slip means finding the Level box in the sheet's Identity panel, a screen further down. Meanwhile "Level up" means three things: give a level (Progress), open the choices for a level already given (gold bar), and give a level quietly from the sheet (Identity). On Ilse's sheet two of them show at once.
- **What to do:** As proposed: Progress row and Identity buttons become "Give a level" (or drop the Identity one; the Level box is beside it); keep "Level up" for the gold bar that opens the choices. Make "Take back" on a milestone offer "Take back the level too" (default while that level's choices have not been taken) and "Only remove the note"; an Undo on the toast is a nice extra once that exists.
- **Code:** client/src/pages/PartyProgress.tsx:68-73 (levelUp, no confirm), :74-80 (takeBack text), :117-121; client/src/player/sheet/LevelUp.tsx:20-28; client/src/player/sheet/FullSheet.tsx:447-457

## characters-8. The player's link is on the ninth tab ("GM only"), and "Copy link" copies only "/player/me/CODE" with no address and no "copied" message

**Medium** (about a day of work; confirmed by the check).

- **Where:** /campaign/party -\> a character -\> tab "GM only" -\> "The player's link" -\> "Copy link".
- **What is wrong:** Handing a player their sheet is one of the first things a GM does with a new character, yet it is behind the second-to-last tab under a name that suggests secrets. The text says "or the link /player/me/DHD8AJXJ on the table server's address" and the button puts exactly "/player/me/DHD8AJXJ" on the clipboard (I read it back). Pasted into a message that is not a link; the GM must find the table's address on the Campaign overview and join the two by hand. Nothing says whether the table is open, and nothing confirms the copy. The roster cards say "No player yet" but give no hint where to go.
- **What to do:** As proposed: show "Player's link: \<code\> \[Copy link\]" in the "For the GM" band beside Player and Status; copy the whole address http://\<table address\>:\<port\>/player/c/\<campaign code\>/me/\<code\> (data from /api/campaigns/:id/handbook) and toast "Link copied"; when the table is closed say so with an "Open the table" button. Keep "New code" on the GM only tab. Do it together with characters-1 so the copied address works.
- **Code:** client/src/pages/Campaign.tsx:780-805 (PlayerLink: link = \`/player/me/${code}\`, no toast), :722-738 (GM only tab), :666-700 (For the GM band); client/src/components/HandbookAddress.tsx:50-67 (knows the table address and open state)

## characters-9. Weapon rows on the Combat tab are broken: the remove cross drops onto a line of its own in the middle, and each weapon takes three lines

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /campaign/party -\> a character with weapons (or Combat tab -\> "Add a weapon..." -\> Dagger) -\> Combat tab, at 1440 and at 1024.
- **What is wrong:** Each weapon shows its name, bonus, damage and notes on one line, "Roll to hit / Roll damage" on a second, and a lone unlabelled x on a third, floating under the damage column far from the name it removes. Three weapons fill the tab and push class resources and conditions off the screen during a fight. The notes column cuts off ("Finesse, Light, Thrown (Ra") and at 1024 the damage too ("1d6 - 1 Bludgeon").
- **What to do:** Pin the remove button to the end of the first line on wide windows (md:col-start-5 md:row-start-1). Put "Roll to hit" and "Roll damage" on the weapon's own line by giving the md grid one more column for them (or let them share the Notes column's line), so a weapon is one line at 1440 and two at 1024. Show the full notes as a title/tooltip or let the field wrap. Leave the inputs as inputs.
- **Code:** client/src/player/sheet/FullSheet.tsx:778-830 (the col-span-full roll row at :802-815 sits between the four fields and the remove button at :816)

## characters-10. For the GM the builder's first step lists 49 species whose only description is a licence line, and it is called People, species and "a people" at once

**Medium** (about a day of work; confirmed by the check).

- **Where:** /player/builder -\> step 1 (GM app, seeded Oros world). Also step 9 "Ties".
- **What is wrong:** Every card reads e.g. "Bird-folk - The Oros worldbook's rules (CC BY 4.0)" or "Dwarf - SRD 5.2.1": nothing about what the species is or gives, so the first choice of the character is made blind, 49 times over. The step is labelled "People" in the stepper, titled "Choose a species", and the checklist says "A people". The builder reads only what players have been shown, so with nothing revealed the GM gets none of the world's peoples, no factions, and on Ties the line "The handbook doesn't list starting places. Ask your GM where you begin." - shown to the GM, with no hint that revealing records is what fills these in.
- **What to do:** As proposed: on each rules-only species card show "Medium, 30 ft. Darkvision, Dwarven Resilience,..." from the rules and move the source to a small badge; when the world shows no peoples, label the step "Species" and the checklist "A species"; in the GM app add one line on steps 1 and 9: "You see what your players see. Peoples, factions and starting places appear here once you reveal them (Codex -\> Cultures and Peoples)."
- **Code:** client/src/player/CharacterBuilder.tsx:238-241 (title), :274 (sub = the rules' source), :57-63 (lists come from the players' handbook); client/src/player/builder/parts.tsx:12 (STEPS 'People'), :33 ('a people'); client/src/player/builder/steps.tsx:601 on (Ties)

## characters-11. On long builder steps the "Next" button and the counters are out of sight, and on a phone the page header fills the first screen of every step

**Medium** (about a day of work; confirmed by the check).

- **Where:** /player/builder step 1 (species) and step 7 (spells) at 1440x900; the same on a 390x844 phone on the table server.
- **What is wrong:** Step 1 is 2300px tall at 1440 (4700px on a phone) and "Next: Class" is at the very bottom; choosing a card does not move on. On Spells the "0 of 3 cantrips / 0 of 6 prepared" badges are in the step's heading and scroll away at once, so while ticking spells down a 4900px list nothing says how many are left; the side panel only says "Spells". Tapping a spell's name opens its text; only the small diamond chooses it. On a phone each step starts with the title band, Progress, Starting level, the stepper and the summary bar: the step's own heading begins at about y=520 of 844, ten times over. The finished sheet on a phone is a shrunken print page too small to read.
- **What to do:** As proposed: a bar fixed to the bottom of the window on every step, "Back \| 2 of 3 cantrips, 4 of 6 prepared \| Next: Details" (counters only where a step has them); on a phone show the big title band on step 1 only; make the diamond and the spell's name together choose the spell and keep the chevron for the description.
- **Code:** client/src/player/builder/parts.tsx:134-147 (StepNav at the foot of the card); client/src/player/builder/steps.tsx:493-500 (counters in the heading), :527-537 (diamond chooses, name opens); client/src/player/CharacterBuilder.tsx:203-226 (title band on every step), :447-449 (print sheet as the phone's result)

## characters-13. NPC Quick Reference cards print the word "UNDEFINED" for every empty field, cannot be unpinned one at a time, and all pins vanish when the GM leaves the page

**Medium** (about an hour of work; confirmed by the check).

- **Where:** /npc-ref -\> click two names in the list (e.g. The Blind Seer, Captain Marrek Vaal). Then click another sidebar item and come back.
- **What is wrong:** A card for play shows "PRONOUNS: UNDEFINED, VOICE AND MANNERISMS: UNDEFINED, ATTITUDE TOWARD THE PARTY: UNDEFINED...": seven of eleven lines on each seeded NPC, which reads like a fault and buries the three lines that matter. There is no x on a card; only "Clear", which removes all. Pins live only in the page address, so going to Party and Characters and back shows the empty page again. The subtitle says "star them as favorites" but nothing on this page stars an NPC or says where to do it.
- **What to do:** As proposed: on the quick-reference card leave empty fields off (one faint line "Not written yet: pronouns, voice, attitude... Edit" linking to the record); add an x (Unpin) at each card's top right; remember the pinned list per campaign (browser storage is enough) so it survives leaving the page; subtitle "Pin NPCs here for tonight. NPCs you starred on their record always show."
- **Code:** client/src/pages/Profile.tsx:277-278 (literal "UNDEFINED"); client/src/pages/DmTools.tsx:890-925 (pins kept in ?ids= only; only a Clear button), :840-886 (NpcCard)

## characters-14. "Your Books" under Characters is really the monster and magic-item reference plus an encounter suggester, and its name and place hide that

**Medium** (about an hour of work; confirmed in part, and corrected).

- **Where:** Characters -\> sidebar Reference -\> "Your Books" (/books): tabs Creatures (431), Items (690), Encounters, Your Own.
- **What is wrong:** A GM who needs an aboleth's stat block, a magic item, or "a moderate fight for four level-3 characters in a forest" has no reason to look in the Characters workspace under a link called "Your Books". The Encounters tab here is a second place for encounters besides Campaign -\> Prep -\> Encounters and Live -\> Encounter Tracker, and nothing on it sends a suggested group to either. It is the same kind of fault as the place-plan maker under Characters -\> People, Shops and Places.
- **What to do:** Rename the link and page "Creatures and Items" (keep the subtitle) and list it also under Live -\> Reference beside Rules Reference, where stat blocks are needed in play (two lines in navigation.ts). Leave the Encounters tab where it is; its "Put in the tracker" button already does the hand-over. Separately worth doing: let the top-bar search find book creatures and items by name.
- **What the check corrected:** True: the books' creatures and magic items live only at Characters -\> Reference -\> "Your Books" (/books, tabs Creatures (431), Items (690), Encounters, Your Own); it is not listed under Live or Campaign (navigation.ts), and the top-bar search for "aboleth" found only a world record that mentions it, not the Aboleth stat block. Wrong: "nothing on it sends a suggested group to either". On the Encounters tab, after "Suggest from your books", every suggested group has a "Put in the tracker" button that makes the encounter in the active campaign and opens the Encounter Tracker on it (client/src/components/EncounterIdeas.tsx:40-58, :93-97), and the same suggester is already on a Live page (pages/LiveTools.tsx:227). So moving the suggester is not needed.,.../vcharacters/k14_books_enc_forest_1440.png,.../vcharacters/k14_search_aboleth_1440.png
- **Code:** client/src/components/navigation.ts:196-201 (Characters -\> Reference -\> Your Books); client/src/pages/Books.tsx:26-62

## characters-12. The "Suggest" button for a name does nothing, and says nothing, for a species that comes only from the rules

**Low** (about an hour of work; confirmed by the check).

- **Where:** /player/builder -\> choose Dwarf (or any card under "Species") -\> step 8 "Details" -\> "Suggest" beside Name.
- **What is wrong:** The button is enabled and its hint reads "A Dwarf name nobody in the world has", but pressing it leaves the name empty with no message. In the seeded GM app every species is of this kind, so the button never works there.
- **What to do:** When there are no name examples for the chosen species, either fall back to a general seed list so a name always comes, or disable the button with the hint "No name list for Dwarf: type a name". Never leave an enabled button that does nothing.
- **Code:** client/src/player/CharacterBuilder.tsx:108-125 (seeds come only from the people's "Common names" text), :340 (canSuggest = any people chosen); shared/names.ts:275 (no seeds -\> no names)

## characters-15. The Spells tab always shows nine spell-slot boxes, most of them zero, which push the spell list below the fold; "Add a spell" opens its picker off the bottom of the screen

**Low** (about an hour of work; confirmed in part, and corrected).

- **Where:** /campaign/party -\> a caster (level-4 Wizard) -\> Spells tab at 1440x900; then "Add a spell". Also a Fighter's Spells tab.
- **What is wrong:** A level-4 wizard has slots of levels 1 and 2 only, yet boxes for levels 3 to 9 (all "0") fill two rows; a fighter sees nine zeros. With the sheet's header in view, the first spell is below the bottom edge of a 900-tall window, so at the table the GM scrolls to read any spell. Pressing "Add a spell" opens a search row whose top sits at the window's bottom edge: it looks as if nothing happened.
- **What to do:** Show a slot box only for levels the character has (total above 0) followed by a small "+ another level" link; for a character with no slots show one line "No spell slots. Add some". When "Add a spell" is pressed, scroll the picker so its first results are in view (the search box is already focused).
- **What the check corrected:** Checked in the app although it is low. True: nine slot boxes always (SpellsTab.tsx:90-94), five to a row at 1440, so two rows of mostly zeros push the spell list down; on Ilse (Wizard 2) all nine read 0. Not as stated: with the sheet's "For the GM" band at the top of a 1440x900 window, "Add a spell" is at y=752 and its picker's search box opens at y=827, on screen, and the cursor is already put in it (focused: true); only the results list runs off the bottom. So "looks as if nothing happened" is overstated and the "put the cursor in its search box" half of the proposal already exists.
- **Code:** client/src/player/sheet/SpellsTab.tsx:90-94 (Array.from({ length: 9 }) for the slot boxes)

## characters-16. What is the GM's is split between a band above the sheet and two tabs at the far end, with labels that read as internals ("pc", "Setting mechanics (GM only, HOMEBREW)", "Player notes")

**Low** (about an hour of work; confirmed by the check; the check was mostly by reading the code).

- **Where:** /campaign/party -\> a character: the "For the GM" band (Player, Status, Delete) above the sheet; tabs "Player notes" and "GM only"; at 1024 wide the tab row.
- **What is wrong:** The sheet itself is shared with the player, and that is not said anywhere on it: the only signs are a tiny "FOR THE GM" caption on the band and the red "GM ONLY" tab. GM-only things live in two places (band: player's name, status, delete; tab: the link, ties, notes). Status offers the raw words "pc, companion, retired, dead". The "Player notes" tab is an open text box with the heading "The player's notes": it does not say that this is the player's own notebook and that the GM is typing into it. "Setting mechanics (GM only, HOMEBREW)" does not say what to write. At 1024 the ten tabs wrap and "Player notes / GM only / Log" drop to a second row.
- **What to do:** As proposed: one line under the sheet header "The player sees and edits this sheet too. Only the 'For the GM' band and the 'GM only' tab are yours alone."; Status options "Player character, Companion, Retired, Dead"; tab "Player's own notes" with "Written by the player on their page; you can read and edit it."; field "Your rulings for this character (house rules, setting effects)"; shorten tab names so ten fit at 1024.
- **Code:** client/src/pages/Campaign.tsx:666-700 (band; :681 raw status words), :721 (Player notes), :724-738 (GM only; :728 the HOMEBREW label)

## characters-17. The builder's progress count is misleading: Equipment is ticked before it is opened, and a finished character reads "9 of 10 steps" beside "Complete"

**Low** (about an hour of work; confirmed by the check).

- **Where:** /player/builder: choose a class on step 2 and look at the stepper; finish everything but leave Ties empty and open step 10.
- **What is wrong:** As soon as a class is chosen, step 6 "Equipment" shows a tick although the GM has not seen it (the kit-or-gold choice is silently "A"). Ties is optional ("All of it is optional") yet counts as not done, so the header says "9 of 10 steps" while the last step says "Complete" and the side panel says "Everything is chosen". A GM cannot tell from the stepper what still needs a look.
- **What to do:** Tick Equipment only once it has been opened (keep a small list of visited steps in the saved build). Mark Ties "optional" under its name and leave it out of the count: "9 of 9 steps".
- **Code:** client/src/player/builder/parts.tsx:49-57 (done: step 5 is done when a class exists; step 8 only when something is written)

## characters-18. The "Party summary" button opens a page called "What the Party Knows", which is not a summary of the characters

**Low** (about an hour of work; confirmed by the check; read in the code only; the check was mostly by reading the code).

- **Where:** /campaign/party -\> "Party summary" (top right, beside Add character) -\> /campaign/party-export.
- **What is wrong:** Beside the party's numbers a GM expects "Party summary" to give a one-page list of the characters (levels, hit points, Armour Class). It leads to the players' export of recaps, quests, standing and treasure, which is listed elsewhere as Campaign -\> For players -\> "What the Party Knows": two names for one page, and the wrong promise on this one.
- **What to do:** Label the button "What the Party Knows" (same icon), or remove it from this page since the Campaign sidebar already has it.
- **Code:** client/src/pages/Campaign.tsx:540-542; client/src/pages/PartyExport.tsx:17-19; client/src/components/navigation.ts:181
