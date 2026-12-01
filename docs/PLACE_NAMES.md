# Place names

Towns and regions for the app to draw on when it must make a name up: on a world map, and for a plan of a place. The names are the owner's two lists, given on 1 December 2026 (1,000 town names in 20 categories and 500 region names in 10), gone through and kept as data.

- `shared/placenames/towns.json`: 900 town names in 20 lists.
- `shared/placenames/regions.json`: 482 region names in 12 lists.
- `shared/placenames/index.ts`: how a name is chosen.
- `tests/placeNames.test.ts`: the checks, which read whatever the two files hold.

![A world made by the app and named from the lists: Barnacle Bay on its island, Mossbark and Hollowoak in the woods, Hammerdeep under the southern mountains, and regions called the Skybreaker Peaks and the Crown of Leaves where the peaks and the leaves are](images/world-map-named.jpg)

## What was found in the lists

The owner asked that the lists be analysed for duplicates and for names "too same-same". Of the 1,500 names, **1382 were kept and 118 left out**:

| Why                                                                        | How many |
| -------------------------------------------------------------------------- | -------- |
| The same name twice (once as a town, once as a region)                     | 2        |
| A letter apart from a name already kept                                    | 31       |
| Two letters apart from one already kept, and both made-up words            | 51       |
| The name of a place in Oros, the world that comes with the app             | 8        |
| A name I know from someone else's book or game, or with an unhappy meaning | 26       |

**The lists lean on a few endings.** Of the single-word town names as given, 80 ended in -haven, 37 in -brook, 35 in -cross and 30 in -watch; and the made-up names of the Elven, Ancient and Orcish lists were largely one pattern with the first letters changed (Faeloria, Naeloria, Saeloria, Vaeloria; Darathis, Karathis, Emrathis, Galathis, Varkathis). The second kind were culled, which is why those three lists are the shortest now (29, 26 and 36 names). The first kind were not: Bellhaven and Millhaven are different names that share a word, and taking out every such pair would have left little. They are dealt with where it matters, on the sheet (below).

**What "too near" means here**, exactly, since the test holds any later addition to it: two names are too near if they are the same once "The", spaces and marks are taken away; or one letter apart (a letter changed, added, dropped, or two swapped); or two letters apart when both are made-up words and not plain words joined (so Darathis and Emrathis, but not Bellhaven and Millhaven). A town and a region may be named for one another (Witchfen, the Witchfens) but may not be the same name.

**The screen for other people's names is mine, by recognition, and is not a clearance.** The lists themselves say they were "not screened for originality or existing intellectual property". I took out what I knew; there will be names I did not know. Compound names of ordinary words that also occur in fiction (Eastwatch, Stonehelm, Starfall, Stillwater) were kept, since nobody owns them.

**Re-sorted to suit:** the coastal regions were split into coasts (36), islands and archipelagos (10) and seas (3), so that a mainland is never named an archipelago and no land is named a sea.

## How a name is chosen

Every list says what it `fits`, each by a weight. A thing asks for a name by what it is, and gets one from the lists that fit:

| Asked by                        | What decides the lists                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A town on a world map           | The ground it stands on: on the shore, coastal names; near mountains, mountain names (and some dwarven); in a wood, forest names (and some elven); in marsh, barrens or the north of the sheet, those; on open ground, classic and rural names with a few holy, fortress and unusual ones. A town in a wood never has a plain's name                                                            |
| A region on a world map         | What it mostly is: wooded, mountainous, marshy, barren, northern, with a shore, or islands; with a little of the names of kingdoms, which suit any realm. A region whose name says it is a coast, a range, a desert, a marsh or isles is only given to one that is                                                                                                                              |
| A whole land                    | One word, from the regions' made-up names                                                                                                                                                                                                                                                                                                                                                       |
| The sea                         | One map in three has one of the lists' three seas (a frozen one only in the north); the others are named as before, since the lists have so few                                                                                                                                                                                                                                                 |
| A manner, if the GM chooses one | Grim, Gothic, Elven, Dwarven, Orcish, Of the desert, Ancient, Arcane, Holy, Of the deep places, Otherworldly, Strange: about two names in three are then of that manner, and the rest by the ground                                                                                                                                                                                             |
| A plan of a place               | Its kind: a cave, underground names; a dungeon, underground, ancient and grim ones (a mine, dwarven); a temple, holy; a keep, fortress; a tower, arcane or fortress; a house or shop, classic; a cottage or stable, rural; a settlement by its water, its country and its walls; a place aloft, adrift or in the void, otherworldly. An inn and a ship are called as a sign is: The Blind Raven |

**None alike on one sheet.** Whatever is chosen is the least like the names the sheet has already: not one that begins as another does (Frostford and Frostgate, or Frostford in the Frostbound Territories), nor one a letter or two off another; and, where it can be helped, not one that ends as another does (two -havens, two "...'s Rest"). The GM's own names count. This is what keeps the lists' sameness off a map.

**The same every time.** A map's number and choices always give the same names. Naming one town yourself does not rename another, unless the other's name was like the one you gave.

**Old maps keep their names.** A world map made before this had names made of sounds (Veyiaris, the Eternal Crown). A map only draws on the lists if it says so (`manner` in its choices), so a map kept earlier is the same map. New worlds made on the page say so; the page offers both.

## Adding names

Put the name in the list it belongs to, in `towns.json` or `regions.json`, and run `npx vitest run tests/placeNames.test.ts`. The test says if it is already there, is too near another, or is a place of Oros, and names both.

To add a list, add an entry beside the others:

```json
"steppe": {
  "label": "Towns of the grass sea",
  "fits": { "open": 2, "orcish": 1 },
  "names": ["Windgrass", "Horsewell"]
}
```

The tags a list can fit are: the lie of the land (`open`, `coast`, `mountain`, `forest`, `marsh`, `waste`, `north`, `isles`, `sea`); the manners (`grim`, `gothic`, `elven`, `dwarven`, `orcish`, `desert`, `ancient`, `arcane`, `holy`, `deep`, `otherworldly`, `strange`); and kinds of place (`dungeon`, `cave`, `mine`, `temple`, `fortress`, `tavern`, `ship`, `town`, `farm`, `fields`, `river`, `walled`, `tower`, `smithy`, `house`, `ruin`, `unearthly`). A weight of 3 is "this is what the list is for", 1 is "a few of these would not be out of place". A new tag needs something to ask for it, in `shared/world/make.ts` (the ground) or `suggestPlaceName` (plans).

If two plain words joined are refused as two letters apart, their second word is one the code does not know for a word: add it to `ELEMENTS` in `index.ts`.

## What it does not do

- The lists are part of the app. A GM cannot add names from inside the app, and a worldbook cannot carry its own.
- There are no names for seas, rivers, mountains as single peaks, or ships, beyond what is said above.
- A manner is for the whole map, not for one region of it.
- The name generator for people (Names, in the app) does not offer place names.

## Every name left out

### The same name twice

| Left out       | It was a | The one kept                  |
| -------------- | -------- | ----------------------------- |
| Hollow Crown   | town     | The Hollow Crown (a region)   |
| Kraken's Reach | town     | The Kraken's Reach (a region) |

### A letter apart

| Left out   | It was a | Too near   |
| ---------- | -------- | ---------- |
| Faerith    | town     | Caerith    |
| Laerith    | town     | Caerith    |
| Melithrae  | town     | Elithrae   |
| Naeloria   | town     | Faeloria   |
| Saeloria   | town     | Faeloria   |
| Silvarae   | town     | Ilvarae    |
| Vaeloria   | town     | Faeloria   |
| Varnhold   | town     | Garnhold   |
| Wyrmwood   | town     | Wormwood   |
| Oldcrag    | town     | Coldcrag   |
| Qadareth   | town     | Jadareth   |
| Elkstead   | town     | Elmstead   |
| Fenbrook   | town     | Fernbrook  |
| Reedhaven  | town     | Reefhaven  |
| Siltbrook  | town     | Saltbrook  |
| Dreamhaven | town     | Dreadhaven |
| Spellhaven | town     | Shellhaven |
| Greyfort   | town     | Greyford   |
| Karathis   | town     | Darathis   |
| Kelmora    | town     | Delmora    |
| Valamora   | town     | Palamora   |
| Yatharion  | town     | Datharion  |
| Krashnok   | town     | Grashnok   |
| Nar'Gor    | town     | Kar'Gor    |
| Ograth     | town     | Bog'Rath   |
| Vargash    | town     | Kargash    |
| Deephaven  | town     | Deerhaven  |
| Nullhaven  | town     | Gullhaven  |
| Timefall   | town     | Tidefall   |
| Maraveth   | region   | Maroveth   |
| Siltmark   | region   | Saltmark   |

### Two letters apart, both made-up words

| Left out   | It was a | Too near   |
| ---------- | -------- | ---------- |
| Lethariel  | town     | Althariel  |
| Orelith    | town     | Aurelith   |
| Quelarion  | town     | Elarion    |
| Raelith    | town     | Caerith    |
| Rynathiel  | town     | Myrathiel  |
| Selindor   | town     | Caelindor  |
| Sylareth   | town     | Nymareth   |
| Thaelindor | town     | Caelindor  |
| Theryndell | town     | Eryndell   |
| Valaneth   | town     | Celaneth   |
| Wynareth   | town     | Lunareth   |
| Karngrim   | town     | Dorngrim   |
| Zarnak     | town     | Durnak     |
| Sahareth   | town     | Jadareth   |
| Tazareth   | town     | Jadareth   |
| Vashkar    | town     | Ishkar     |
| Zaharim    | town     | Dahrim     |
| Abareth    | town     | Akarath    |
| Akarion    | town     | Elarion    |
| Amaroth    | town     | Akarath    |
| Belaroth   | town     | Velarith   |
| Elkarath   | town     | Akarath    |
| Emrathis   | town     | Darathis   |
| Galathis   | town     | Darathis   |
| Ikaroth    | town     | Akarath    |
| Ilkaris    | town     | Ankaris    |
| Iskarath   | town     | Akarath    |
| Kaldareth  | town     | Jadareth   |
| Nakaroth   | town     | Akarath    |
| Otharion   | town     | Datharion  |
| Rathakar   | town     | Rahzakar   |
| Talamar    | town     | Malakar    |
| Tharakis   | town     | Athrakis   |
| Varkathis  | town     | Darathis   |
| Xelakar    | town     | Malakar    |
| Zelkaroth  | town     | Ulkaroth   |
| Bagruk     | town     | Balgrum    |
| Dargash    | town     | Darakash   |
| Gargrom    | town     | Azgrom     |
| Grukmar    | town     | Grumdar    |
| Krogmar    | town     | Drokmar    |
| Morgash    | town     | Dorgath    |
| Rakgrom    | town     | Azgrom     |
| Thokmar    | town     | Drokmar    |
| Zargrom    | town     | Azgrom     |
| Velmoria   | region   | Valdoria   |
| Vasharim   | region   | Zaharim    |
| Valdrheim  | region   | Kaldurheim |
| Caeramar   | region   | Caerovar   |
| Murkareth  | region   | Vulkareth  |
| Vaelastris | region   | Velastri   |

### A place of Oros

| Left out            | It was a | The place           |
| ------------------- | -------- | ------------------- |
| Lastlight           | town     | Lastlight           |
| Cinderwell          | town     | Cinderwell          |
| Redbastion          | town     | The Red Bastion     |
| Mothhaven           | town     | Mothhaven           |
| The Verdant Crown   | region   | The Verdant Crown   |
| The Hollow Marches  | region   | Hollow Marches      |
| The Ashen Wastes    | region   | The Ashen Wastes    |
| The Radiant Expanse | region   | The Radiant Expanse |

### Known from elsewhere

| Left out            | It was a | Where from                           |
| ------------------- | -------- | ------------------------------------ |
| Caladriel           | town     | Galadriel, Tolkien                   |
| Ithilwen            | town     | Tolkien’s Elvish                     |
| Lirael              | town     | Garth Nix’s novel                    |
| Barakdur            | town     | Barad-dûr, Tolkien                   |
| Grimforge           | town     | Grymforge, Baldur’s Gate 3           |
| Hammerfall          | town     | Warcraft; a band                     |
| Ironforge           | town     | Warcraft                             |
| Mithrilhold         | town     | mithril is Tolkien’s word            |
| Whiteharbor         | town     | White Harbor, A Song of Ice and Fire |
| Skyreach            | town     | A Song of Ice and Fire; Warcraft     |
| Twinpeaks           | town     | Twin Peaks                           |
| Al'Azhar            | town     | the mosque and university in Cairo   |
| Kharazim            | town     | Diablo                               |
| Winterfell          | town     | A Song of Ice and Fire               |
| Witchlight          | town     | a Dungeons & Dragons adventure       |
| Heaven's Gate       | town     | a cult remembered for its deaths     |
| Solace              | town     | the town in Dragonlance              |
| Arathor             | town     | Warcraft                             |
| Grimgor             | town     | Warhammer                            |
| Netherdeep          | town     | a Dungeons & Dragons adventure       |
| The Crownlands      | region   | A Song of Ice and Fire               |
| Vesperia            | region   | Tales of Vesperia                    |
| The Plaguelands     | region   | Warcraft                             |
| The Shattered Isles | region   | the setting of Dauntless             |
| The Last Threshold  | region   | a Forgotten Realms novel             |
| The Betweenlands    | region   | a Minecraft mod                      |
