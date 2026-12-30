# Desert Pyramid room designs

Room numbers follow the order in [layout.json](layout.json), starting at 01 on each floor. Dimensions are interior width × depth in blocks.

## Natural placement

The center of the base is the starting connector. Its offset is the negative of the entrance floor height, currently 37 blocks. The surface heightmap keeps the doorway at water level where a desert meets the sea. Desert starts exclude ocean and river tags. This checks the start biome only. The 121-block footprint can cross a shoreline.

## Randomized rooms

The summit has three equally weighted designs. The five floors below it independently draw from pools of 5, 7, 6, 8 and 7 rooms respectively. These draws give 35,280 room combinations before the four independent altar rolls. The nine main pieces keep the routes, stairs, trap shafts, trials and ritual arena fixed.

| Slot | Original | Alternatives |
| --- | --- | --- |
| Summit | Winged Sun | Moon Dial, King's Balance |
| 01 / 05 | Scribal Archive | Papyrus Press, Star Observatory, Royal Looms, Scarab Nursery |
| 02 / 02 | Dry Docks | Caravan Market, Jackal Court, Palm Cistern, Chariot House, Golem Workshop, Husk Crypt |
| 03 / 09 | Lapis Passage | Bone Gallery, Mirror Vault, Crocodile Gate, Incense Steps, Ruined Portal |
| 04 / 06 | Processional Maze | Burial Fleet, Shattered Sundial, Hanging Tomb, Falcon Procession, Pharaoh�s Tomb, Creeper Cellar, Sand Stomp Pillar |
| 05 / 09 | Cloth Store | Smugglers� Cache, Salt Quarry, Embalming Lab, Shield Armory, Torture Chamber, Scorpion Nest |

The original choices have 24 zombie crocmen and 16 mummies. Four necromancers guard the Venom Treasury, Ossuary, Sunken Gaol and Royal Treasury. The full range is 39–49 guards, excluding trial waves and later summons. Guards assigned to variable rooms travel with the room template. See [variants.mjs](variants.mjs) and [mobs.mjs](mobs.mjs).

- **Golem Workshop** � Two crocmen guard a four-block Indigon frame. Take the carved pumpkin from the workbench and place it on the middle shoulder block to trigger the existing player-built golem event.
- **Pharaoh�s Tomb** � Two mummies guard a royal chest behind a gilded sarcophagus. Six smaller coffins flank the aisle.
- **Torture Chamber** � A copper-equipped crocman guards a rack, chains, barred alcoves and a prison cache.

The Husk Crypt, Creeper Cellar, Scorpion Nest and Sand Stomp Pillar use ordinary monster spawners. Each activates within seven blocks. The Sand Stomp cage stands on a central pillar between four raised sand beds. The Ruined Portal has an incomplete obsidian frame and a cache beside the fallen stone.

From the Dune Gate, turn right and climb the stairs around the inside of the pyramid to reach the 11 x 11 summit chamber. Its floor is ten blocks above the entrance.

## Lower perimeter

Five fixed chambers branch from the bottom floor. The Counterweight Workshop sits north of the tower. The Mason's Yard opens off Pillar Court and the Mosaic Baths open off Lapis Arcade. The prison road leads south to the Rib Vault, while a passage beyond the east reliquary leads to the Eclipse Shrine.

## Furnished wings

| Floor | Rooms | Landmarks |
| --- | --- | --- |
| Crown entrance | 01, 04–05 | Recessed dune gate, lapis shrine and scribal archive |
| Offering halls | 01, 03, 05 | Fractured colonnade, upper well and crucible |
| Twin courts | 02–05, 07, 09 | Ossuary, broken causeway, Hall of Monoliths, toll booth, giant dice and lapis passage |
| High gallery | 01, 03–05, 07, 10 | Sunken gaol, fallen obelisk, foundry, Sun Procession, offering chapel and weighing hall |
| Nine pillars | 04–12 | Colossal Seals, Royal Treasury, arena gate, Pillar Court, Lapis Arcade, cloth store, sentinel and two reliquaries |

The chapel, weighing hall and two reliquaries each roll an equal chance of a stone altar, a copper scarab or a chest on a pedestal. Each fits a 3 × 4 × 3 space. The treasury beyond the arena always has three independent chests. The blue masonry uses `minere:lapis_bricks`.

## Other rooms

| Floor / room | Size | Concept | What the player does |
| --- | --- | --- | --- |
| 01 / 02 | 11 × 13 | Wrapping house | Follow a strip of discarded linen between low workbenches. A mummy waits behind the last bench. |
| 01 / 03 | 17 × 9 | Surveyor’s hall | Read a blue terracotta floor map of the fork below. Two orange tiles hint at the high gallery traps. |
| 02 / 02 | 17 × 13 | Dry docks | Duck between two beached reed boats to break the zombie crocman’s charge. A supply barrel sits in a broken hull. |
| 02 / 04 | 11 × 19 | Venom treasury | Spot the dispenser mouths in the west wall. Open the trapped chest from behind a sandstone screen to avoid a poison volley. |
| 02 / 06 | 9 × 7 | False treasury | Search behind the empty display plinth for a hidden pot. Give it the same orange border as the real treasure rooms. |
| 03 / 01 | 13 × 9 | Sun well | Look up through the open shaft to find the entrance to a narrow ledge. A ladder offers a shortcut back to the offering halls. |
| 03 / 06 | 23 × 23 | Kiln court | Choose between a long covered lane and a short exposed route along the lava. Broken kilns provide cover on the outer route. |
| 04 / 02 and 05 / 02 | 15 × 15 | Counterweight tower | Descend around a suspended stone weight on staggered balconies. The lower landing gives access to the east wing. |
| 04 / 06 | 15 × 17 | Processional maze | Weave through three offset ranks of sarcophagi. Missing lids reveal which corners have an open sightline to the mummy. |
| 05 / 03 | 15 × 15 | Prison of the fallen | Skirt the lava pit. Choose the east escape or search the cells beyond the mummy for a risky cache. |

Ghost pots sit in pairs on the Ossuary plinths, the Sunken Gaol shelves and the side coffins in the randomized Pharaoh's Tomb.

## Current trap routes

The west and east gallery chests occupy 04 / 08 and 04 / 09. Both sit above the lava in 05 / 07 and 05 / 08 respectively. The three open shafts drop into 5 x 5 lava pools with a cut sandstone rim. The first two are raised. The prison pool sits flush with the floor to preserve the passage between the cells.

See [trial rooms](trials.md) for optional encounters and vault rewards.
