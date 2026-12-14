# Player View & Publishing

[← README](../README.md) · [Quick Start](QUICKSTART.md)

Worldkeeper separates GM-managed material from material deliberately revealed to players. Its player endpoints generate a dedicated player-safe projection, rather than sending every field to a browser and hiding secret elements with CSS. This is a security design, not a guarantee that every possible disclosure bug has been eliminated.

## How it looks and finds its way

The player view, the table server and the published handbook share one design with the GM app (Warm Parchment by default, Dark Codex as a toggle, remembered on each device). The top bar has **World** (home, the realms and **Print the handbook**), **Records** (all lore by kind, the faction web), **Maps**, **Campaign** (quests, recaps, the timeline, standing, treasure, handouts, the calendar, news from around the world, signs and omens) and **My Character** (your sheet on the table server, with **Print my sheet**, and Make a Character); the sidebar lists the current one's pages, and on a phone the menu holds everything. Hovering a link to an entry shows its card (on a phone, tap once for the card and again to open it); the cards come from the same player-only data as the pages, so they never show more. A test (`tests/playerBundle.test.ts`) checks that the handbook carries none of the GM app's code. The handbook needs a browser from 2023 or later (Safari 16.4, Chrome 111, Firefox 128; iOS 16.4 on iPhones and iPads).

## Local player view

Select **Player View** (the eye in the top bar) on the GM's computer; run from source, it is <http://127.0.0.1:4310/player>. This is useful for inspecting what the player interface displays, but **the GM app's own server also serves the GM app**. Do not treat this URL alone as an access control boundary when making the server reachable over a network.

## Player-only LAN server

**From the app:** on a campaign's overview, **The players' handbook → Open the table**. The GM's own server starts the player-only server on your network (port 4320, or `WORLDKEEPER_TABLE_PORT`), serving the open library; **Table open** shows in the top bar while it is, and **Close the table** stops it. It starts closed every time the app starts. This works the same in the desktop app and in the web version; the first time, your system may ask whether to let the app accept network connections.

**Or as a separate process,** from the source code, run:

```bash
npm run start:player
```

The separate process listens by default on port `4320` on all interfaces (`0.0.0.0`) and mounts none of the GM app's routes. It serves the library that is open in the GM app, and switches within a few seconds when the GM opens another. Players on the same trusted network can open `http://<your-computer>:4320`.

### Each campaign's handbook address

Every campaign has its own address on the table server, `http://<your-computer>:4320/player/c/<code>`, with a short private code. The campaign's overview page (**Campaign → Overview → The players' handbook**) shows the code, the full address on this computer's network and a QR code to scan at the table. That handbook shows what's revealed to everyone plus what that campaign has learned, and its campaign's quests, recaps, handouts, treasure, map, faction web and live session; nothing of any other campaign. Two groups can use the table server at the same time, each at its own address.

- **New code** makes a fresh address; the old one and its QR code stop working (for an address shared too widely).
- An archived campaign's address stops working. An unknown code shows "This handbook address isn't open".
- A phone that gives 30 wrong codes in ten minutes (a campaign's or a character's) is told to wait ten minutes before it may try any code again, so that no one on the network can find a code by trying them all. Closing the table and opening it again lets it try at once.
- On a campaign's address, a character page opens only for that campaign's characters. A character's page links to its campaign's handbook.
- The plain address, `http://<your-computer>:4320/player`, keeps showing the active campaign, as before. With two groups playing at once, tick **Only campaign addresses on the table** on the card: the plain address then shows no campaign, only a box for a campaign's code; a character's link still goes on to its campaign's address. The GM's own preview in the app is never limited.
- If the table server runs on another port, set `WORLDKEEPER_TABLE_PORT` for the GM app so the address and QR code match.

**Network precautions:** LAN exposure is not authentication. A handbook code keeps one group from wandering into another's handbook by accident; it is not a password. Use a trusted network and firewall restrictions; do not forward the port to the public internet. The GM app's server should remain bound to `127.0.0.1`. Do not set its `HOST` to `0.0.0.0` on a shared or untrusted network. To run the GM app from a tablet, use **Settings → The GM app on another device** instead: a separate, password-protected listener (see [Features](FEATURES.md#the-gm-app-on-another-device)).

### Character sheets

Each character in a campaign has a full D&D 2024 character sheet with a portrait, and a page for the world's own rules: their named memories, their true name and who knows it, and their Thinning track. On the GM's party screen, the sheet's **GM only** tab shows the player's private code and a link, `http://<your-computer>:4320/player/me/<code>`. A player opens that link (or **My Character** in the player menu, then types the code) to keep their sheet up to date.

- Players keep their whole sheet up to date, portrait included, except their level and Thinning, which the GM sets. The GM can edit everything, for a player who would rather not.
- The sheet's **Log** tab lists every change, who made it (the player or the GM) and when. Changes to the GM's setting mechanics, world ties and notes are never shown to players, and a player's save never changes them.
- Players can add memories, reword the ones they still have, and strike one when their Thinning goes up. A struck memory stays struck. The GM can restore one if the table agrees.
- On the table server, the **Make a Character** builder's **Send to my sheet** button fills in the sheet from a finished build. In the GM's own app, **Save to the party** adds it to a campaign's party instead, or fills in the party member it was opened for (GM only; never on the table server or the published handbook). **Print my sheet** on My Character prints the sheet on two pages, laid out like the official one.
- A character's sheet is visible only to whoever has its code, and to the GM. **New code** stops an old link working.
- The code is the only protection, so the same network precautions apply.
- Rules from the GM's imported rules packs (see [Rules packs](RULES_PACKS.md)) appear in sheets and the builder on the table server. The published handbook's builder has only the SRD, and nothing if the GM turned the SRD off.
- Character sheets are never part of the published handbook, which can't save anything, so it has no **My Character** item. Its builder still makes and prints a complete character.

## What players can see

On a record's **Reveal to players** tab (the **GM only** badge under its title opens it too), enable **Players know this record exists** before allowing the record to appear. Then select which material is allowed:

- The GM-authored player summary.
- Facts explicitly revealed through the application.
- Sections deliberately selected for publication, excluding sections identified as GM-only or secret.
- The record's pictures you ticked **Players see it** for (on the record's own page, under **Edit pictures**; or **Reveal and show** when you put one on the table display, which reveals the picture and the record to that campaign). A picture is GM only until ticked, and shows to players only once the record itself is revealed, to every group that knows the record.

**Campaign → Timeline** shows the world's history the GM has shown the group (to everyone, or to that campaign; never an event marked SECRET), the sessions it has played at their in-world dates (titled, with a link to the recap, once the recap is shown; until then just "Session N"), and dated calendar events shown to players. Planned sessions and sessions without a date aren't on it.

References to unrevealed records are designed to be removed. Other player-visible content includes only maps, markers, regions, quests and session recaps that meet publication controls. **Inspect maps, marker labels, relationship names, links, recaps, and uploaded images manually before publishing**, as those surfaces may reveal information indirectly.

## Reveal during a live session

1. Open the current live session.
2. Select the relevant record.
3. Choose to reveal existence, a permitted section, or a custom fact in your own words. With two or more campaigns, choose who learns it: this campaign (the default) or everyone.
4. Review the exact material players will receive.
5. Confirm. The event is logged in the session and can appear in the recap.

## Two or more groups in one world

With two or more campaigns, what one group learns stays with that group. A reveal goes either to **one campaign** (only its players see it) or to **everyone** (common knowledge: every campaign's players see it). A group sees everything revealed to everyone, plus what it learned itself; GM-only sections are never shown either way.

- **Who learns this:** the Reveal to players tab asks, defaulting to the active campaign; the live session's reveal offers **This campaign** (the session's) or **Everyone**. With one campaign, every reveal goes to everyone, as before.
- **Who knows what:** each section and fact shows who knows it (Everyone, or the campaigns), and the record's header says "Known to …" when only some campaigns know it. The preview shows exactly what the chosen campaign's players see.
- **Reveal to everyone** makes what one campaign learned common knowledge. **Only <campaign>** takes a world-wide reveal back to one campaign, after asking, since every other group loses it.
- **Maps, pins and outlines** work the same way: in the Atlas, when a map, pin or outline is not shown to everyone, a tick box per campaign under **Show only to** shows it to that campaign only. A pin's button says which it is: **Hidden from all players**, **Shown to some campaigns** or **Shown to all players**.
- The session log names who learned it ("Revealed to Table A: …").

Reveals from before v0.5.3 are to everyone. The published handbook shows what's revealed to everyone.

Do not copy secret text into an unrestricted player-summary field. A GM-only heading prevents that section from being selected, but it cannot judge the intent of newly written prose.

## Matching the published handbook

The handbook published on GitHub Pages shows the records the archive tags for players (with only their safe sections) and the setting's player text. A library you import yourself starts with nothing revealed. **Publish the handbook → For the Oros worldbook only: show players everything Oros's public handbook shows** (a closed section at the end of the page) reveals the same in your library, so the table server and the in-app player view show players what the handbook does. It also shows players the map pins of the places it reveals (pins added while their place was unrevealed start hidden). It shows what will change first, makes a backup, and only adds: nothing you've revealed is hidden, and player text you've written is kept. The handbook's build uses the same rules (`server/src/player/handbookReveals.ts`).

## Static handbook on GitHub Pages

The static handbook is a published **snapshot**, not a continuously synchronized live application.

1. Create a repository on GitHub for the handbook alone. It can be empty: the app starts it.
2. Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new), restricted to that repository, with two repository permissions: **Contents: Read and write** and **Pages: Read and write**.
3. Open **Publish the handbook** (Library menu) and enter `owner/repository` plus the token.
4. Review the player-visible material and select **Publish to GitHub Pages**.
5. Verify the live site in a private browsing session before distributing the link.
6. Re-publish after subsequent sessions when you want to update the snapshot.

Worldkeeper uploads the static site to `gh-pages` and turns GitHub Pages on for it. If GitHub won't let the token do that, the files are still uploaded and the app says how to turn Pages on by hand (the repository's **Settings → Pages**, "Deploy from a branch", `gh-pages`). Later publishes send only what changed.

A first publish with many pictures takes longer: GitHub asks programs to send no more than about one a second, and the app keeps to that. If GitHub asks it to slow down further, it waits and carries on; if the wait would be long, it tells you when to publish again.

**To try your repository and token without publishing anything**, from the source code: `WORLDKEEPER_GITHUB_TOKEN=<token> npm run publish:check -- owner/repository`. It publishes four test files to a branch of its own, checks GitHub holds them exactly, and deletes the branch. The application also offers **Download as ZIP** for another static host.

### Important publication risks

- **Public access:** GitHub Pages content is accessible to people beyond your intended group unless the hosting platform provides and you configure access restrictions. A hard-to-guess URL is not access control. Check GitHub's current plan and Pages visibility requirements before relying on private-repository behavior.
- **Git history:** Removing a secret from a later build does not automatically erase it from prior Git commits, caches, forks or downloaded snapshots. Treat anything published as potentially permanent.
- **Review indirect disclosures:** A marker label, image filename, map title, or a quest recap can reveal information even when the corresponding encyclopedia record is unpublished.
- **Secrets and credentials:** Publishing credentials are stored in `secrets.json` in the Worldkeeper data directory, outside the primary database and normal world exports. Protect filesystem access to this file and revoke a compromised token promptly.
- **No automatic update:** Players see the last successfully published snapshot, not necessarily the latest in-session changes.

For more on source records and safe imports, read [Data & Backups](DATA.md). To report a suspected disclosure vulnerability, see [Security Policy](../SECURITY.md).
