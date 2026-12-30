import { COMMON_LOOT_TABLE, placeTreasureChest } from "./chests.mjs";

const brick = "packed_ice_bricks";
const carved = "chiseled_packed_ice";
const wood = "dark_oak_planks";
const beam = "stripped_dark_oak_log";
const evoker = "minecraft:evocation_illager";

// Ribbed ice vaults and dark timber posts frame a three-wide central aisle.
function vault(piece, x, z, alongX) {
  for (const side of [-1, 1]) {
    const dx = alongX ? side : 0;
    const dz = alongX ? 0 : side;
    piece.fill(x + 4 * dx, 1, z + 4 * dz, x + 4 * dx, 8, z + 4 * dz, beam, { pillar_axis: "y" });
    for (const y of [1, 6]) {
      piece.set(x + 4 * dx, y, z + 4 * dz, carved);
    }
    for (let i = 0; i < 4; i++) {
      const a = x + (4 - i) * dx;
      const b = z + (4 - i) * dz;
      piece.fill(a, 7 + i, b, a, 10, b, i === 2 ? "blue_ice" : brick);
    }
  }
  piece.set(x, 10, z, carved);
}

function runner(piece, x, z, endX, endZ) {
  const dx = Number(x === endX);
  const dz = Number(z === endZ);
  piece.fill(x - dx, 0, z - dz, endX + dx, 0, endZ + dz, "cyan_wool");
  piece.fill(x, 0, z, endX, 0, endZ, "blue_wool");
}

function entrance(room, door, encounter) {
  const hall = room("hideout", 17, 11, 17, brick, wood);
  door(hall, "west", 8, "hideout", true);
  door(hall, "north", 8, "hideout_library");
  door(hall, "south", 8, "hideout_barracks");
  door(hall, "east", 8, "hideout_ritual");
  runner(hall, 8, 1, 8, 15);
  runner(hall, 1, 8, 15, 8);
  // A snowflake inlay marks the meeting of the paths.
  for (const x of [5, 11]) {
    for (const z of [5, 11]) {
      hall.fill(x, 1, z, x, 9, z, brick);
      hall.set(x, 1, z, carved);
      hall.set(x, 5, z, "blue_ice");
      hall.set(x, 7, z, carved);
    }
    hall.fill(x, 8, 5, x, 8, 11, beam, { pillar_axis: "z" });
    hall.fill(5, 8, x, 11, 8, x, beam, { pillar_axis: "x" });
  }
  for (const delta of [-2, -1, 1, 2]) {
    hall.set(8 + delta, 0, 8 + delta, "blue_ice");
    hall.set(8 - delta, 0, 8 + delta, "blue_ice");
  }
  hall.set(8, 0, 8, carved);
  encounter(hall, "minecraft:vindicator", 10.5, 8.5, 9, true);
}

function library(room, door, encounter) {
  const books = room("hideout_library", 15, 12, 15, "snow_bricks", wood);
  door(books, "south", 7, "hideout_library", true);
  runner(books, 7, 4, 7, 13);
  for (const z of [4, 10]) {
    vault(books, 7, z, true);
  }
  // Tall shelves are interrupted by seams of ice reaching down from the vault.
  for (const x of [1, 13]) {
    books.fill(x, 1, 3, x, 6, 11, "bookshelf");
    for (const z of [3, 8, 11]) {
      books.fill(x, 1, z, x, 7, z, "packed_ice");
      books.set(x, 4, z, "blue_ice");
    }
  }
  for (const x of [3, 9]) {
    books.fill(x, 1, 7, x + 2, 3, 7, "bookshelf");
    books.fill(x, 4, 7, x + 2, 4, 7, wood);
  }
  books.fill(4, 1, 1, 10, 5, 1, "bookshelf");
  books.fill(6, 1, 3, 8, 1, 3, "spruce_planks");
  books.set(7, 2, 3, "enchanting_table");
  books.setChest(12, 1, 9, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "west" });
  encounter(books, evoker, 7.5, 5.5, 8, true);
}

function barracks(room, door, encounter) {
  const bunks = room("hideout_barracks", 15, 12, 15, "snow_bricks", wood);
  door(bunks, "north", 7, "hideout_barracks", true);
  runner(bunks, 7, 1, 7, 12);
  for (const z of [3, 11]) {
    vault(bunks, 7, z, true);
  }
  // Blue cots with white pillows share a timber frame under each ice shelf.
  for (const side of [-1, 1]) {
    const head = 7 + side * 5;
    for (const z of [4, 7, 10]) {
      bunks.set(head, 1, z, "white_wool");
      bunks.fill(head - side, 1, z, head - 2 * side, 1, z, "blue_wool");
      bunks.fill(head, 4, z - 1, head - 2 * side, 4, z + 1, brick);
      bunks.set(head, 5, z, "blue_ice");
      bunks.fill(head, 1, z - 1, head, 3, z - 1, beam, { pillar_axis: "y" });
    }
    encounter(bunks, "minecraft:vindicator", 7.5 + side * 1.5, 8.5, 7, true);
  }
  bunks.fill(5, 1, 12, 9, 1, 12, brick);
  bunks.set(5, 2, 12, "smithing_table");
  bunks.set(9, 2, 12, "crafting_table");
  bunks.setChest(7, 2, 12, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "north" });
}

function ritual(room, door, encounter) {
  const circle = room("hideout_ritual", 15, 12, 15, brick, "deepslate_tiles");
  door(circle, "west", 7, "hideout_ritual", true);
  door(circle, "east", 7, "hideout_church");
  // A suspended amethyst focus mirrors the sigil in the dark floor.
  for (let x = 2; x <= 12; x++) {
    for (let z = 2; z <= 12; z++) {
      const radius = Math.abs(x - 7) + Math.abs(z - 7);
      if (radius === 5 || radius === 3) {
        circle.set(x, 0, z, radius === 5 ? "blue_ice" : "amethyst_block");
      }
    }
  }
  circle.fill(6, 0, 6, 8, 0, 8, "obsidian");
  circle.set(7, 0, 7, "amethyst_block");
  circle.fill(7, 7, 7, 7, 10, 7, "iron_chain", { pillar_axis: "y" });
  circle.fill(6, 6, 6, 8, 6, 8, "blue_ice");
  circle.set(7, 5, 7, "amethyst_block");
  circle.set(7, 4, 7, "amethyst_cluster", { "minecraft:block_face": "down" });
  for (const x of [4, 10]) {
    vault(circle, x, 7, false);
    for (const z of [4, 10]) {
      circle.set(x, 1, z, "chiseled_deepslate");
      circle.set(x, 2, z, "purple_candle", { candles: 2, lit: false });
    }
  }
  circle.fill(6, 1, 2, 8, 1, 2, wood);
  circle.set(7, 2, 2, "brewing_stand", {
    brewing_stand_slot_a_bit: false,
    brewing_stand_slot_b_bit: false,
    brewing_stand_slot_c_bit: false,
  });
  circle.set(7, 1, 12, "cauldron", { cauldron_liquid: "water", fill_level: 6 });
  circle.setChest(6, 1, 12, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "north" });
  encounter(circle, "minecraft:witch", 6.5, 5.5, 7, true);
  encounter(circle, "minecraft:witch", 8.5, 9.5, 7, true);
}

function church(room, door, encounter) {
  const nave = room("hideout_church", 15, 12, 15, brick, "spruce_planks");
  door(nave, "west", 7, "hideout_church", true);
  runner(nave, 1, 7, 10, 7);
  for (const x of [3, 7, 11]) {
    vault(nave, x, 7, false);
  }
  // Three lancets in the east wall. Solid ice backs the stained glass.
  for (const z of [5, 7, 9]) {
    const height = z === 7 ? 9 : 7;
    nave.fill(14, 2, z, 14, height, z, "blue_ice");
    nave.fill(13, 2, z, 13, height, z, z === 7 ? "purple_stained_glass" : "light_blue_stained_glass");
    nave.set(13, height + 1, z, carved);
  }
  for (const x of [3, 5, 7]) {
    for (const z of [4, 8]) {
      nave.fill(x, 1, z, x, 1, z + 2, "dark_oak_stairs", { weirdo_direction: 1, upside_down_bit: false });
    }
  }
  nave.fill(10, 1, 4, 12, 1, 10, brick);
  placeTreasureChest(nave, 11, 2, 7, "north");
  encounter(nave, evoker, 9.5, 7.5, 9, true);
  encounter(nave, "minecraft:vindicator", 5.5, 11.5, 7, true);
}

export function buildHideout(room, door, encounter) {
  // Give each room a private socket. The wing has one shared outside entrance.
  entrance(room, door, encounter);
  library(room, door, encounter);
  barracks(room, door, encounter);
  ritual(room, door, encounter);
  church(room, door, encounter);
  return {
    hideout: ["hideout"],
    hideout_library: ["hideout_library"],
    hideout_barracks: ["hideout_barracks"],
    hideout_ritual: ["hideout_ritual"],
    hideout_church: ["hideout_church"],
  };
}
