# Security review, 1.1.36

[← README](../README.md) · [Reporting a vulnerability](../SECURITY.md) · [Credits and licences](CREDITS.md)

The review of release plan step 4 (14 December 2026): what someone on the GM's network can reach on the table, what a file brought into the app can do, and how the desktop app's updates are checked. It says what was looked at, what was wrong and is now fixed (each fix held by a test), and what was not done. It claims no more than was checked: the code was read, and what is written as tested was tried against the server in tests (`tests/security.test.ts`, `tests/updater.test.ts`) or in a browser. Nothing here was tried on a real Mac or Windows PC, nor against a real attacker's tools.

How the app is meant to be used, and what it trusts, is in [SECURITY.md](../SECURITY.md) at the top of the project; this page does not repeat it.

## The table server

The table listens on the network (port 4320) while the GM has it open. Only the player routes exist on it (`server/src/routes/player.ts`, built by `server/src/app.ts` in player mode); the GM's routes are not there to be reached.

**Checked, and holding:**

- **No GM route.** Records, campaigns, backups, settings, libraries, publishing and the GM's pictures all answer "not found" on the table. (`tests/table.test.ts`, `tests/security.test.ts`, and `scripts/e2e-table.mjs` from outside, in a browser.)
- **Only what players were shown.** Every answer is built by `server/src/player/projection.ts` from what the GM revealed: to everyone, or to the campaign whose address it is. A campaign's own address (`/player/c/<code>`) lists no other campaign and opens no other campaign's characters. (`tests/handbookAddress.test.ts`, `tests/campaignReveals.test.ts` and others.)
- **Pictures.** A picture is sent only if players were given it (a shown map, a handout given out, a portrait, a record's picture marked for players), only by a plain file name (letters, digits, `.`, `-`, `_`) ending in `.png`, `.jpg`, `.webp` or `.gif`, and only from the library's pictures folder. Every way of climbing out (`..`, `%2F`, `%2e%2e`) is not found. The client's pages are sent from their own folder; hidden files are not sent.
- **What a player can change.** Only their own character's page, by its code: never the level, Thinning, the GM's notes, or a roll behind the screen.
- **Other websites.** A request is answered only at an address that a stranger's name can't be (no "DNS rebinding"), and one that changes anything only from the app's own pages (`server/src/guard.ts`). No answer allows another site to read it (no `Access-Control-Allow-Origin`, and `Cross-Origin-Resource-Policy: same-origin`). Pages carry a content policy with no inline or remote scripts and `frame-ancestors 'none'`.
- **Names with SQL or HTML in them** come back as the words they are; every query takes its values as parameters.

**Found, and fixed in 1.1.36:**

| What                                                                                            | Why it mattered                                                                                                                                 | Now                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Codes could be guessed as fast as the network allows                                            | A campaign's or a character's code is 8 letters from 31 (some 850 billion). With no limit, a script on the network could try thousands a second | A device that gives 30 wrong codes in ten minutes is told to wait, for every code, right or wrong, until the ten minutes are up or the GM closes the table (`server/src/player/codeGuesses.ts`). A few dozen tries in ten minutes leaves a guess no chance |
| The table took 25 MB from anyone                                                                | A player's largest send is a portrait (2 MB)                                                                                                    | The table takes 4 MB at most, and says so in plain words; the GM's app still takes 25 MB                                                                                                                                                                   |
| A refusal (a wrong address, another site) went out without the "don't sniff, don't frame" marks | An old browser could have shown it inside another site                                                                                          | Every answer carries them, and `X-Frame-Options: DENY` too                                                                                                                                                                                                 |
| An unexpected failure told the player its message                                               | It can name a file's place on the GM's computer, or the library's tables                                                                        | A player is told only that something went wrong on the GM's computer; the GM's app and the log still say what                                                                                                                                              |

A phone that is made to wait is told so in plain words, on the handbook's page and on My Character (tried in a browser: both, and again after the table was closed and opened).

**Left as they are, on purpose:**

- **The plain address** (`/player`, no code) shows the active campaign, and lists every campaign that isn't archived, as it did before campaigns had codes. That is the setting "Only campaign addresses on the table" (off unless the GM turns it on, in the handbook's card). With two groups at one table it should be on; the card says so.
- **The table speaks plain HTTP** on the home network. As [SECURITY.md](../SECURITY.md) says, it is not for public Wi-Fi or forwarding to the internet.

**Left, smaller:** the table holds as many "something changed" connections (`/api/player/events`) as are opened, with no limit per device; and a map shown to one campaign can be fetched by anyone who knows its file name (each name has 12 random letters, so no one does without being shown it).

## The GM's app on another device

Port 4330, closed until the GM opens it. Only read here, not tried further than `tests/remote.test.ts` does: a salted scrypt password, a session cookie that scripts can't read and other sites can't send (`HttpOnly`, `SameSite=Strict`), and nothing under `/api` but the sign-in before signing in. **Left:** wrong passwords lock out everyone, not only the device that sent them, so someone on the network can keep the GM's other device out for a quarter of an hour at a time. It can't get in by doing so.

## What a file brought in can do

The files are a backup, a "back up everything" file, a whole-world ZIP, a campaign export, a `.worldbook`, a rules pack, a copy of 5etools, and notes (Markdown or an Obsidian vault, loose or in a ZIP).

**Checked, and holding:**

- **Climbing out of the folder ("zip slip").** No archive is unpacked onto the disk as it stands. Notes, worldbooks and "back up everything" files check every name: no `..`, no name starting with `/` or a drive letter, no backslash. A worldbook's files land only inside its own folder (checked twice).
- **Links (symlinks).** Nothing in an archive is ever made a link: every file is read as bytes and written as a plain file. A folder of notes skips links.
- **Pictures that carry script.** A picture is kept only if its first bytes say it is a PNG, JPEG, WebP or GIF; SVG is never kept. Pictures are sent with their own type and `nosniff`, so a file that pretends to be a picture is never run as a page.
- **HTML and script in text.** Lore, notes, recaps and names are shown as text: Markdown is drawn without raw HTML, links that would run script (`javascript:`, `data:`) are dropped, and the pages' content policy runs no inline script whatever gets through. The only HTML the app writes by hand is its own map pins. (`tests/security.test.ts` draws hostile Markdown and checks the client for any other way in.)
- **SQL in names.** Values always go in as parameters; the columns of an imported row are checked against the table's own.
- **How much.** A file sent to the app is at most 300 MB (60 MB for a picture); notes and worldbooks also limit each file inside, the total and how many.

**Found, and fixed in 1.1.36:**

| What                                                                                                                                                     | Why it mattered                                                                                                                                                                                                                | Now                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A rules pack, a 5etools copy, a backup's database and pictures, a "back up everything" file and a whole-world ZIP read their files with no limit on size | A ZIP says how big each file in it is, and may lie. A 3 MB rules pack unpacked to 3 GB here (6.5 GB of memory): enough to stop the app on most laptops ("a ZIP bomb")                                                          | Nothing is unpacked that says it is larger than its kind ever is (a page of rules 8 MB, a 5etools file 64 MB, a picture 60 MB, a library's database 2 GB), with a total for each archive (`server/src/lib/zip.ts`) |
| A "back up everything" file could bring in a worldbook with the id of the one that comes with the app, or one carrying patterns the app runs             | A `.worldbook` can do neither (it is refused, or the patterns are taken out); this file went round that. An installed copy stands in for the built-in Oros, and a pattern can be written to take minutes on each page it reads | A built-in worldbook's id is skipped; and no worldbook but the app's own is ever read with patterns, however it arrived (`withoutPatterns` in `server/src/packs/registry.ts`)                                      |
| A worldbook's map named its picture by any path                                                                                                          | `"image": "../../private.png"` read a picture from anywhere on the computer into the library                                                                                                                                   | The picture must be a plain name beside its pins, and a picture by its bytes                                                                                                                                       |
| A worldbook's pictures were taken by their names                                                                                                         | A `.jpeg` was kept under a name the app never sends (a broken picture); a file that wasn't a picture was kept                                                                                                                  | Taken only if a picture, and named for what it is                                                                                                                                                                  |
| A worldbook's file names could hold `:` or end in a dot                                                                                                  | On Windows, `a.md:b.md` writes into a hidden part of another file                                                                                                                                                              | Refused, with the other letters Windows refuses                                                                                                                                                                    |
| A backup's pictures could be named `..` or start with a dot                                                                                              | Writing one failed the restore half-way through, or left a hidden file                                                                                                                                                         | Only plain names come back                                                                                                                                                                                         |

**Left:**

- A backup, a "back up everything" file and a whole-world ZIP bring in a whole library, as they are meant to: whatever their database holds becomes the library. They should come from the GM's own backups or from someone trusted.
- A 5etools copy and a backup are read whole into memory (up to their 300 MB). A laptop with little memory may struggle with the largest; this is the other half of step 4's sizes.

## The updater

Read in `src-tauri/` and `.github/workflows/desktop.yml`, and the published 1.1.13 update checked by hand.

- **Where updates come from.** The app asks only for the version the GM chose, at this project's own releases over HTTPS (`https://github.com/n1x-shell/Worldkeeper/releases/download/<tag>/latest.json`). The tag must be a plain version (`v1.2.3`, or `v1.2.3-beta.1`); anything else is refused before an address is made. Another address is read only in a development build. The window never shows another site, so no page elsewhere can ask for an update.
- **What is installed.** Tauri's updater checks each download against the public key in `src-tauri/tauri.conf.json` (minisign, key id `DF2173ABA7286DC8`) before installing it, and installs only a version newer than the one running. A file changed after signing, or signed with another key, is refused.
- **Proof, here.** `scripts/verify-update.mjs` makes the same check in plain Node. It accepts the published 1.1.13 Windows update with its signature from `latest.json`, and refuses the same file with one byte changed. `tests/updater.test.ts` holds it to refusing a changed file, another key, a forged key id and a changed trusted comment, and the app's settings to the project's key and address.
- **Fixed:** a release whose signatures don't match the app's key would have been published, and every GM's **Update and restart** would have failed on it. The release workflow now checks every signature against the key in `tauri.conf.json` before it publishes.
- **Left:** the check inside the app is Tauri's own (`tauri-plugin-updater`), trusted, not tested here: the desktop app can't be built in this container. The installers themselves are not signed with Apple's or Microsoft's certificates (the owner's decision, release plan section 6); [Installing](INSTALL.md) says what that means. The update key's private half is a repository secret: whoever holds it can publish an update every copy will install.

## What was not done

- Nothing was tried on a real Mac or Windows PC, or with the desktop app (it can't be built here): the desktop window's rules (`may_show` in `src-tauri/src/lib.rs`) were read, not tried.
- No scanner or fuzzer was run; dependencies were not audited beyond `npm audit` in CI.
- The table was tried from a browser on the same computer, not from a phone on another network.
