import { COMMON_LOOT_TABLE } from "./chests.mjs";
const brick = "packed_ice_bricks";

function cryptJunction(room, door, reverse) {
  const crypt = room(reverse ? "crypt_reverse" : "crypt", 15, 11, 15);
  door(crypt, "north", 7, "crypt", true);
  door(crypt, "west", 7, reverse ? "snow_trap" : "outpost");
  door(crypt, "east", 7, reverse ? "outpost" : "snow_trap");

  // Four split sarcophagi leave clear lanes between the three thresholds.
  for (const x of [3, 10]) {
    for (const z of [3, 9]) {
      crypt.fill(x, 1, z, x + 1, 1, z + 2, brick);
      crypt.fill(x, 2, z, x + 1, 2, z, "chiseled_packed_ice");
      crypt.set(x, 1, z + 1, "blue_ice");
    }
  }
  crypt.fill(5, 0, 5, 9, 0, 9, "blue_ice");
  crypt.fill(6, 1, 6, 8, 1, 8, brick);
  // The crypt is a neutral hub; the spawner now rolls in its side wing.
  crypt.set(7, 2, 7, "chiseled_packed_ice");
}

function snowBlind(room, door, encounter) {
  const den = room("snow_trap", 15, 11, 15, "snow_bricks", "snow");
  door(den, "west", 7, "snow_trap", true, 0, "snow");
  for (const z of [2, 10]) {
    den.fill(3, 1, z, 10, 1, z + 2, "snow");
    den.fill(5, 2, z + 1, 9, 2, z + 1, "snow");
    den.fill(6, 3, z + 1, 7, 3, z + 1, "packed_ice");
    // Two hidden flanks activate as the player approaches the supplies.
    encounter(den, "minere:skelemoose", 9.5, z === 2 ? 5.5 : 9.5, 5, true);
  }
  den.fill(5, 0, 6, 7, 0, 8, "powder_snow");
  den.setChest(12, 1, 7, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "west" });
}

function crystalGrotto(room, door, gallery) {
  door(gallery, "east", 5, "grotto", false, 8);
  // Continue the gallery's high landing across the door threshold.
  gallery.fill(17, 8, 4, 19, 8, 6, "packed_ice");
  const grotto = room("grotto", 17, 19, 17, brick, "blue_ice");
  // Enter five blocks above the geode beds, overlooking the lower chamber.
  door(grotto, "west", 8, "grotto", true, 5);
  grotto.fill(1, 5, 6, 2, 5, 10, brick);
  for (let i = 0; i < 5; i++) {
    const y = 5 - i;
    grotto.fill(3 + i, 1, 7, 3 + i, y, 9, brick);
    grotto.fill(3 + i, y, 7, 3 + i, y, 9, "packed_ice_brick_stairs", {
      weirdo_direction: 1,
      upside_down_bit: false,
    });
  }
  for (const [x, z, height] of [
    [4, 4, 5],
    [11, 4, 3],
    [5, 12, 3],
    [12, 11, 6],
    [13, 7, 2],
  ]) {
    grotto.fill(x - 1, 1, z - 1, x + 1, 1, z + 1, "amethyst_block");
    grotto.fill(x, 2, z, x, height, z, "amethyst_block");
    grotto.set(x, height + 1, z, "amethyst_cluster", { "minecraft:block_face": "up" });
    grotto.set(x - 1, 2, z, "large_amethyst_bud", { "minecraft:block_face": "up" });
    grotto.set(x + 1, 2, z, "ice_crystal", { "minecraft:block_face": "up" });
  }
  // A hanging geode mirrors the crystal beds over the central path.
  grotto.fill(6, 17, 6, 10, 17, 10, "amethyst_block");
  for (const [x, z] of [
    [7, 7],
    [8, 9],
    [9, 7],
  ]) {
    grotto.set(x, 16, z, "amethyst_cluster", { "minecraft:block_face": "down" });
  }
  grotto.setChest(14, 1, 9, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "west" });
}

export function buildEncounters(room, door, encounter, gallery) {
  cryptJunction(room, door, false);
  cryptJunction(room, door, true);
  snowBlind(room, door, encounter);
  crystalGrotto(room, door, gallery);
}
