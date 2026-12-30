import { COMMON_LOOT_TABLE } from "./chests.mjs";
// The local pattern faces the room centre. Reflect it into the chosen corner,
// leaving the full-width door approaches and the existing pillars intact.
function drift(piece, corner, ore, floor = 0) {
  const [width, , depth] = piece.size;
  const inset = width === 31 ? 1 : 0;
  const heights = [
    [0, 0, 3, 2],
    [0, 3, 3, 2, 1],
    [3, 3, 2, 1],
    [2, 1, 1],
  ];
  for (const [row, heightsAtRow] of heights.entries()) {
    for (const [column, height] of heightsAtRow.entries()) {
      const x = corner.endsWith("E") ? width - 2 - column - inset : column + 1 + inset;
      const z = corner.startsWith("S") ? depth - 2 - row - inset : row + 1 + inset;
      for (let y = 1; y <= height; y++) {
        if (piece.get(x, floor + y, z).name !== "minecraft:air") {
          break;
        }
        // The room-facing ore seam sits below a permanent blue ice cap.
        let material = "snow";
        if (ore && row === 1 && column === 3) {
          material = y === 1 ? ore : "blue_ice";
        } else if (column + row < 4) {
          material = y === height ? "snow" : "packed_ice";
        }
        piece.set(x, floor + y, z, material);
      }
    }
  }
}

function supplyBarrel(piece, x, y, z, facing) {
  // Supply barrels share the common room loot.
  piece.set(
    x,
    y,
    z,
    "barrel",
    { facing_direction: facing, open_bit: false },
    {
      id: "Barrel",
      LootTable: COMMON_LOOT_TABLE,
    },
  );
}

export function addAccents(name, piece) {
  if (name === "entry") {
    supplyBarrel(piece, 2, 1, 7, 5);
    piece.set(2, 2, 7, "blue_ice");
    piece.set(2, 1, 8, "snow");
  } else if (name.startsWith("grand_")) {
    drift(piece, "NE", "lapis_ore");
    drift(piece, "NW");
  } else if (name === "junction_open") {
    drift(piece, "SW");
    drift(piece, "NE");
  } else if (name.startsWith("freeze_")) {
    drift(piece, "SE", "iron_ore");
  } else if (name === "gallery") {
    drift(piece, "NE", undefined, 2);
    supplyBarrel(piece, 15, 3, 3, 3);
  } else if (name === "arena") {
    drift(piece, "NW", "deepslate_gold_ore");
    drift(piece, "SE");
  }
}
