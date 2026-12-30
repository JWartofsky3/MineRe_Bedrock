import { Structure } from "./structure.mjs";

const BRICKS = "minecraft:polished_blackstone_bricks";
const TRIM = "minecraft:chiseled_polished_blackstone";
const TREASURE = "loot_tables/chests/wither_pyramid_treasure.json";
const POOL = "secret_room";

// The hatch in the chamber above opens onto the north ladder. Keep its
// three-wide landing clear, including in the flooded variant.
function buildVault(room) {
  room.fill(0, 0, 0, 10, 0, 10, BRICKS);
  room.fill(0, 1, 0, 10, 7, 0, BRICKS);
  room.fill(5, 1, 1, 5, 7, 1, "minecraft:ladder", { facing_direction: 3 });
  for (const x of [0, 10]) {
    for (const z of [1, 10]) {
      room.fill(x, 1, z, x, 7, z, BRICKS);
      for (const y of [1, 4, 7]) {
        room.set(x, y, z, TRIM);
      }
    }
  }
}

function treasureVault(room, trapped) {
  // Opening a trapped chest strongly powers the solid plinth directly below
  // it, igniting the TNT under the plinth without exposed wiring.
  for (const side of [-1, 1]) {
    const x = 5 + side * 4;
    room.fill(x, 1, 2, x, 1, 8, "minecraft:gilded_blackstone");
    for (const z of [2, 4, 6, 8]) {
      room.set(x, 2, z, "minecraft:gold_block");
      room.set(x, 3, z, "minecraft:black_candle", { candles: 2, lit: true });
    }
    room.setChest(x, 2, 5, TREASURE, {
      "minecraft:cardinal_direction": side < 0 ? "east" : "west",
    });
    if (trapped) {
      const chest = room.get(x, 2, 5);
      room.set(x, 2, 5, "minecraft:trapped_chest", chest.states, chest.blockEntity);
      room.set(x, 0, 5, "minecraft:tnt", { explode_bit: false });
    }
    for (const z of [2, 8]) {
      const pillar = 5 + side * 2;
      room.fill(pillar, 1, z, pillar, 7, z, BRICKS);
      room.set(pillar, 3, z, TRIM);
      room.set(pillar, 6, z, "minecraft:gold_block");
    }
  }
  room.fill(4, 1, 9, 6, 2, 9, "minecraft:gilded_blackstone");
  room.set(5, 3, 9, "minecraft:soul_lantern", { hanging: false });
}

function ghostTomb(room) {
  for (const x of [2, 8]) {
    for (const z of [3, 8]) {
      room.fill(x - 1, 1, z - 1, x + 1, 1, z + 1, "minecraft:soul_soil");
      room.fill(x, 2, z - 1, x, 2, z + 1, "minecraft:bone_block", { pillar_axis: "z" });
      room.set(x, 3, z - 1, "minecraft:skeleton_skull", { facing_direction: 1 });
      room.set(x, 3, z + 1, "minecraft:white_candle", { candles: 3, lit: true });
      room.fill(x, 5, z, x, 7, z, "minecraft:iron_chain", { pillar_axis: "y" });
      room.set(x, 4, z, "minecraft:soul_lantern", { hanging: true });
    }
  }
  room.fill(4, 1, 8, 6, 1, 9, TRIM);
  room.setSpawner(5, 2, 8, "minere:ghost");
  room.setChest(5, 2, 9, TREASURE);
}

function floodedVault(room) {
  room.fill(0, 1, 1, 10, 3, 10, "minecraft:lava", { liquid_depth: 0 });
  room.fill(4, 1, 1, 6, 3, 2, BRICKS);
  room.fill(5, 1, 1, 5, 3, 1, "minecraft:ladder", { facing_direction: 3 });
  for (const x of [2, 8]) {
    for (const z of [3, 8]) {
      room.fill(x, 1, z, x, 7, z, "minecraft:basalt", { pillar_axis: "y" });
      room.set(x, 4, z, "minecraft:magma");
    }
  }
}

export function buildSecretVariants() {
  const variants = [
    ["ghost_tomb", ghostTomb],
    ["treasure", (room) => treasureVault(room, false)],
    ["trapped_treasure", (room) => treasureVault(room, true)],
    ["lava", floodedVault],
  ];
  return variants.map(([name, decorate]) => {
    const structure = new Structure(11, 8, 11);
    buildVault(structure);
    decorate(structure);
    structure.setJigsaw(5, 0, 5, {
      facing: "down",
      name: "minere:wither_pyramid_v2/secret_room",
      finalBlock: BRICKS,
    });
    return { id: "room_" + POOL + "_" + name, pool: POOL, weight: 1, structure };
  });
}
