import { COMMON_LOOT_TABLE } from "./chests.mjs";
const brick = "packed_ice_bricks";
const carved = "chiseled_packed_ice";

// West enters at the foot of the tower. The north path leaves below the
// upper gallery; the east and south paths meet twelve blocks higher.
export function buildSpiral(room, door, grotto) {
  door(grotto, "east", 8, "spiral");
  const tower = room("spiral", 19, 26, 19);
  door(tower, "west", 9, "spiral", true);
  door(tower, "north", 9, "landing");
  tower.fill(18, 12, 12, 18, 12, 14, brick);
  tower.fill(8, 12, 18, 10, 12, 18, brick);
  door(tower, "east", 13, "landing", false, 12);
  door(tower, "south", 9, "landing", false, 12);

  tower.fill(7, 1, 7, 11, 24, 11, brick);
  tower.fill(8, 1, 8, 10, 24, 10, "blue_ice");
  for (const y of [1, 6, 12, 18, 23]) {
    tower.fill(7, y, 7, 11, y, 11, carved);
  }
  // Three broad flights wrap clockwise around the square spindle.
  const stairs = "packed_ice_brick_stairs";
  for (let i = 0; i < 4; i++) {
    tower.fill(4, 1 + i, 10 - i, 6, 1 + i, 10 - i, stairs, { weirdo_direction: 3, upside_down_bit: false });
    tower.fill(7 + i, 5 + i, 4, 7 + i, 5 + i, 6, stairs, { weirdo_direction: 0, upside_down_bit: false });
    tower.fill(12, 9 + i, 7 + i, 14, 9 + i, 7 + i, stairs, { weirdo_direction: 2, upside_down_bit: false });
  }
  tower.fill(4, 4, 4, 6, 4, 6, brick);
  tower.fill(11, 8, 4, 14, 8, 6, brick);
  tower.fill(12, 12, 11, 17, 12, 14, brick);
  tower.fill(8, 12, 12, 12, 12, 14, brick);
  tower.fill(8, 12, 15, 10, 12, 17, brick);
  for (const [x, y, z] of [
    [5, 4, 5],
    [13, 8, 5],
    [13, 12, 13],
  ]) {
    tower.fill(x, 1, z, x, y - 1, z, "blue_ice");
  }

  // Dark side shelves with clear standing space and two separate caches.
  tower.fill(1, 4, 3, 3, 4, 7, brick);
  tower.fill(11, 8, 1, 15, 8, 3, brick);
  tower.fill(4, 12, 12, 7, 12, 15, brick);
  tower.setChest(2, 5, 4, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "south" });
  tower.setChest(5, 13, 14, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "east" });
  for (const x of [3, 15]) {
    tower.fill(x, 18, 9, x, 24, 9, "iron_chain", { pillar_axis: "y" });
  }

  for (const name of ["lookout", "ice_cache", "chain_roost", "frostbite_roost"]) {
    const branch = room(name, 13, 10, 13);
    door(branch, "north", 6, "landing", true);
    for (const x of [2, 9]) {
      branch.fill(x, 1, 3, x + 1, 8, 4, brick);
      branch.fill(x, 1, 7, x + 1, 2, 10, "blue_ice");
      branch.fill(x, 3, 7, x + 1, 3, 10, brick);
      for (let i = 1; i <= 2; i++) {
        branch.fill(x, 1, 4 + i, x + 1, i, 4 + i, brick);
      }
    }
    if (name === "ice_cache") {
      branch.setChest(9, 4, 9, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "north" });
      branch.fill(5, 1, 9, 7, 2, 10, "packed_ice");
    } else if (name === "frostbite_roost") {
      branch.fill(4, 1, 8, 8, 1, 10, "snow");
      branch.fill(5, 2, 9, 7, 2, 10, "packed_ice");
      branch.setSpawner(6, 3, 9, "minecraft:frostbite");
    } else if (name === "chain_roost") {
      // Archers overlook the central walkway from the rear balcony.
      branch.fill(3, 3, 9, 9, 3, 10, brick);
      for (const x of [4, 8]) {
        branch.fill(x, 4, 10, x, 8, 10, "iron_chain", { pillar_axis: "y" });
      }
      branch.setSpawner(6, 4, 10, "minecraft:stray");
    } else {
      branch.fill(5, 0, 4, 7, 0, 10, "blue_ice");
      branch.fill(4, 1, 10, 8, 3, 10, "packed_ice");
    }
  }
}
