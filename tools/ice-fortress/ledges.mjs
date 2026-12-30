import { COMMON_LOOT_TABLE } from "./chests.mjs";
const brick = "packed_ice_bricks";

function cache(piece, x, y, z, direction) {
  piece.setChest(x, y, z, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": direction });
}

// Keep the approach open below the grand chamber's upper bridges.
function westShelf(piece) {
  piece.fill(1, 1, 6, 3, 4, 8, brick);
  piece.fill(4, 1, 7, 5, 4, 8, brick);
  for (let step = 1; step <= 3; step++) {
    piece.fill(9 - step, 1, 7, 9 - step, step, 8, "packed_ice");
  }
  piece.fill(1, 2, 6, 1, 3, 8, "blue_ice");
  cache(piece, 2, 5, 6, "south");
}

// Use the gaps between the tall columns, preserving the three-wide central aisle.
function balconies(piece) {
  for (const [start, side, z] of [
    [4, -1, 5],
    [8, 1, 12],
  ]) {
    for (let step = 0; step < 3; step++) {
      const x = start + side * step;
      piece.fill(x, 1, z, x, step + 1, z + 1, brick);
    }
    piece.fill(start, 1, z + 2, start + 3 * side, 3, z + 3, brick);
    piece.set(start, 2, z + 2, "chiseled_packed_ice");
  }
}

// Flanking terraces stay outside the boss's central arena and the pillar bases.
function terraces(piece) {
  for (const x of [1, 27]) {
    piece.fill(x, 1, 12, x + 2, 4, 18, brick);
    for (let step = 1; step <= 3; step++) {
      const z = x === 1 ? 8 + step : 22 - step;
      piece.fill(x, 1, z, x + 2, step, z, "packed_ice");
    }
    for (const z of [12, 18]) {
      piece.fill(x, 1, z, x + 2, 3, z, "blue_ice");
    }
  }
}

export function addLedges(name, piece) {
  if (name.startsWith("grand_")) {
    westShelf(piece);
    // The lower roost shares the first stair flight's third step.
    piece.fill(2, 3, 12, 6, 3, 14, brick);
    piece.fill(3, 1, 13, 3, 2, 13, "blue_ice");
    // Keep the pillar variant's shafts intact beside the upper balcony.
    piece.fill(12, 8, 2, 17, 8, 3, brick);
    piece.fill(12, 8, 4, 14, 8, 4, brick);
    piece.fill(17, 8, 4, 18, 8, 8, brick);
    piece.fill(13, 1, 3, 13, 7, 3, brick);
    cache(piece, 13, 9, 2, "east");
  } else if (name === "palace") {
    balconies(piece);
    cache(piece, 2, 4, 7, "east");
  } else if (name === "arena") {
    terraces(piece);
    cache(piece, 28, 5, 16, "west");
  } else if (name === "skull_vault" || name === "skull_hall") {
    // A rear shelf overlooking the room, with steps outside the central aisle.
    piece.fill(12, 1, 2, 15, 4, 4, brick);
    for (let i = 1; i < 4; i++) {
      piece.fill(8 + i, 1, 2, 8 + i, i, 3, brick);
    }
    cache(piece, 14, 5, 3, "south");
  } else if (name === "ascent") {
    piece.fill(1, 1, 5, 2, 4, 8, brick);
    piece.fill(8, 1, 5, 9, 4, 8, brick);
    cache(piece, 2, 5, 6, "east");
  } else if (name === "grotto") {
    piece.fill(7, 1, 13, 11, 3, 15, brick);
    piece.fill(4, 1, 14, 5, 1, 15, "blue_ice");
    piece.fill(6, 1, 14, 6, 2, 15, "packed_ice");
    cache(piece, 10, 4, 14, "north");
  }
}
