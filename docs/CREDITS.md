# Credits and licences

What comes with The Worldkeeper that someone else made, under what terms, and the credit each asks for. The rule the app keeps (release plan, step 4): every picture, font and text it carries is the project's own, or under CC0, CC BY or MIT (and, for fonts, the SIL Open Font License), or old enough to be free of copyright. Where something does not fit that rule it is said here, plainly.

The app's own code and text are by the Worldkeeper contributors, under the BSD 2-Clause licence in [LICENSE](../LICENSE).

## The rules: the SRD 5.2.1

The character rules, spells, creatures, magic items, equipment, hazards and rules tables that come with the app (`shared/srd/creatures.json`, `hazards.json`, `items.json`, `spells.json`, `tables.json` and `text.json`) are from the System Reference Document 5.2.1. The credit it asks for:

> This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

The SRD's text was read from its PDF and put in the app's own form (split into entries, its tables made data; some rules are shown shortened, as the app says where it does). A creature's environments, and the price and weight of gear, are facts recorded beside the SRD's entries, not text from any book. The Worldkeeper is not affiliated with or endorsed by Wizards of the Coast.

## The Oros worldbook

The world that comes with the app (`packs/worldkeeper/`): its lore, adventures, maps and tables are by the Worldkeeper contributors. Its rules (creatures, hazards, items and species, listed in `packs/worldkeeper/rules/README.md`) are under CC BY 4.0, and are credited as:

> The Oros worldbook's rules, by the Worldkeeper contributors, CC BY 4.0. https://creativecommons.org/licenses/by/4.0/

A worldbook that carries them, or a handbook that publishes them, carries that line with them.

## Pictures

### The engravings of world maps

463 small pictures in `client/src/assets/world/`, each listed by name, with the set and stamp it was cut from, in [their sources](../client/src/assets/world/SOURCES.md).

- **453 from K. M. Alexander's historical cartography brushes** (the Vischer, Walser, Widman, Janssonius, Donia, Hogenburg, Braun, Müller and de Fer Battlefield sets), which he gives to the public domain under **CC0**. No credit is asked; it is given: engravings cut from K. M. Alexander's brush sets, https://kmalexander.com/free-stuff/fantasy-map-brushes/.
- **2 great trees** (`greattree-01.png`, `greattree-02.png`): etchings by Jacob George Strutt from _Sylva Britannica_ (London, 1826), in the **public domain by age**, taken from Old Book Illustrations (https://www.oldbookillustrations.com/). Not a licence such as CC0, but a work two hundred years old that needs none.
- **8 great places** (`great-*.png`): lifted from the painted map of Oros below, so the project's own.

They are drawn into every world map the app makes, and go with any picture of one you take away.

### The painted grounds of battle maps

Six textures in `client/src/assets/plan/`: `stone.jpg`, `earth.jpg`, `rock.jpg`, `wood.jpg`, `grass.jpg` and `dirt.jpg`. Each is cut from a texture of **Poly Haven** (https://polyhaven.com), whose textures are in the public domain under **CC0**. No credit is asked; it is given. They go into every battle map drawn in the painted style.

### The maps of Oros

`packs/worldkeeper/maps/world-map.webp` (the painted map of Oros) and `packs/worldkeeper/maps/ethereal-map.webp` (the chart of the Ethereal Realm): the project's own pictures, part of the Oros worldbook.

### The app's icons

The desktop app's icons in `src-tauri/icons/` (`32x32.png`, `64x64.png`, `128x128.png`, `128x128@2x.png`, `icon.png`, `icon.icns`, `icon.ico`, `StoreLogo.png`, `Square30x30Logo.png`, `Square44x44Logo.png`, `Square71x71Logo.png`, `Square89x89Logo.png`, `Square107x107Logo.png`, `Square142x142Logo.png`, `Square150x150Logo.png`, `Square284x284Logo.png`, `Square310x310Logo.png`), drawn from `desktop/icon-source.png`, and the handbook's icon `client/player-site/public/icon.svg`: the project's own.

The small pictures on buttons and in menus are **Lucide** icons (https://lucide.dev), under the ISC licence: Copyright (c) 2026 Lucide Icons and Contributors. Those of them derived from Feather are under the MIT licence: Copyright (c) 2013-present Cole Bemis.

The screenshots in `docs/images/` are pictures of the app itself, used in the guides and the README, and are not part of the app.

## Fonts

Two fonts come with the app (as the files of their **Fontsource** packages), and are drawn into the world maps and plans it makes:

- **Cinzel** (`@fontsource/cinzel`): Copyright 2020 The Cinzel Project Authors (https://github.com/NDISCOVER/Cinzel).
- **EB Garamond** (`@fontsource/eb-garamond`): Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12).

Both are under the **SIL Open Font License 1.1**, which the rule allows for fonts (the owner's decision, 14 December 2026): a font under it may be bundled with an app and drawn into pictures, so long as the font is not sold by itself and its licence goes with it. [Its text](#the-sil-open-font-license) is at the end of this page.

## Place names

The names the app gives to places it makes up (`shared/placenames/towns.json` and `regions.json`) are from the owner's own lists, as [Place names](PLACE_NAMES.md) tells.

## Code by others

The app is built on other people's code, each under its own licence, all of which allow this use: React, React Router, React Markdown and remark-gfm, CodeMirror and Lezer, React Flow (`@xyflow/react`), Express, multer, Zod, adm-zip and better-sqlite3 (MIT); Leaflet (BSD 2-Clause); Lucide (ISC). The desktop app is built with Tauri (MIT or Apache 2.0) and carries Node.js (MIT, with the licences of what Node itself bundles).

One is not under a licence of that kind: **React Leaflet** (`react-leaflet` and `@react-leaflet/core`, which draw the Atlas's map) is under the **Hippocratic License 2.1**, which adds conditions on how the software may be used. It is code, not a picture, font or text, so the rule above does not name it; it is listed here so that it is known.

## Not bundled

What the app reads only when a GM gives it, and never carries itself: a copy of 5etools, the Open5e content it fetches when asked (each pack with its own licence, shown under Rules packs and carried with it), a rules pack, a worldbook, a backup and a GM's own notes and pictures. A GM's own books stay in their own library.

## The SIL Open Font License

The licence of Cinzel and EB Garamond, as it comes with them:

```
-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
