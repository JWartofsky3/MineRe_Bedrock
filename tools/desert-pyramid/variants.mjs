import { placeGhostPot } from "../structure-helpers/ghost-pot.mjs";
import assert from "node:assert/strict";
import { Structure } from "../wither-pyramid/structure.mjs";

const blue = "minere:lapis_bricks",
  red = "cut_red_sandstone",
  stone = "cut_sandstone",
  seal = "chiseled_sandstone";
const black = "polished_blackstone",
  copper = "oxidized_cut_copper",
  wood = "birch_planks",
  bone = "bone_block";
const mummy = "minere:mummy",
  croc = "minere:zombie_crocman";

// Positions inside a room are relative to its floor's northwest corner.
// The first choice in every pool is extracted from the furnished layout.
const designs = [
  [
    1,
    5,
    "archive",
    [
      [
        "papyrus_press",
        ({ line, pillar, chest }) => {
          for (const x of [1, 8]) {
            line(x, 0, 0, 1, 3, 3, "hay_block");
            line(x, 0, 4, 1, 1, 2, wood);
            pillar(x + 1, 5, 3, red);
          }
          line(3, 0, 1, 5, 1, 1, wood);
          line(4, 1, 1, 3, 1, 1, "white_wool");
          line(3, 3, 1, 5, 1, 1, "stripped_birch_log");
          pillar(3, 1, 4, stone);
          pillar(7, 1, 4, stone);
          chest(9, 0, 2, "archive", "south");
        },
      ],
      [
        "star_observatory",
        ({ line, pillar, chest, guard }) => {
          for (const x of [1, 3, 7, 9]) {
            pillar(x, 0, x === 1 || x === 9 ? 3 : 5, blue);
          }
          for (const x of [1, 2, 3, 7, 8, 9]) {
            line(x, 0, 6, 1, 1, 1, x % 2 ? blue : seal);
          }
          line(4, 0, 0, 3, 3, 1, black);
          line(5, 1, 0, 1, 1, 1, "yellow_terracotta");
          line(3, 0, 4, 1, 1, 1, "cartography_table");
          chest(8, 0, 1, "archive", "south");
          guard(2, 3, mummy);
          guard(8, 4, croc, "copper");
        },
      ],
      [
        "royal_looms",
        ({ line, chest, guard }) => {
          // Alternating dyed strips hang from two freestanding looms.
          for (const [x, color] of [
            [1, "cyan_wool"],
            [7, "red_wool"],
          ]) {
            for (const post of [x, x + 2]) {
              line(post, 0, 1, 1, 4, 1, wood);
              line(post, 0, 2, 1, 1, 1, "dark_oak_planks");
            }
            line(x, 4, 1, 3, 1, 1, "dark_oak_planks");
            line(x + 1, 1, 1, 1, 3, 1, color);
            line(x + 1, 2, 1, 1, 1, 1, "yellow_wool");
            line(x + 1, 0, 2, 1, 1, 2, color);
          }
          line(1, 0, 5, 3, 1, 1, "white_wool");
          chest(8, 0, 4, "archive", "west");
          guard(3, 3, mummy);
        },
      ],
      [
        "scarab_nursery",
        ({ line, pillar, guard }) => {
          // Amber clutches behind short walls. The middle lane stays open.
          for (const [x, z] of [
            [1, 1],
            [7, 3],
          ]) {
            line(x, 0, z, 3, 1, 2, black);
            line(x + 1, 1, z, 1, 1, 1, "honeycomb_block");
            line(x, 1, z + 1, 1, 1, 1, copper);
            line(x + 2, 1, z + 1, 1, 1, 1, copper);
            pillar(x + 1, z + 1, 3, blue);
          }
          for (const x of [0, 9]) {
            line(x, 3, 0, 2, 2, 1, "web");
          }
          guard(7, 1, croc, "copper");
        },
      ],
    ],
  ],
  [
    2,
    2,
    "docks",
    [
      [
        "caravan_market",
        ({ line, pillar, chest, guard }) => {
          for (const [x, z, color] of [
            [1, 1, "red_wool"],
            [9, 1, "cyan_wool"],
            [2, 9, "yellow_wool"],
          ]) {
            for (const a of [x, x + 4]) {
              pillar(a, z, 4, wood);
              pillar(a, z + 2, 4, wood);
            }
            for (let j = 0; j < 5; j++) {
              line(x + j, 4, z, 1, 1, 3, j % 2 ? "white_wool" : color);
            }
            line(x + 1, 0, z + 1, 3, 1, 1, wood);
          }
          chest(3, 1, 2, "toll_booth", "south");
          guard(10, 8, croc, "golden");
        },
      ],
      [
        "jackal_court",
        ({ line, pillar, guard }) => {
          for (const x of [3, 11]) {
            for (const z of [2, 10]) {
              pillar(x, z, 4, red);
            }
            line(x - 1, 0, 5, 3, 1, 3, stone);
            line(x - 1, 1, 6, 3, 3, 1, black);
            line(x, 2, 7, 1, 1, 1, black);
            for (const a of [x - 1, x + 1]) {
              line(a, 4, 6, 1, 1, 1, black);
              line(a, 3, 7, 1, 1, 1, "yellow_terracotta");
            }
          }
          guard(6, 2, croc, "golden");
          guard(9, 9, croc, "copper");
          guard(2, 8, mummy);
        },
      ],
      [
        "palm_cistern",
        ({ line, chest, guard }) => {
          // Sealed, glass-covered cistern with a dry crossing down the middle.
          for (const x of [2, 9]) {
            line(x, 0, 4, 4, 1, 5, blue);
            line(x + 1, 0, 5, 2, 1, 3, "tinted_glass");
          }
          for (const [x, z] of [
            [3, 2],
            [10, 10],
          ]) {
            line(x, 0, z, 1, 4, 1, "stripped_jungle_log");
            line(x - 2, 4, z, 5, 1, 1, "green_wool");
            line(x, 4, z - 2, 1, 1, 5, "green_wool");
            line(x - 1, 3, z - 1, 3, 1, 3, "lime_wool");
            line(x, 2, z + 1, 1, 1, 1, "brown_terracotta");
          }
          chest(2, 0, 10, "offering", "east");
          guard(7, 3, croc, "copper");
          guard(12, 9, croc, "golden");
        },
      ],
      [
        "chariot_house",
        ({ line, chest, guard }) => {
          // Striped side panels, black wheels and long paired shafts.
          for (const [x, z, color] of [
            [4, 2, red],
            [9, 7, blue],
          ]) {
            line(x - 1, 1, z, 3, 1, 2, wood);
            line(x - 1, 2, z, 3, 1, 1, color);
            for (const side of [-1, 1]) {
              line(x + 2 * side, 0, z, 1, 2, 2, black);
              line(x + 2 * side, 1, z + 1, 1, 1, 1, copper);
              line(x + side, 1, z + 1, 1, 1, 4, wood);
              line(x + side, 2, z + 1, 1, 1, 1, color);
            }
          }
          chest(4, 2, 3, "toll_booth", "south");
          guard(3, 9, croc, "golden");
          guard(10, 3, mummy);
        },
      ],
      ["golem_workshop", golemWorkshop],
      ["husk_crypt", huskCrypt],
    ],
  ],
  [
    3,
    9,
    "passage",
    [
      [
        "ruined_portal",
        ({ line, chest }) => {
          // A broken lintel and fallen jamb leave the eastern aisle clear.
          line(0, 0, 1, 4, 1, 5, "netherrack");
          line(2, 0, 1, 1, 1, 5, "obsidian");
          line(2, 1, 1, 1, 4, 1, "obsidian");
          line(2, 4, 2, 1, 1, 2, "obsidian");
          line(2, 1, 5, 1, 2, 1, "obsidian");
          line(3, 0, 5, 2, 1, 1, "obsidian");
          line(0, 1, 2, 1, 2, 3, black);
          line(3, 0, 2, 1, 1, 1, "gilded_blackstone");
          chest(3, 1, 2, "offering", "east");
        },
      ],
      [
        "bone_gallery",
        ({ line, pillar, guard }) => {
          for (const z of [0, 2, 4, 6]) {
            pillar(1, z, 3, bone);
            line(2, 2, z, 2, 1, 1, bone);
            line(3, 3, z, 2, 1, 1, bone);
          }
          line(1, 0, 1, 1, 1, 5, black);
          guard(4, 4, mummy);
        },
      ],
      [
        "mirror_vault",
        ({ line, pillar, chest }) => {
          for (const z of [1, 5]) {
            line(0, 0, z, 4, 4, 1, blue);
            line(1, 1, z, 2, 2, 1, "tinted_glass");
          }
          pillar(1, 3, 5, black);
          line(2, 1, 3, 1, 2, 1, copper);
          chest(3, 0, 3, "offering", "east");
        },
      ],
      [
        "crocodile_gate",
        ({ line, guard }) => {
          // Two open jaws frame the north-south passage at X 6.
          for (const x of [3, 8]) {
            line(x, 0, 2, 1, 5, 3, "green_terracotta");
            const jaw = x === 3 ? 4 : 7;
            line(jaw, 4, 1, 1, 1, 5, copper);
            for (const z of [1, 3, 5]) {
              line(jaw, 3, z, 1, 1, 1, bone);
            }
            line(x, 2, 2, 1, 1, 1, "yellow_terracotta");
            line(x, 2, 4, 1, 1, 1, "yellow_terracotta");
          }
          guard(2, 3, croc, "golden");
        },
      ],
      [
        "incense_steps",
        ({ line, chest }) => {
          // A stepped shrine. The central brazier is cold.
          for (let tier = 0; tier < 3; tier++) {
            line(
              0,
              tier,
              1 + tier,
              4 - tier,
              1,
              5 - 2 * tier,
              tier === 1 ? red : stone,
            );
          }
          line(1, 3, 3, 1, 1, 1, "coal_block");
          for (const z of [1, 5]) {
            line(2, 1, z, 1, 1, 1, "orange_terracotta");
          }
          chest(3, 1, 3, "offering", "east");
        },
      ],
    ],
  ],
  [
    4,
    6,
    "maze",
    [
      [
        "burial_fleet",
        ({ line, guard, chest }) => {
          for (const x of [3, 10]) {
            line(x, 0, 3, 1, 1, 11, wood);
            for (const side of [-1, 1]) {
              line(x + side, 0, 4, 1, 2, 9, red);
              line(x, 1, 8 + side * 5, 1, 2, 1, seal);
            }
            line(x, 1, 8, 1, 4, 1, "stripped_birch_log");
            line(x - 1, 3, 8, 3, 1, 1, "white_wool");
          }
          chest(3, 1, 11, "prison", "north");
          guard(6, 5, mummy);
          guard(12, 11, croc, "golden");
        },
      ],
      [
        "shattered_sundial",
        ({ line, pillar, guard }) => {
          for (let a = -5; a <= 5; a++) {
            for (let b = -5; b <= 5; b++) {
              const r = Math.hypot(a, b);
              if (r >= 4.6 && r < 5.5 && a + b !== 0) {
                line(7 + a, 0, 8 + b, 1, 1, 1, a * b === 0 ? blue : red);
              }
            }
          }
          for (let i = 0; i < 4; i++) {
            line(7, 0, 7 + i, 1, 4 - i, 1, stone);
          }
          for (const x of [2, 12]) {
            for (const z of [2, 14]) {
              pillar(x, z, x === 2 ? 2 : 4, copper);
            }
          }
          guard(10, 11, mummy);
        },
      ],
      [
        "hanging_tomb",
        ({ line, pillar, chest, guard }) => {
          // An inverted, stepped tomb hangs over a single raised sarcophagus.
          for (const [h, r, b] of [
            [4, 4, stone],
            [3, 3, red],
            [2, 1, blue],
          ]) {
            line(7 - r, h, 8 - r, 2 * r + 1, 1, 2 * r + 1, b);
          }
          for (const x of [2, 12]) {
            for (const z of [3, 13]) {
              pillar(x, z, 5, black);
            }
          }
          line(6, 0, 6, 3, 1, 5, red);
          line(7, 1, 7, 1, 1, 3, seal);
          chest(7, 1, 10, "prison", "south");
          guard(4, 11, mummy);
          guard(10, 5, mummy);
        },
      ],
      [
        "falcon_procession",
        ({ line, guard }) => {
          // Four gilded falcons face the aisle. Their wings rise in steps.
          for (const side of [-1, 1]) {
            const x = 7 + side * 4;
            for (const z of [4, 11]) {
              line(x - 1, 0, z - 1, 3, 1, 3, stone);
              line(x, 1, z, 1, 3, 1, blue);
              line(x - side, 3, z, 1, 1, 1, "yellow_terracotta");
              for (const wing of [-1, 1]) {
                line(x, 2, z + wing, 1, 2, 1, copper);
                line(x, 3, z + 2 * wing, 1, 2, 1, blue);
                line(x, 4, z + 3 * wing, 1, 1, 1, "yellow_terracotta");
              }
            }
          }
          guard(8, 8, croc, "copper");
        },
      ],
      ["pharaohs_tomb", pharaohsTomb],
      ["creeper_cellar", creeperCellar],
      [
        "sand_stomp_pillar",
        ({ part, line, chest }) => {
          // Four raised sand beds leave room for the stomp's 2.08-wide body.
          for (const x of [2, 9]) {
            for (const z of [3, 10]) {
              line(x, 0, z, 4, 1, 4, "sand");
              line(x, 0, z === 3 ? 2 : 14, 4, 1, 1, red);
            }
          }
          line(6, 0, 7, 3, 1, 3, red);
          line(7, 1, 8, 1, 1, 1, seal);
          part.setSpawner(7, 2, 8, "minere:stomp", {
            RequiredPlayerRange: 7,
            SpawnRange: 5,
            SpawnCount: 1,
            MaxNearbyEntities: 2,
          });
          line(6, 0, 1, 3, 1, 1, blue);
          chest(7, 1, 1, "offering", "south");
        },
      ],
    ],
  ],
  [
    5,
    9,
    "store",
    [
      [
        "smugglers_cache",
        ({ line, chest, guard }) => {
          for (const [x, z, h] of [
            [1, 1, 3],
            [2, 3, 2],
            [1, 7, 2],
            [6, 1, 2],
            [6, 8, 3],
          ]) {
            line(x, 0, z, 2, h, 2, wood);
            line(x, h, z, 2, 1, 1, "dark_oak_planks");
          }
          chest(2, 0, 6, "toll_booth", "east");
          guard(5, 4, croc, "copper");
          guard(3, 8, croc, "golden");
        },
      ],
      [
        "salt_quarry",
        ({ line, pillar }) => {
          for (const [x, z, h] of [
            [1, 2, 3],
            [2, 7, 2],
            [6, 2, 2],
            [7, 8, 3],
          ]) {
            line(x - 1, 0, z - 1, 2, 1, 3, "calcite");
            pillar(x, z, h, "quartz_block");
          }
          line(1, 0, 5, 2, 1, 1, "iron_ore");
        },
      ],
      [
        "embalming_lab",
        ({ line, chest, guard }) => {
          for (const z of [2, 7]) {
            line(1, 0, z, 3, 1, 1, red);
            line(1, 1, z, 1, 1, 1, "white_wool");
            line(2, 1, z, 2, 1, 1, bone);
          }
          line(7, 0, 1, 1, 1, 8, wood);
          for (const z of [1, 4, 7]) {
            line(7, 1, z, 1, 1, 1, "brown_terracotta");
            line(7, 2, z, 1, 1, 1, seal);
          }
          chest(6, 0, 2, "venom", "south");
          guard(2, 5, mummy);
        },
      ],
      [
        "shield_armory",
        ({ line, chest, guard }) => {
          for (const z of [2, 7]) {
            line(1, 0, z - 1, 1, 4, 3, black);
            line(2, 1, z - 1, 1, 2, 3, red);
            line(2, 0, z, 1, 4, 1, copper);
            line(3, 1, z, 1, 1, 1, seal);
          }
          line(7, 0, 6, 1, 1, 4, "dark_oak_planks");
          line(7, 1, 6, 1, 1, 1, "grindstone");
          chest(7, 1, 8, "toll_booth", "west");
          guard(5, 7, croc, "copper");
          guard(6, 2, croc, "golden");
        },
      ],
      ["torture_chamber", tortureChamber],
      ["scorpion_nest", scorpionNest],
    ],
  ],
];

// The detached head must be placed by a player to trigger BuildIndigonGolemEvent.
// Keep the activation radius local so these cages stay quiet on other floors.
function dungeonSpawner(part, x, z, mob) {
  part.setSpawner(x, 1, z, mob, { RequiredPlayerRange: 7, SpawnRange: 3 });
}

function huskCrypt({ part, line, chest }) {
  for (const x of [2, 10]) {
    for (const z of [2, 7]) {
      line(x, 0, z, 2, 1, 4, red);
      line(x, 1, z, 2, 1, 1, seal);
      line(x, 1, z + 1, 1, 1, 2, bone);
    }
  }
  line(6, 0, 5, 2, 1, 3, seal);
  dungeonSpawner(part, 7, 6, "minecraft:husk");
  chest(3, 1, 9, "prison", "east");
}

function creeperCellar({ part, line, chest }) {
  // Broken blast screens leave two zigzag approaches to the cage.
  for (const z of [4, 12]) {
    const x = z === 4 ? 2 : 6;
    line(x, 0, z, 7, 2, 1, black);
    line(x + 1, 2, z, 5, 1, 1, "green_terracotta");
    line(x + 2, 1, z, 3, 1, 1, "iron_bars");
  }
  line(6, 0, 7, 3, 1, 3, "mossy_cobblestone");
  dungeonSpawner(part, 7, 8, "minecraft:creeper");
  chest(3, 0, 5, "offering", "south");
}

function scorpionNest({ part, line, chest }) {
  for (const x of [1, 7]) {
    for (const z of [2, 5, 8]) {
      line(x, 0, z, 1, 3, 1, red);
      line(x === 1 ? 2 : 6, 2, z, 1, 2, 1, bone);
      line(x === 1 ? 3 : 5, 4, z, 1, 1, 1, bone);
    }
  }
  line(3, 0, 4, 3, 1, 3, "red_sandstone");
  dungeonSpawner(part, 4, 5, "minere:scorpion");
  chest(2, 0, 7, "venom", "north");
}

function golemWorkshop({ line, part, guard }) {
  const iron = "minere:indigon_block";
  line(5, 0, 4, 5, 1, 5, black);
  line(6, 0, 5, 3, 1, 3, copper);
  line(7, 1, 6, 1, 1, 1, iron);
  line(6, 2, 6, 3, 1, 1, iron);
  for (const x of [4, 10]) {
    line(x, 0, 6, 1, 5, 1, black);
    line(x, 1, 6, 1, 1, 1, copper);
    line(x, 3, 6, 1, 1, 1, copper);
    part.set(x + (x === 4 ? 1 : -1), 3, 6, "iron_chain", { pillar_axis: "y" });
  }
  line(4, 4, 6, 7, 1, 1, "polished_basalt");
  line(3, 0, 2, 3, 1, 1, wood);
  line(4, 1, 2, 1, 1, 1, seal);
  part.set(4, 2, 2, "carved_pumpkin", {
    "minecraft:cardinal_direction": "south",
  });
  line(9, 0, 10, 4, 1, 1, wood);
  line(9, 0, 10, 1, 1, 1, "crafting_table");
  part.set(11, 1, 10, "anvil", { "minecraft:cardinal_direction": "west" });
  guard(11, 3, croc, "golden");
  guard(3, 9, croc, "copper");
}

// The central coffin has a striped headdress and folded arms. A narrow path
// between the two rows of smaller coffins leads to the royal offering.
function pharaohsTomb({ line, chest, guard, part }) {
  const gold = "yellow_terracotta";
  line(5, 0, 4, 5, 1, 9, red);
  line(6, 1, 5, 3, 1, 7, black);
  line(6, 2, 5, 3, 1, 2, blue);
  line(7, 2, 5, 1, 1, 1, "gold_block");
  line(7, 2, 6, 1, 1, 1, seal);
  for (const z of [7, 8, 9, 10, 11]) {
    line(7, 2, z, 1, 1, 1, z === 8 ? blue : gold);
  }
  for (const x of [6, 8]) {
    line(x, 2, 7, 1, 1, 2, stone);
    line(x, 2, 11, 1, 1, 1, seal);
  }
  for (const x of [2, 12]) {
    for (const z of [3, 8, 13]) {
      line(x, 0, z - 1, 1, 1, 3, black);
      line(x, 1, z - 1, 1, 1, 1, seal);
      line(x, 1, z, 1, 1, 2, stone);
    }
  }
  for (let x = 4; x <= 10; x++) {
    const offset = Math.abs(7 - x);
    line(x, 0, 1, 1, 3, 1, blue);
    line(x, 2, 1, 1, 1, 1, offset === 0 ? gold : offset % 2 ? copper : blue);
    if (offset >= 2) {
      line(x, 3, 1, 1, 1, 1, red);
    }
  }
  for (const x of [2, 12]) {
    placeGhostPot(part, x, 2, 8, x === 2 ? "east" : "west");
  }
  chest(7, 0, 2, "royal", "south");
  guard(4, 6, mummy);
  guard(10, 10, mummy);
}

function tortureChamber({ line, part, chest, guard }) {
  const timber = "dark_oak_planks";
  // A wooden rack, chains and a wall of barred cells flank a clear aisle.
  line(1, 0, 2, 2, 1, 5, timber);
  for (const z of [2, 6]) {
    for (const x of [1, 2]) {
      line(x, 1, z, 1, 1, 1, wood);
      part.set(x, 2, z, "iron_chain", { pillar_axis: "x" });
    }
  }
  for (const z of [3, 5]) {
    line(1, 1, z, 2, 1, 1, black);
  }
  for (const z of [1, 9]) {
    line(5, 0, z, 3, 1, 1, black);
    line(5, 1, z, 3, 3, 1, "iron_bars");
    line(5, 4, z, 3, 1, 1, timber);
    for (const y of [2, 3, 4]) {
      part.set(6, y, z === 1 ? 2 : 8, "iron_chain", { pillar_axis: "y" });
    }
  }
  line(1, 0, 9, 2, 1, 1, red);
  chest(2, 1, 9, "prison", "north");
  guard(5, 6, croc, "copper");
}

function furnish(part, draw) {
  const [w, , d] = part.size;
  const line = (x, y, z, width, h, depth, block) =>
    part.fill(x, y, z, x + width - 1, y + h - 1, z + depth - 1, block);
  function pillar(x, z, h, material) {
    line(x, 0, z, 1, h, 1, material);
    part.set(x, h - 1, z, seal);
  }
  function chest(x, y, z, loot, facing) {
    part.setChest(
      x,
      y,
      z,
      "loot_tables/chests/desert_pyramid/" + loot + ".json",
      { "minecraft:cardinal_direction": facing },
    );
  }
  function guard(x, z, mob, gear) {
    for (let h = 0; h < 3; h++) {
      assert.equal(part.get(x, h, z).name, "minecraft:air");
    }
    part.addEntity(mob, x + 0.5, 0, z + 0.5, {
      gear,
      yaw: z > d / 2 ? 180 : 0,
    });
  }
  draw({ line, pillar, chest, guard, part });
}

// Test all previously open doors against the new room before it enters a pool.
function checkDoors(part, original, exits, name) {
  const [w, , d] = part.size;
  function walkable(p, x, z) {
    return (
      x >= 0 &&
      x < w &&
      z >= 0 &&
      z < d &&
      [0, 1].every((y) => p.get(x, y, z).name === "minecraft:air")
    );
  }
  const starts = exits.filter(([x, z]) => walkable(original, x, z));
  assert(starts.length, name);
  const seen = new Set();
  const q = [starts[0]];
  for (const [x, z] of q) {
    if (!walkable(part, x, z) || seen.has(x * d + z)) {
      continue;
    }
    seen.add(x * d + z);
    q.push([x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]);
  }
  for (const [x, z] of starts) {
    assert(seen.has(x * d + z), name + " blocks doorway " + [x, z]);
  }
}

export function createRoomPools(
  { floors, tile, get, id, connector },
  roomDesigns = designs,
) {
  const pools = [];
  for (const [floor, room, name, alternates] of roomDesigns) {
    const { y, rooms } = floors[floor - 1];
    const [cx, cz, width, d] = rooms[room - 1];
    const ox = cx - (width >> 1),
      oz = cz - (d >> 1);
    const parent = tile(ox, oz);
    // The outer two columns of the docks are a permanent eastern aisle.
    const w = Math.min(width, parent.ox + parent.part.size[0] - ox);
    assert.equal(tile(ox + w - 1, oz + d - 1), parent);
    const original = new Structure(w, 5, d);
    const exits = [];
    for (let x = 0; x < w; x++) {
      for (let z = 0; z < d; z++) {
        for (const [a, b] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          if (x + a >= 0 && x + a < w && z + b >= 0 && z + b < d) {
            continue;
          }
          if (
            [0, 1].every((h) => get(ox + x + a, y + h, oz + z + b) === "air")
          ) {
            exits.push([x, z]);
          }
        }
        for (let h = 0; h < 5; h++) {
          const u = ox + x - parent.ox,
            v = oz + z - parent.oz;
          const block = parent.part.get(u, y + h, v);
          original.set(x, h, z, block.name, block.states, block.blockEntity);
          parent.part.set(u, y + h, v, "air");
        }
      }
    }
    const pieces = [{ name, part: original }];
    for (const [variant, draw] of alternates) {
      const part = new Structure(w, 5, d);
      part.fill(0, 0, 0, w - 1, 4, d - 1, "air");
      furnish(part, draw);
      checkDoors(part, original, exits, variant);
      pieces.push({ name: variant, part });
    }
    const target = id + "/" + name;
    let anchor;
    for (let x = 0; x < w && !anchor; x++) {
      for (let z = 0; z < d; z++) {
        if (
          pieces.every((p) => p.part.get(x, 0, z).name === "minecraft:air") &&
          get(ox + x, y - 1, oz + z) === "sandstone"
        ) {
          anchor = [x, z];
          break;
        }
      }
    }
    assert(anchor, name);
    const [a, b] = anchor;
    connector(ox + a, y - 1, oz + b, {
      facing: "up",
      name: target + "_socket",
      target,
      pool: target,
    });
    for (const { part } of pieces) {
      part.setJigsaw(a, 0, b, { facing: "down", name: target });
    }
    pools.push({ name, pieces, ox, oz, y, w, d, part: original });
  }
  return pools;
}
