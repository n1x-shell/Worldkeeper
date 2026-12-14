# Desktop app (Tauri)

The desktop app is the same Worldkeeper you get from `npm start`, packaged as a normal application window. You don't need a terminal or a browser to use it.

This page is for building and packaging the app. To install it, see [Installing The Worldkeeper](INSTALL.md); for the systems it supports, [What is supported](SUPPORT.md).

## How it works

```
The Worldkeeper (Tauri window)
  └─ starts → bundled Node.js runtime (sidecar, installed as `worldkeeper-node`)
                └─ runs → server/index.mjs  (API + built client, bound to 127.0.0.1 on port 43110)
                            └─ data → OS app-data folder (SQLite database, map images, backups)
```

- The Rust shell (`src-tauri/src/lib.rs`) does five things:
  1. takes its own port, 43110 (the page keeps the GM's preferences under its address, so the address stays the same between starts), or any free one if that is taken;
  2. starts the bundled server, bound only to `127.0.0.1`;
  3. waits until the server answers, then loads it in the window;
  4. shows a readable error with the log location if the server fails to start;
  5. stops the server cleanly (SIGTERM, then a forced stop) when you quit.
- No Tauri commands are exposed to the page, so the page has no native access beyond a normal browser tab.
- Everything works offline. The one request the app makes by itself is a daily check of this project's list of releases on GitHub for a newer version (**Settings → Updates**, switchable off); it sends nothing about you or your worlds. Set `WORLDKEEPER_NO_UPDATE_CHECK=1` to leave the check out altogether.

### Your table

Players can use the handbook on their phones while you play: on a campaign's overview, **Open the table**, then they scan its QR code or open its address. The app serves them on your network until you **Close the table** (or quit). The first time, your system may ask whether to allow network connections; allow it on your home network only.

### Libraries

The app opens the library you used last. With more than one, its start shows them to pick from, the last opened first (once per window). Switch any time from the Library menu (the gear), and manage them in **Library → Manage libraries**, where **Show in folder** opens a library's folder.

### Where your data lives

| OS | Folder |
| --- | --- |
| Linux | `~/.local/share/app.worldkeeper.desktop/` |
| macOS | `~/Library/Application Support/app.worldkeeper.desktop/` |
| Windows | `%APPDATA%\app.worldkeeper.desktop\` |

That folder contains:
- `libraries.json` and `libraries/`: your libraries, each with its own `worldkeeper.db`, `uploads/` and `backups/` (see [DATA.md](DATA.md))
- `shared/`: your books' rules (`rules.db`), worldbooks (`packs/`) and the publishing token (`secrets.json`), shared by every library
- `logs/worldkeeper.log` (the app's log: see [When something goes wrong](TROUBLESHOOTING.md#the-log)) and `logs/server.log` (whatever the server printed outside it; set aside as `server.log.1` at launch once it passes 1 MB)

To keep your data somewhere else, such as a synced folder, start the app with `WORLDKEEPER_DATA_DIR` set.

**Moving from the web version:** in the web version, use **Library → Backups → Back up this library**, then **Save a copy**. Then, in the desktop app, open **Library → Backups** and give that file to **Restore from a backup file**. To move every library at once, use **Back up everything** and, in the desktop app, **Library → Manage libraries → Open everything from a file**.

## Building

Build on each operating system you want to ship for. Tauri builds the window shell for the machine it runs on and does not cross-compile.

### Prerequisites

- Node.js 26 (the Active LTS, as in `.nvmrc`) and `npm install` completed. The Node version you build with is the one that ships inside the app, so `desktop:prepare` stops on one that isn't an LTS release (set `WORLDKEEPER_ALLOW_NON_LTS=1` to try one anyway). On Linux it strips the runtime's debug symbols, which keeps the app smaller (`WORLDKEEPER_NO_STRIP=1` keeps them).
- Rust (stable) through [rustup](https://rustup.rs).
- System libraries:
  - **Linux (Debian/Ubuntu):**
    ```bash
    sudo apt install libwebkit2gtk-4.1-dev build-essential libssl-dev libxdo-dev libayatana-appindicator3-dev librsvg2-dev file
    ```
  - **macOS:** Xcode Command Line Tools (`xcode-select --install`).
  - **Windows:** Microsoft C++ Build Tools and WebView2. WebView2 is preinstalled on Windows 10 and 11.

### Commands

```bash
npm run desktop:prepare   # bundle server + client + SQLite driver + Node runtime, and check that the bundle starts
npm run desktop:dev       # prepare, then open the app in development mode
npm run desktop:build     # prepare, then build installers into src-tauri/target/release/bundle/
```

Installers produced by `desktop:build`:

| OS | Installers |
| --- | --- |
| Linux | `.deb`, `.rpm`, `.AppImage` |
| macOS | `.app`, `.dmg` |
| Windows | `.msi`, `.exe` (NSIS) |

### Links

The app's window can't open new tabs, so links meant for one (the **Player View** button, links to GitHub) open in your default web browser. The player view opens at the app's local address, for example `http://127.0.0.1:<port>/player`.

### Trying a build

```bash
npm run desktop:smoke                                        # the app a release build made or installed on this system
node scripts/desktop-smoke.mjs path/to/the/app [arguments]   # or any build's program (a debug build, an AppImage)
```

`scripts/desktop-smoke.mjs` starts the real app on an empty data folder and checks it from outside: its server starts (the bundled Node.js, the database's native code); its window loads the app (the page's own script asks the server for `/api/meta`, and the server logs "the app's page has loaded" the first time); pages, scripts and the API answer; a record is written and read back and a backup made; the rules and the Oros worldbook that ship inside it are there; its folders hold what the list inside it names and nothing else, and a file the test leaves in them beforehand is removed when the app starts (see [What an update leaves behind](#what-an-update-leaves-behind)); nothing was logged as an error; and closing the app stops its server. On Linux it needs a display (`xvfb-run -a`).

The release workflow runs it on every system before uploading anything: on Linux against the installed `.deb` and against the AppImage, on macOS against the program inside the `.app`, on Windows against the app as the installer installs it. A build that fails it is not published.

### Release builds

The **Desktop installers** workflow (`.github/workflows/desktop.yml`) builds on Linux, macOS and Windows, because Tauri doesn't cross-compile:

- **Pushing a version tag** (such as `v0.3.0`), or publishing a release that creates one, builds all three. When every build passes, their installers are attached to that tag's release.
- **Running it by hand** from the Actions tab builds any branch. Give it a release tag to build that tag and attach the installers to its release (for example, to add installers to a release made before this step existed).

Each run also keeps the installers as downloads on its Actions page for 90 days.

`desktop:prepare` writes:
- `desktop/build/server/` — `index.mjs` (one bundled file) plus the native `better-sqlite3` module
- `desktop/build/client/` — the built client
- `src-tauri/binaries/worldkeeper-node-<target-triple>` — the Node.js runtime

These are build outputs and are git-ignored.

### Size

Installers are about 50 MB (Linux `.deb` and `.rpm` were measured; other formats should be similar). The installed app is about 140 MB:
- the Node.js runtime: about 120 MB
- the server and client: about 16 MB

A later version could shrink this with Node's single-executable feature once it supports native modules cleanly.

### Updating itself ("Update and restart")

From v0.9.18 the app can replace itself with a newer release (Windows, macOS, and the Linux AppImage; a `.deb` or `.rpm` is the package manager's to upgrade).

How it works:

1. The page asks by going to `/__shell/update?tag=v1.2.3` on the local server. The shell sees that navigation (`on_navigation` in `src-tauri/src/lib.rs`), cancels it, and does the rest itself. No Tauri command is exposed to the page.
2. The shell reads `https://github.com/n1x-shell/Worldkeeper/releases/download/<tag>/latest.json`. The tag must be a plain version tag; the address is otherwise fixed in the shell.
3. It downloads the file that manifest names for this system and checks its signature against the public key in `src-tauri/tauri.conf.json` (`plugins.updater.pubkey`). A file that doesn't match is refused.
4. It stops the local server (which closes the library), installs, and restarts.
5. What it is doing is written to `update-status.json` in the data folder; the server passes that to the page (`GET /api/update` → `install`).

**The update key.** Updates are signed with a key pair made by `tauri signer generate`. This has nothing to do with Apple or Microsoft code signing, and costs nothing.

- The **public** key is in `tauri.conf.json`. It is not a secret.
- The **private** key is the repository secret `TAURI_SIGNING_PRIVATE_KEY` (with `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if it has a password). It is never in the repository; `tests/updateCheck.test.ts` checks that.
- Keep a copy of the private key somewhere safe. **If it is lost, apps already installed can't be updated in place any more** (a new key means a new public key, which only a manually installed version can bring). **If it leaks, whoever has it could sign an update those apps would accept**, though they would also need to get it onto this project's releases page.

**In the release workflow** (`.github/workflows/desktop.yml`): with the secret set, the build adds `--config '{"bundle":{"createUpdaterArtifacts":true}}'`, which makes a `.sig` beside each file the updater can install; the release job runs `scripts/updater-manifest.mjs` to write `latest.json` (each system's file, as GitHub names it, with its signature) and attaches it to the release. Without the secret the build and the release are exactly as before, and the app shows a link instead of the button (the server only offers the button for a release that has `latest.json`).

**Trying it locally** (how v0.9.18 was checked, on Linux):

1. Build two signed development AppImages, the second as a higher version: `TAURI_SIGNING_PRIVATE_KEY=… npm run desktop:build -- --debug --bundles appimage --config '{"bundle":{"createUpdaterArtifacts":true}}'`, then the same with `"version":"<higher>"` added to the config.
2. Put the second AppImage (named as GitHub would name it, spaces as dots) in a folder with a `latest.json` from `scripts/updater-manifest.mjs`, its `url` changed to `http://127.0.0.1:8765/…`, and serve the folder (`python3 -m http.server 8765`).
3. Run the first AppImage with `WORLDKEEPER_UPDATE_ENDPOINT=http://127.0.0.1:8765/latest.json`, and press **Update and restart** (give the data folder a `shared/update.json` that names the higher version as `installable`, so the button shows). `WORLDKEEPER_UPDATE_NOW=v<higher>` does the same without a hand on the mouse.
4. The AppImage file becomes the second one, byte for byte, and the app opens again. Change one byte of the served file and the update is refused ("The signature verification failed"), with the app file untouched and the app still running.

Both variables are read by development builds only (`cfg!(debug_assertions)`); a release build ignores them.

### What an update leaves behind

From 1.1.13. How an update replaces the app differs by system (the two NSIS rows were read in the installer script the build tool carries, `@tauri-apps/cli` 2.13.0: "In update mode, always proceeds without uninstalling"):

| System | What the update does | Old files left |
| --- | --- | --- |
| macOS | swaps the whole `.app` | none |
| Linux AppImage | replaces the one file | none |
| Linux `.deb`, `.rpm` | the package manager removes what the new package lacks | none |
| Windows, the `.msi` run by hand | Windows Installer upgrades it; expected to remove the old version first, but **not checked** (its template is not in the Linux build tool) | not known |
| Windows, **Update and restart** (the NSIS `-setup.exe`, run with `/UPDATE`) | writes each new file over the old; the old version's uninstaller is **not** run | every file the new version no longer ships |
| Windows, the `-setup.exe` run by hand over an older version | asks; "Uninstall before installing" is the choice already made | only if the GM chooses "Do not uninstall" |

On Windows the files left are mostly the page's scripts, whose names change with every build (72 files, 3.6 MB, from 1.0.0 to 1.1.12). Three things read a folder and so could be misled by them: publishing the handbook (every file of `player-site/` was published, and listed for reading offline), the database's driver (`better-sqlite3` loads `build/Release/better_sqlite3.node` before the build that ships in `prebuilds/`; versions before 0.6.5 shipped the former), and worldbooks (found by folder in `packs/`).

So the app knows its own files:

- `scripts/desktop-prepare.mjs` writes `server/shipped.json` (`scripts/shipped-list.mjs`): the version, and every file of the five folders the app ships (`server/`, `client/`, `player-site/`, `additions/`, `packs/`), itself included. The build stops on a link, which the list can't describe, and checks after the bundled server's trial run that the folders still hold exactly what the list says.
- When the GM's server starts (`server/src/shipped.ts`, called from `server/src/index.ts` before the library is opened) it removes every plain file in those five folders that the list does not name, and folders left empty. It does this only if the list is this version's and every file it names is there; otherwise it removes nothing and says why. Names are compared without regard to capitals. Links are neither followed nor removed. A file it can't remove (the folder belongs to an administrator) is counted and left. It never stops the app from starting.
- Publishing the handbook takes only files the list names (`handbookShips`), so the old files are not published even where they could not be removed.
- One line in the log, and in the details for a bug report, says what was found: `the app’s own files: 1336, as shipped`, or how many were removed, could not be removed, or are missing.
- The smoke test above does to the app what an update on Windows does: before starting it, it writes one file into `client/assets/` that no list names (where it can find the app's folder and write to it: beside the program on Windows, in the bundle's `Resources` on macOS; not in an installed Linux package, nor an AppImage). The app must then say it removed exactly one file, and the file must be gone. Where it left none, the app must say "as shipped". Either way a list that missed a file would show, before a release is published: the missed file would be reported as removed too. (In a build folder, `target/debug` or `target/release`, older builds' files are expected and their removal is only noted.) So each release's Windows and macOS builds try the removal for real.

Run from source there is no list and none of this happens. The app's folder is the app's alone: anything else put in the five folders is removed at the next start, as an update on macOS or of an AppImage has always done.

How it was checked (1.1.13): on Linux, the files of the released 1.0.0 and 0.6.0 Linux installers, with this version's written over them as the NSIS installer does, and the bundled server started on the result as the shell starts it. On Windows and macOS, by the smoke test in the workflow's build of this version: on Windows the app the `-setup.exe` installed (for the user, in `%LOCALAPPDATA%`), on macOS the `.app`; each found its 1,336 files and removed the one file left in its folder. Not checked: an installed older version updating itself on Windows.

### Signing

The released installers are unsigned (the owner's decision, `docs/BETA_PLAN.md` §5, confirmed for 2.0.0 in `docs/RELEASE_PLAN.md` §6); [Installing The Worldkeeper](INSTALL.md) tells GMs how to open them.

Unsigned builds work, but:
- **macOS** Gatekeeper and **Windows** SmartScreen will show warnings.
- To remove the warnings, configure signing in `src-tauri/tauri.conf.json` (see the Tauri documentation on code signing) before you distribute the app.

## Troubleshooting

- **The window shows "could not start":** open `logs/server.log` and `logs/worldkeeper.log` in the data folder. Common causes:
  - the app was built without `npm run desktop:prepare` — rebuild with it
- **A page says a library could not be opened or updated:** see [When something goes wrong](TROUBLESHOOTING.md).
- **Two windows open at once:** both use the same database. SQLite handles this safely, and a page that changed in another window offers **Keep mine** or **Take theirs**, but one window is less confusing.
- **Players on your network:** the GM's app only listens on this computer; the table is a separate server. Open it from a campaign's overview (**Open the table**), as under [Your table](#your-table) above. See [Players can't open the table](TROUBLESHOOTING.md#players-cant-open-the-table) if their phones can't reach it.
