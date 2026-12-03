# The road from the beta to a release

Status: **a draft for the owner to change** (3 December 2026, at version 1.1.13). Nothing here is decided. The decisions it needs are in section 6.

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

### Step 2. WebKit and touch (rows f, g)

- **Machine:** add WebKit to the browser suites in CI, for the map maker, the plan editor and the handbook. This is the one large proof that needs no person.
- **Machine:** make pinching draw the sheet larger, and fix what WebKit shows.
- **Owner or testers:** an hour with the map tools on a tablet with a finger, and with a pen if one is to hand.

Done when: the suites pass in WebKit, and one person has drawn a map by touch.

### Step 3. Other people (rows e, h, k)

- **Owner:** find three to five GMs. They need not know the project. One who uses a screen reader, if one can be found.
- **Testers:** each installs it alone, by the guide, and either makes a world of their own or brings notes in (Markdown, Obsidian). Each is watched or writes down the first hour.
- **Machine:** a short page for testers (what to try, how to report), and a feedback issue template. Then the fixes.

Done when: three people have installed it without help and each has run or prepared a session.

### Step 4. Hardening, no new features

From what steps 1 to 3 find, and these whatever they find:

- **Data safety drills:** restore from a backup on another computer; a library moved between Windows, macOS and Linux; what the app says when opened on a library from a newer version; power lost during a save.
- **Size:** a library of 10,000 records with pictures, and a world map at its limits, timed on a modest laptop.
- **Security:** a review of the table server (it listens on the local network), of what a `.worldbook` or an imported file can do, and of the updater.
- **Licences and credits:** every bundled picture, font and text against the rule (CC0, CC BY or MIT), with the attribution the SRD 5.2.1 and CC BY works require, in one page.
- **The remainders:** each "not done" in the notes is either done, or written in the guide as a limit, or dropped.

Done when: no fault is open that loses data, stops a session or stops an install.

### Step 5. Signing (a decision, section 6)

The installers are not signed with Apple or Microsoft certificates, by an earlier decision. For a release it is worth deciding again: the warnings are the first thing a newcomer sees, and step 3 will show how many get past them.

### Step 6. The words

- The guides read through by someone new to it, start to finish.
- Screenshots made again. The README without "still the beta".
- What is supported and for how long: which systems, which versions, where to ask.
- The release note.

### Step 7. Release candidate

- A candidate build, used by the owner and the testers for two weeks.
- No change in that time but fixes for faults found in it.
- Then the release, from the same commit.

## 5. Not part of this

Decided before, and unchanged: play over the internet, an assistant, sync and co-GMs, a rich-text editor, other game systems. New features of any kind wait until after the release.

## 6. Decisions for the owner

1. **The number.** 1.0.0 was called the beta, so the release needs a number that says it is more. I would call it **2.0.0**: every 1.x is then the beta, plainly.
2. **Signing.** Stay unsigned and say so, or pay for it: an Apple Developer membership (about 99 US dollars a year) covers macOS; Windows needs a code signing certificate or Microsoft's signing service (a monthly fee, and it needs proof of identity). I would decide after step 3, on how the testers fare.
3. **Other people.** Whether there are to be testers at all, and how many. Without them, row e stays open and the release rests on the owner's table alone. I would not release without at least three.
4. **Touch.** Whether a finger on the map tools must work for the release, or the release says "mouse and keyboard" for drawing. I would make pinching work and say the rest.
5. **Systems.** The oldest Windows and macOS the release promises to run on. Today nothing is promised.
6. **When.** A date, or "when the steps are done". I would not set a date: steps 1 and 3 run at the pace of real sessions.
