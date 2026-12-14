# Rules packs

The character sheet and the character builder draw on **rules packs**: spells, species, classes, subclasses, backgrounds and feats. A pack can also hold creatures, hazards and items: those imported from 5etools and Open5e do, and so can one you write yourself in Markdown (from v0.9.30).

- The **SRD 5.2.1** is built in, under CC-BY-4.0. You can turn it off in **Settings → Rules packs**. It holds everything the SRD has:
  - for players: 12 classes (each with its SRD subclass), 9 species, 4 backgrounds, 17 feats, 339 spells, weapons and armor;
  - for the GM: 330 creatures (stat blocks for the GM, the encounter tracker and NPC cards), 395 magic items, adventuring gear, poisons, 8 traps and 3 magical contagions (as hazard cards).

  So treasure, encounters, stat blocks and item rules work with no books imported. The SRD's text and numbers are read from the SRD itself (`scripts/srd/`).
- Anything else, such as material from your own books or your homebrew, comes in as a pack you import. Import it in **Settings → Rules packs**.

Packs are for your own table. They are stored once for all your libraries, in the data folder's `shared/rules.db`, and nowhere else. Each library keeps its own switches: whether it uses a pack, and whether it publishes it (a pack is on in the library you import it in, and off in the others until you tick it there; from v0.6.8, libraries from before keep every pack they were using). **Remove** takes a pack out of every library; to stop using it in one, untick it there. A library's backups don't include the packs (they're in `shared/`): keep your source books, or back up the data folder, to bring them back. Packs are:

- not in the app's repository or its releases;
- never in the published handbook, the player export, a campaign export or the JSON export;
- used by the GM app and your table server, so your players get them in their sheets and the builder at the table.

Keep pack files in a `rules-packs/` folder, or name them `…-rules-pack.zip`. The repository's `.gitignore` keeps both out of git.

## Importing your books from 5etools

### Getting a copy

5etools is a community project that keeps the published books' data as JSON files in a public source repository. Worldkeeper doesn't link to it or include any of it: find the project's source repository yourself, and download an archive of it as a zip (your code host's "Download ZIP" option for the repository works). The whole repository is large; a zip of just its `data` folder is enough. Only import books you own.

### Importing

**Settings → Rules packs → Import your books from 5etools** reads the zip directly: upload the zip of the 5etools repository (or of just its `data` folder). The app lists every book in it that has rules for character sheets, newest first, with how many spells, species, classes, subclasses, backgrounds, feats, creatures and items each holds. Tick the books you want and choose **Import**. Playtest (Unearthed Arcana) and unlisted sources are hidden unless you ask to see them.

The first time, these books are ticked:

- Player's Handbook (2024)
- Dungeon Master's Guide (2024)
- Monster Manual (2025)
- Eberron: Forge of the Artificer
- Tasha's Cauldron of Everything
- Xanathar's Guide to Everything
- Mordenkainen Presents: Monsters of the Multiverse
- Spelljammer: Astral Adventurer's Guide

After that, your last choice is remembered. The import makes one pack, **Your books (from 5etools)**, holding spells, species, classes and subclasses with their features, backgrounds, feats, creatures and items from the chosen books.

Where books overlap, the newest printing wins. A species from a book you didn't choose comes in only when a people page in your world names it (for example "Use the half-orc rules"), and is marked as an older printing. Every entry names its book and page. Importing again replaces the pack. The uploaded copy is kept only until you import (an hour at most) and then deleted; only the rules taken from it are stored, and like every pack they never leave your library.

Any combination of books works, from one book to every book in the copy, adventures included. The import was checked against a full 5etools copy with single books, the 2014 core books, the 2014 core with supplements, a single adventure, every official book, and everything in the copy. When you import again, your last choice is ticked, so tick any newly listed books yourself (the Dungeon Master's Guide and Monster Manual, for instance, if you chose before they had anything to import). A book that has only empty placeholder classes never replaces the real ones.

### Creatures and items

- **Creatures** become stat blocks in the app's own layout. They are for the GM only: they appear in **Live → Creatures and Items**, the encounter tracker's **Add a creature or person** box, and on NPC cards that name a book stat block (for example "Use the Priest stat block"). They are never sent to players: not in the rules the table server gives players, nor anywhere in the handbook.
- **Items** are the magic items, gear, weapons and armor of the chosen books, plus the generic magic items that fit many base items ("+1 Weapon", "Flame Tongue"). Their rules show in **Live → Creatures and Items**, in treasure (the GM's and the players' Party Treasure page), on character sheets (equipment and attuned items) and in the builder's starting kit. A player's server looks items up only by the names on their sheet or in the party's treasure; it has no way to list the books.

Items are found by the names people write: "Weapon, +1" finds "+1 Weapon", "Moon-Touched Sword (XGE)" drops the book code, "2 Daggers" finds the Dagger, and "Flame Tongue Longsword" finds Flame Tongue, with the Longsword's own rules.

## Your own items and spells

Magic items and spells you write yourself don't need a pack: make them in **Live → Creatures and Items → Your own** (or give an item record rules from its page). They are kept in the library, join the books' items and spells everywhere those are read, and travel with the library's backups and shared worldbooks. See [Features](FEATURES.md).

## The Oros worldbook's rules

A second built-in pack, **The Oros worldbook**, holds the world's own creatures and items for use in any campaign: 84 creatures and 8 hazards, and 34 items (the Aetheris and Kaelmar treasures, with their rules). Since v0.9.0 it also holds **40 species of the world's own** (`packs/worldkeeper/rules/species/`), open rules for its peoples that play as a book species, named after the world's own names (Cat-folk, Crow-folk, Taur'n, Shadowkin…), so the world is whole on the SRD alone. Each people names the book species first and the world's second ("Use the tabaxi rules. Without the book, use the cat-folk rules."): a GM who has the book gets the book's; the rest get the world's. They are open rules, so Books only sets them aside, and they go into the published handbook with the pack. It comes on with the Oros worldbook, and goes with it; in any other library, turn it on in **Settings → Rules packs**.

When the **Thinning** mechanic is switched off, the few entries that use Thinning, true names or Shardscarred use standard-rules versions instead (for example, the Glass's Thinning save becomes a DC 15 Charisma save that costs a level of Exhaustion and a memory). The pack is licensed CC BY 4.0, credited "The Oros worldbook, by the Worldkeeper contributors"; see `packs/worldkeeper/rules/README.md`.

## Open content from Open5e

**Settings → Rules packs → Add open content from Open5e** lists the openly licensed fifth-edition sources that [Open5e](https://open5e.com) publishes, each with its publisher and licence. Tick the ones you want and choose **Import**. Each source becomes its own pack, named after it, with its publisher and licence as the pack's source, so you can turn one off or remove it on its own. Importing a source again replaces its pack.

What comes in: creatures (as stat blocks for the GM), magic items and gear, spells, feats and backgrounds. Species and classes from these sources aren't imported yet.

The licences, as Open5e lists them (November 2026):

| Licence | Sources |
| --- | --- |
| CC BY 4.0 | Black Flag SRD (Kobold Press); Spells That Don't Suck |
| CC BY 4.0 or OGL 1.0a | Level Up A5E Adventurer's Guide, Dungeon Delver's Guide and Gate Pass Gazette (EN Publishing); SRD 5.1 |
| OGL 1.0a | Level Up A5E Monstrous Menagerie; Kobold Press's Tome of Beasts 1–3, Creature Codex, Deep Magic, Vault of Magic and Tome of Heroes; Tal'Dorei Campaign Setting |

The SRD 5.2 is already built in, so it's shown but can't be ticked. Many of these sources were written for the 2014 rules: check them before your players use them. Like every pack, what you import stays in your library.

## Books only

**Settings → Rules packs → Books only** sets the open rules aside in this library, so the app uses only your books. The open rules are the built-in SRD and openly licensed packs (Open5e, or any pack whose source names CC BY, OGL, CC0 or ORC). A worldbook's own rules (Oros's creatures and items) are the world's, so they stay.

- **It says what your books don't cover.** If your books have no classes, say, while the SRD has them, switching on tells you, and the open rules are kept for classes alone; everything else comes from your books.
- **Nothing is switched off for good.** The pack switches below stay as they were. Turn Books only off and the open rules are back as before.
- It needs at least one of your books in use in the library.
- The published handbook is unaffected: your books never reach it either way.

## How packs combine

- Where an imported pack and the SRD both have something, the pack wins.
- Where two imported packs both have something, the one imported most recently wins.
- Turning a pack off removes its rules from the sheets' choices and fill-ins. Sheets keep anything already filled in from it.
- A people's page in the world names the species rules it uses, for example "Use the sea elf rules". The sheet looks for a species of exactly that name (Sea Elf) in your packs.
- A world class page lists its subclasses. Any extra subclasses your packs add appear after the listed ones.

## The format

A pack is a **zip of Markdown files**. Folders are up to you.

Each file is one entry:

- first, `Key: value` lines;
- then a blank line;
- then the text.

Inside the text, `## ` headings mark traits (species) or features (classes and subclasses). A feature heading is written `## Level N: Name`.

### `pack.md` (required)

```
Pack: My Books
Source: PHB 2024 and others
```

The pack's name is its identity: importing a pack with the same name replaces it.

### Spell

```
Kind: spell
Name: Frost Lance
Level: 2
School: Evocation
Classes: Sorcerer, Wizard
Casting Time: Action
Range: 60 feet
Components: V, S, M (a sliver of ice)
Duration: Concentration, up to 1 minute

The text of the spell…
```

- `Level` is `0` (or `Cantrip`) to `9`.
- Concentration comes from `Duration`, Ritual from `Casting Time` (for example `Action or Ritual`), and Material from `Components`.

### Species

```
Kind: species
Name: Sea Elf
Size: Medium
Speed: 30
Creature Type: Humanoid

## Child of the Sea
The trait's text…

## Friend of the Sea
…
```

### Subclass

```
Kind: subclass
Name: Circle of the Moon
Class: Druid

What the subclass is about…

## Level 3: Circle Forms
…

## Level 6: Improved Circle Forms
…
```

### Class

Use this for a class whose features aren't in the SRD (for example the Artificer):

```
Kind: class
Name: Artificer

## Level 1: Tinkering Magic
…
```

### Background

```
Kind: background
Name: Artisan
Ability Scores: Strength, Dexterity, Intelligence
Feat: Crafter
Skills: Investigation, Persuasion
Tool: One kind of Artisan's Tools
Equipment: Choose A or B: (A) Artisan's Tools, 2 Pouches, Traveler's Clothes, 32 GP; or (B) 50 GP

A short description…
```

The builder takes its kit A (items and gold) from `Equipment`.

### Feat

```
Kind: feat
Name: Tough
Category: Origin
Prerequisite:

The feat's text…
```

`Category` is `Origin`, `General`, `Fighting Style` or `Epic Boon`.

### Creature

For the GM only: it appears in **Live → Creatures and Items**, the encounter tracker and on NPC cards that name it, like a creature from a book, and is never sent to players.

```
Kind: creature
Name: Ash Hound
Size: Medium
Type: Monstrosity
Alignment: Neutral Evil
AC: 14
HP: 6d8 + 12
Speed: 40 ft.
Abilities: 15, 14, 14, 3, 12, 6
Saves: Dex +4
Skills: Perception +3
Resistances: Fire
Senses: Darkvision 60 ft.
Languages: None
CR: 2
Environment: Mountain, Underdark

**Keen Smell.** The hound has Advantage on Wisdom (Perception) checks that rely on smell.

## Actions

**Bite.** Melee Attack Roll: +4, reach 5 ft. Hit: 7 (1d10 + 2) Piercing damage.

**Cinder Breath (Recharge 5–6).** Dexterity Saving Throw: DC 12, each creature in a 15-foot Cone…

## Legendary Actions

Legendary Action Uses: 2.

**Lope.** The hound moves up to half its Speed.
```

- Only `Name` is needed. What is left out is filled in: 10 in each ability, AC 10, 1 Hit Point, Speed 30 ft., CR 0.
- `HP` is a number, dice (`6d8 + 12`, and the average is worked out) or both (`39 (6d8 + 12)`).
- Ability scores go on one line in the usual order (`Abilities:`), or one to a line (`Str: 15` or `Strength: 15`).
- `CR` is `0`, `1/8`, `1/4`, `1/2` or `1` to `30`. XP and the Proficiency Bonus follow from it. Initiative is the Dexterity modifier unless you write `Initiative: +5`. Passive Perception is added to `Senses` if you leave it out.
- Also read: `Vulnerabilities`, `Immunities`, `Gear`.
- The text before any heading is the creature's traits. The headings are `## Traits`, `## Actions`, `## Bonus Actions`, `## Reactions` and `## Legendary Actions`. Each part begins with its name in bold and a full stop, as the books set them, or with a `### Name` line. A paragraph with no name belongs to the part before it.

### Hazard

A trap or other hazard, as a card for the GM, kept with the creatures.

```
Kind: hazard
Name: Ash Pit
Type: Nuisance Trap (Levels 1–4)
Trigger: A creature steps on the crust

The crust gives way…
```

### Item

Its rules show in **Live → Creatures and Items**, in treasure and on character sheets, like an item from a book.

```
Kind: item
Name: Lantern of the Last Light
Type: Wondrous Item
Rarity: Very Rare
Attunement: by a cleric
Value: 2,500 gp
Weight: 2

The item's text…
```

- `Rarity` is `Common`, `Uncommon`, `Rare`, `Very Rare`, `Legendary` or `Artifact`; leave it out for ordinary gear. An item with a rarity is a magic item.
- `Attunement` is `Yes`, or who may attune (`by a cleric`); leave it out if none is needed.
- `Value` is in gold pieces unless you write `sp`, `cp` or `pp`. `Weight` is in pounds.

If `Kind` is missing, a file's folder name gives it: `spells/`, `species/`, `classes/`, `subclasses/`, `backgrounds/`, `feats/`, `creatures/` (or `monsters/`), `hazards/` (or `traps/`) or `items/`.

Files that can't be read are listed when you import. The rest of the pack still comes in.
