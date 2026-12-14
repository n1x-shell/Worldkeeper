# The road from the beta to a release

Status: **the owner's six decisions made** (14 December 2026, at version 1.1.34); first drafted 3 December 2026 at 1.1.13. The decisions are in section 6; the steps below follow them.

The beta (1.0.0, see [BETA_PLAN.md](BETA_PLAN.md)) was reached by machine: every check the app can run on itself passes. What stands between the beta and a release is almost all of another kind: things a person has to do or see. So this plan adds no features. It is a list of proofs, and of the fixes those proofs will ask for.

## 1. What "release" should mean

A GM who has never heard of this project can:

1. download it, install it and open it on Windows, macOS or Linux by following the guide, without help;
2. make a world or add Oros, prepare a session and run it at a table, with players on their phones;
3. update it for a year without losing anything;
4. find out what went wrong when something does, and report it.

And the project can say, of each of those, that a person has done it, and who.

## 2. What is already true

- Every release is tested against libraries made by 0.5.0, 0.6.0, 0.9.0, 0.9.14, 1.0.0 and each version from 1.1.0 to 1.1.12. The upgrade promise is in writing (docs/DATA.md).
- Every installer is started and tried on Windows, macOS and Linux before it is published.
- Updates made in the app are signed with the project's key.
- 799 unit tests and four browser suites, one of them for accessibility on 46 screens in two themes.
- The features stopped at 1.0.0, but for world maps (1.1.0 to 1.1.12).

## 3. What has never been done

Gathered from every "not verified" in DEVELOPMENT_STATUS.md and from section 6 of the beta plan.

|     | Never done                                                                                       | Why it matters                                                                                 |
| --- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| a   | The app installed by hand on a Mac and on a Windows PC, from a published installer, by the guide | The steps past the unsigned-app warnings are written from how those systems are said to behave |
| b   | An installed older version updating itself, on Windows and on a Mac                              | The updater has only ever been tried piece by piece                                            |
| c   | A real session at a table: GM's app, players' phones on the same network, a second screen        | It is what the app is for                                                                      |
| d   | A handbook published to GitHub Pages by a GM, and read on players' phones, offline               | Tried against a stand-in for GitHub only                                                       |
| e   | Anyone but the owner using it at all                                                             | Every guide, name and first screen was judged by its author                                    |
| f   | The map maker in WebKit: the desktop app on a Mac, Safari on a phone or tablet                   | All its checks ran in Chromium; one fault was seen on a phone                                  |
| g   | A finger or a pen on the map tools and the plan editor; pinching                                 | Imitated only                                                                                  |
| h   | A screen reader user                                                                             | The rules are checked by machine; the experience is not                                        |
| i   | A printed map, a printed handbook, printed cards                                                 | Judged in pictures                                                                             |
| j   | A painted plan opened in a virtual tabletop                                                      | The export's sizes are by the published conventions                                            |
| k   | A large real world: thousands of records made over months, not by a script                       | Speed was measured on made-up records                                                          |

## 4. The steps

One release per step where a step changes the app, as before. Steps 1 to 3 can overlap. Who does each is marked: **owner**, **testers** (other people), or **machine** (what I can do from here).

### Step 1. The owner's own proof (rows a, b, c, d, i)

- **Owner:** publish 1.1.13. Install it by hand on a Windows PC and a Mac by docs/INSTALL.md, and note every place the guide and the screen disagree.
- **Owner:** on a PC that has 1.0.0 or 1.1.12 installed, choose **Update and restart**. Afterwards, **Copy details for a bug report** shows how many old files were removed.
- **Owner:** run session zero and two sessions with it. Publish the handbook for the players. Print one map and one page of cards.
- **Machine:** fix what this turns up, correct the guides, one release per batch.

Done when: the owner has run three sessions without a fault that stopped play.

### Step 2. WebKit and touch (rows f, g; touch decided: pinching, section 6)

- **Machine:** add WebKit to the browser suites in CI, for the map maker, the plan editor and the handbook. This is the one large proof that needs no person.
- **Machine:** make pinching draw the sheet larger, and fix what WebKit shows.
- **Owner or testers:** an hour with the map tools on a tablet with a finger, and with a pen if one is to hand.

Done when: the suites pass in WebKit, and one person has drawn a map by touch.

### Step 3. Other people (rows e, h, k)

**Not part of the release, by the owner's decision (section 6, 3).** Rows e, h and k stay open, and the release note says so: the guides and first screens have been judged by the owner alone. If testers are found later, this is the step they follow.

- **Owner:** find three to five GMs. They need not know the project. One who uses a screen reader, if one can be found.
- **Testers:** each installs it alone, by the guide, and either makes a world of their own or brings notes in (Markdown, Obsidian). Each is watched or writes down the first hour.
- **Machine:** a short page for testers (what to try, how to report), and a feedback issue template. Then the fixes.

Done when: three people have installed it without help and each has run or prepared a session.

### Step 4. Hardening, no new features

From what steps 1 to 3 find, and these whatever they find:

- **Data safety drills:** restore from a backup on another computer; a library moved between Windows, macOS and Linux; what the app says when opened on a library from a newer version; power lost during a save.
- **Size:** a library of 10,000 records with pictures, and a world map at its limits, timed on a modest laptop.
- **Security:** a review of the table server (it listens on the local network), of what a `.worldbook` or an imported file can do, and of the updater.
- **Licences and credits:** every bundled picture, font and text against the rule (CC0, CC BY or MIT, and the SIL Open Font License for fonts, as the owner decided on 14 December 2026), with the attribution the SRD 5.2.1 and CC BY works require, in one page.
- **The remainders:** each "not done" in the notes is either done, or written in the guide as a limit, or dropped. Done in 1.1.37: 77 items sorted in [REMAINDERS.md](REMAINDERS.md) (7 done, 17 written as limits in [LIMITS.md](LIMITS.md), 11 for the owner, 1 larger, 41 dropped). The owner's eleven are step 1's and step 2's work; the one larger item (#37, a region left without its record by "Put down records") was found and fixed in 1.1.38.

Done when: no fault is open that loses data, stops a session or stops an install.

### Step 5. Signing (decided: unsigned, section 6)

The installers stay unsigned. **Machine:** the install guide and the release note say so plainly, with each system's warning shown and the way past it, written from the owner's own installs in step 1. It can be decided again if GMs struggle after the release.

### Step 6. The words

- The guides read through by someone new to it, start to finish.
- Screenshots made again. The README without "still the beta".
- What is supported and for how long: Windows 10 and 11, macOS 12 Monterey and newer, and Linux (section 6, 5); which versions; where to ask. Drawing on the map tools: pinching to zoom works by touch, the rest needs a mouse and keyboard.
- The release note.

### Step 7. Release candidate

- A candidate build, used by the owner for two weeks (there are no testers, section 6, 3).
- No change in that time but fixes for faults found in it.
- Then the release, from the same commit.

## 5. Not part of this

Decided before, and unchanged: play over the internet, an assistant, sync and co-GMs, a rich-text editor, other game systems. New features of any kind wait until after the release.

## 6. Decisions for the owner

Made by the owner on 14 December 2026.

1. **The number: 2.0.0.** Every 1.x is the beta.
2. **Signing: stay unsigned, and say so.** The guide shows each system's warning and the way past it. To be decided again only if GMs struggle after the release. (The owner first chose to decide after the testers; with no testers, unsigned.)
3. **Other people: no testers.** The release rests on the owner's own table (step 1). Step 3 is not part of it; rows e, h and k stay open and the release note says so.
4. **Touch: pinching works, the rest says "mouse and keyboard".** Step 2 makes pinching draw the sheet larger; the guide says drawing needs a mouse and keyboard.
5. **Systems: Windows 10 and 11, macOS 12 Monterey and newer**, and Linux as the installers are built. Older systems are not promised.
6. **When: when the steps are done.** No date; steps 1 and 7 run at the pace of real sessions.

What this leaves for the release: step 1 (the owner's installs, an update, three sessions, a published handbook, prints), step 2 (WebKit in CI, pinching), step 4 (hardening), step 5's words, step 6 (the words) and step 7 (a candidate used for two weeks by the owner, then 2.0.0 from the same commit).
