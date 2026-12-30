const brick = "packed_ice_bricks";
const carved = "chiseled_packed_ice";

// Each coffin faces the central aisle. Chains bind its shoulders to the vault.
function iceTomb(piece, x, z, inward) {
  piece.fill(x - 1, 1, z - 2, x + 1, 1, z + 2, brick);
  piece.fill(x, 2, z - 1, x, 2, z + 1, "blue_ice");
  piece.set(x, 2, z - 2 * inward, carved);
  piece.set(x, 2, z + 2 * inward, "minere:ghost_pot", {
    "minecraft:cardinal_direction": inward === 1 ? "south" : "north",
  });
  for (const side of [x - 1, x + 1]) {
    piece.set(side, 2, z - inward, carved);
    piece.fill(side, 3, z - inward, side, 13, z - inward, "iron_chain", { pillar_axis: "y" });
  }
}

export function buildTombs(room, door) {
  // Either guardian fits on either side of the fortress. Keep distinct
  // outgoing rewards so the two wings still lead to different vaults.
  for (const east of [true, false]) {
    const incoming = east ? "east_guard" : "west_guard";
    const exit = east ? "chain_vault" : "treasury";
    const tombs = room(east ? "tombs" : "ghost_hall", 19, 15, 19);
    door(tombs, "west", 9, incoming, true);
    door(tombs, "east", 9, exit);
    tombs.fill(1, 0, 8, 17, 0, 10, brick);
    tombs.fill(1, 0, 9, 17, 0, 9, "blue_ice");
    for (const x of [4, 9, 14]) {
      iceTomb(tombs, x, 4, 1);
      iceTomb(tombs, x, 14, -1);
    }

    // Keep the aisle clear up to the dais and keep the central spawner visible.
    tombs.fill(8, 1, 8, 10, 1, 10, brick);
    tombs.setSpawner(9, 2, 9, "minere:ghost");
    for (const [x, z, length] of [
      [6, 8, 5],
      [7, 10, 3],
      [11, 8, 4],
      [12, 10, 6],
    ]) {
      tombs.fill(x, 14 - length, z, x, 13, z, "iron_chain", { pillar_axis: "y" });
    }

    const vault = room(east ? "skull_hall" : "skull_vault", 19, 15, 19);
    door(vault, "west", 9, incoming, true);
    door(vault, "east", 9, exit);
    // Leave a walkable ring around the three staggered, non-melting ice blocks.
    for (const [x, z, height] of [
      [4, 6, 2],
      [8, 8, 3],
      [12, 10, 2],
    ]) {
      vault.fill(x, 1, z, x + 2, height, z + 2, "packed_ice");
      vault.fill(x, height, z, x + 2, height, z + 2, "blue_ice");
    }
    // Climb from the west aisle over the two ice beds, then turn back
    // toward the spawner. Each jump rises one block across a one-block gap.
    for (const [x, z, height] of [
      [4, 10, 1],
      [12, 7, 4],
      [9, 6, 5],
    ]) {
      vault.fill(x, 1, z, x + 1, height, z + 1, brick);
      vault.fill(x, height, z, x + 1, height, z + 1, "packed_ice");
    }
    vault.set(9, 14, 9, carved);
    vault.fill(9, 7, 9, 9, 13, 9, "iron_chain", { pillar_axis: "y" });
    vault.setSpawner(9, 6, 9, "minere:demon_skull");
  }
}
