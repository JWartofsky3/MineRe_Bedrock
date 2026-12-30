import { placeTreasureChest } from "./chests.mjs";
const bricks = "packed_ice_bricks";
const carved = "chiseled_packed_ice";

function frozenVein(piece, x, z, ore, height) {
  piece.fill(x, 1, z, x, height, z, "packed_ice");
  piece.set(x, height - 1, z, ore);
  piece.set(x, height, z, "blue_ice");
  piece.set(x, 1, z - 1, "snow");
  piece.set(x, 1, z + 1, "packed_ice");
}

export function buildTreasury(room, door) {
  const vault = room("treasury", 17, 12, 17, "snow_bricks", "packed_ice");
  door(vault, "north", 8, "treasury", true);

  // A blue inlay leads from the entrance to a two-step, chamfered plinth.
  vault.fill(7, 0, 1, 9, 0, 6, "blue_ice");
  for (const x of [5, 11]) {
    vault.fill(x, 0, 2, x, 0, 6, bricks);
  }
  vault.fill(5, 1, 8, 11, 1, 12, bricks);
  vault.fill(6, 1, 7, 10, 1, 13, bricks);
  vault.fill(6, 2, 9, 10, 2, 11, "blue_ice");
  vault.fill(7, 2, 8, 9, 2, 12, "blue_ice");
  for (const x of [6, 10]) {
    vault.set(x, 1, 7, carved);
    vault.set(x, 2, 10, "emerald_block");
  }
  vault.set(8, 2, 10, carved);
  placeTreasureChest(vault, 8, 3, 10);

  // Each pair of ribs frames a recessed ore vein along the side wall.
  for (const x of [3, 13]) {
    for (const z of [5, 11]) {
      vault.fill(x, 1, z, x, 10, z, bricks);
      vault.set(x, 2, z, carved);
      vault.set(x, 7, z, carved);
    }
    vault.fill(x, 8, 5, x, 9, 11, bricks);
    vault.set(x, 7, 6, "blue_ice");
    vault.set(x, 7, 10, "blue_ice");
    frozenVein(vault, x, 8, "emerald_ore", 4);
  }
  frozenVein(vault, 5, 14, "redstone_ore", 3);
  frozenVein(vault, 11, 14, "redstone_ore", 4);
  // Keep the rear doorway and its three-wide approach clear.
  frozenVein(vault, 5, 5, "diamond_ore", 5);
}
