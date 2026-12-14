# What is supported

Which computers The Worldkeeper runs on, which versions are looked after, what is promised about your worlds and for how long, and where to ask. What the app does not do is in [What it does not do](LIMITS.md).

Every 1.x version is the beta. 2.0.0, the first release, is being prepared ([the release plan](RELEASE_PLAN.md)); this page says what it will promise.

## Computers

| Your computer                                                                                    | How to get the app                                                                                    |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Windows 10 or 11                                                                                 | The installer (`-setup.exe`, or the `.msi`)                                                           |
| A Mac with Apple silicon (M1 or later), macOS 12 Monterey or newer                               | The `.dmg`                                                                                            |
| Linux on a 64-bit Intel or AMD processor (Debian and Ubuntu; Fedora and openSUSE; anything else) | The `.deb`, the `.rpm`, or the `.AppImage`                                                            |
| A Mac with an Intel processor, or any of the above                                               | [From the source code](../README.md#run-from-source), with Node.js 22 or later (26 is the one to use) |

Which file is which, and how to install it, is in [Installing and updating](INSTALL.md).

Older systems (Windows 7 or 8, macOS 11 Big Sur and before) are not promised. The app may still run on them, but a fault seen only there will not be fixed.

**The players' handbook** needs a browser from 2023 or later on the players' phones and tablets: Safari 16.4 (iOS 16.4 on an iPhone or iPad), Chrome 111 or Firefox 128.

**The GM's app in a browser** (run from source, or opened on another device): every change is tried in Chrome's engine, and the map tools and the handbook in Safari's as well. Firefox is not tried.

## Versions

- **Only the newest version gets fixes.** A fault is fixed in a new version, not in the old ones. If something goes wrong, update first if you can, and see whether it still happens.
- **The app updates itself.** Once a day it looks for a newer version (you can turn this off in **Settings → Updates**), and when there is one, **Update and restart** downloads it, checks that it is the project's own, installs it and opens again. This works in the desktop app on Windows, on macOS and in the Linux AppImage; a Linux `.deb` or `.rpm` is updated by your package manager, and the source code with `git pull`. See [Updating](INSTALL.md#updating).
- **You never need to uninstall first.** A new version installs over the old one, and your worlds are not in the app's folder.

## Your worlds, from version to version

The full promise is in [the upgrade promise](DATA.md#the-upgrade-promise). In short:

- **Every 2.x version opens every library made since 0.5.0**, with everything in it. A copy of the library is made before a new version changes how it is stored, and the change is made whole or not at all.
- **Your backups keep working**: a backup made by 1.0.0 or later restores in every later version.
- **A library made or opened by 2.x needs 2.x.** Don't take it back to a 1.x version: one that can't read it refuses it and changes nothing. To go back, restore the copy made before the update.
- **It is tested.** Every release is checked against real libraries made by older versions of the app, from 0.5.0 on, and is not published if one of them fails.

It does not promise that there are no bugs. Keep a copy of your own somewhere else (**Library → Backups → Back up everything**).

## Touch

- **Pinching works**: two fingers draw the world map maker's sheet, a battle map, the Atlas and the players' maps larger or smaller.
- **Drawing needs a mouse and keyboard**: painting, the pen, and changing a world map or a battle map by hand are made for a mouse (all but painting and the pen can also be done from the keyboard).
- **Reading and running a session** work on a tablet held either way, and the players' handbook is laid out for phones.

## The installers are not signed

Signing costs a yearly fee to Apple and to a certificate company, and this project doesn't pay it. So the first time you open the app:

- **Windows** shows a blue box, **Windows protected your PC**. Click **More info**, then **Run anyway**.
- **macOS** says the app can't be opened because it can't check it for malicious software. Click **Done**, then open **System Settings → Privacy & Security** and click **Open Anyway**. If it says the app **"is damaged and can't be opened"**, it isn't: [Installing](INSTALL.md#macos) has the one command that fixes it.

The warning means the system doesn't know who made the app, not that anything was found wrong with it. [Installing and updating](INSTALL.md#the-installers-are-not-signed) has each step, and how to check that a download is the real one. Updates made from inside the app are signed with the project's own key, are refused if they don't match it, and bring no warning.

## Where to ask

- **Something went wrong:** open a [new issue](https://github.com/n1x-shell/Worldkeeper/issues/new/choose) on GitHub and choose **Something went wrong**. In the app, **Settings → Help and bug reports → Copy details for a bug report** gives the details to paste in, with nothing from your world in them. See [Reporting a bug](TROUBLESHOOTING.md#reporting-a-bug).
- **An idea, or a question:** open a new issue and choose **An idea**, or a blank one.
- **A security fault:** don't open a public issue; follow [the security policy](../SECURITY.md).

Opening an issue needs a free GitHub account. Issues are public, so never attach a library or a backup. There is no paid support, and no promised time for an answer.

## Not part of the app

Play over the internet (the table is the people in the room, on your own network), other game systems than D&D 2024 (books written for the 2014 rules import, and characters are built the 2024 way), syncing between computers, and a co-GM working at the same time. An assistant is not part of it either. New features of any kind wait until after 2.0.0.
