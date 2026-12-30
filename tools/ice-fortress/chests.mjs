export const COMMON_LOOT_TABLE = "loot_tables/chests/ice_fortress_common.json";
export const UNDERWATER_LOOT_TABLE = "loot_tables/chests/ice_fortress_underwater.json";
const TREASURE_LOOT_TABLE = "loot_tables/chests/ice_fortress_treasure.json";

// Frame the prize at its placement site instead of scanning the room's block entities.
export function placeTreasureChest(piece, x, y, z, facing = "south") {
  piece.setChest(x, y, z, TREASURE_LOOT_TABLE, { "minecraft:cardinal_direction": facing });
  piece.set(x, y - 1, z, "chiseled_packed_ice");
  for (const side of [-1, 1]) {
    piece.set(x + side, y - 1, z, "gold_block");
    piece.fill(x + side, y, z - 1, x + side, y + 2, z - 1, "blue_ice");
    piece.set(x + side, y + 3, z - 1, "chiseled_packed_ice");
  }
  piece.fill(x - 1, y + 4, z - 1, x + 1, y + 4, z - 1, "packed_ice_bricks");
  piece.set(x, y + 4, z - 1, "emerald_block");
}
