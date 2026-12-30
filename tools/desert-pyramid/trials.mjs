import { setTrial, setVault } from "./native.mjs";

const cut = "cut_sandstone";
const seal = "chiseled_sandstone";
const copper = "oxidized_cut_copper";
const dark = "polished_blackstone";

// Only the lead spawner of each room drops keys. Flanking groups give supplies.
function wave(names, ominous, key) {
  const folder = ominous ? "ominous_" : "";
  return {
    mobs: names,
    loot: `loot_tables/spawners/desert_pyramid/${folder}${key ? "key" : "consumables"}.json`,
  };
}

export function addTrials({ world, set, box, floors }) {
  function spawner(x, y, z, mobs, key, ominous) {
    // Inlaid copper corners identify the activation area without adding lights.
    for (const dx of [-1, 1]) {
      for (const dz of [-1, 1]) {
        set(x + dx, y - 1, z + dz, copper);
      }
    }
    set(x, y - 1, z, dark);
    box(x, y, z, 1, 1, 3, seal);
    set(x, y, z, copper);
    setTrial(world, x, y + 1, z, {
      normal: wave(mobs, false, key),
      ominous: ominous ?? wave(mobs, true, key),
    });
  }

  // A broad shelf gives each vault a clear approach from the room.
  function ledge(x, y, z, facing, ominous = false) {
    const step = facing === "south" ? 1 : -1;
    box(x, y, z, 3, 1, 1, dark);
    box(x, y, z + step, 3, 1, 1, cut);
    set(x, y, z + step, ominous ? "blue_terracotta" : copper);
    setVault(world, x, y + 1, z, { facing, ominous });
  }

  const crown = floors[0].y;
  spawner(-8, crown, 4, ["minecraft:spider"], true);
  ledge(-14, crown, -3, "south");

  const offerings = floors[1].y;
  spawner(-12, offerings, -3, ["minere:mummy"], true);
  ledge(-17, offerings, -4, "north");

  // Scorpion Run. The eastern route can be tackled in reverse.
  const run = floors[2].y;
  for (const [x, z] of [
    [5, 23],
    [12, 29],
    [16, 23],
    [24, 29],
  ]) {
    box(x, run, z, 1, 1, 3, cut);
    set(x, run + 1, z, seal);
    set(x, run - 1, z, copper);
  }
  for (const z of [22, 30]) {
    for (const x of [3, 10, 17, 25]) {
      box(x, run, z, 1, 5, 1, cut);
      set(x, run + 2, z, "orange_terracotta");
      set(x, run + 3, z, seal);
    }
  }
  spawner(8, run, 23, ["minere:scorpion", "minecraft:spider"], true);
  spawner(23, run, 26, ["minere:zombie_crocman"], false);

  ledge(14, run, 30, "north");
  spawner(-12, run, 9, ["minecraft:slime"], true);
  ledge(-19, run, 26, "north", true);

  spawner(6, run, -21, ["minere:stomp"], true);
  ledge(6, run, -13, "north");

  // Hall of Echoes. The mummies also summon spirits on death.
  const hall = floors[3].y;
  for (const side of [-1, 1]) {
    const x = 31 + side * 4,
      z = 12 - side * 3;
    box(x, hall, z, 1, 3, 3, cut);
    box(x, hall + 2, z, 1, 1, 3, copper);
    set(x, hall + 1, z, seal);
    for (const dx of [-2, 0, 2]) {
      if (side < 0 && dx === 0) {
        continue;
      }
      box(31 + dx, hall, 12 + side * 5, 1, 3 - Math.abs(dx) / 2, 1, dark);
      set(31 + dx, hall + 3 - Math.abs(dx) / 2, 12 + side * 5, copper);
    }
  }
  spawner(
    31,
    hall,
    15,
    ["minere:mummy"],
    true,
    wave(
      [
        "minere:necromancer",
        "minere:vampire",
        "minere:demon_skull",
        "minere:demon_skull",
      ],
      true,
      true,
    ),
  );

  ledge(31, hall, 7, "south", true);
  spawner(32, hall, 23, ["minere:demon_skull"], true);
  ledge(26, hall, 22, "south");

  spawner(3, hall, -32, ["minere:necromancer", "minere:vampire"], true);
  ledge(-4, hall, -25, "north", true);

  // Last Watch. Leave the entrance at (-27,-23) and the central court open.
  const court = floors[4].y;
  for (const side of [-1, 1]) {
    const x = -33 + side * 8,
      ominous = side > 0;
    for (const z of [-27, -35]) {
      box(x, court, z, 1, 5, 1, cut);
      set(x, court + 1, z, dark);
      set(x, court + 3, z, copper);
    }
    // Stepped platforms on the flanks leave the center open for the stomp.
    const wing = -33 + side * 10;
    box(wing, court, -31, 5, 1, 7, cut);
    box(wing + side, court + 1, -31, 3, 1, 5, dark);
    for (const z of [-33, -29]) {
      set(wing, court + 1, z, copper);
      box(wing + 2 * side, court + 2, z, 1, 2, 1, seal);
    }
    world.setChest(
      wing + 60,
      court + 2,
      29,
      "loot_tables/chests/desert_pyramid/toll_booth.json",
      { "minecraft:cardinal_direction": side > 0 ? "west" : "east" },
    );
    // A shallow alcove with a lintel and a clear approach from the south.
    box(x, court, -38, 5, 4, 1, dark);
    for (const dx of [-2, 2]) {
      box(x + dx, court, -37, 1, 4, 1, cut);
      set(x + dx, court + 2, -37, seal);
    }
    box(x, court + 3, -37, 3, 1, 1, ominous ? "blue_terracotta" : copper);
    set(x, court - 1, -37, dark);
    ledge(x, court, -37, "south", ominous);
  }
  for (const z of [-26, -38]) {
    box(-33, court - 1, z, 11, 1, 1, copper);
  }
  spawner(26, court, 33, ["minere:scorpion"], true);
  ledge(34, court, 42, "north");
  spawner(-33, court, -32, ["minere:stomp"], true);
  spawner(-36, court, -39, ["minere:vampire"], false);
  spawner(-30, court, -39, ["minere:ghost", "minecraft:slime"], false);
}
