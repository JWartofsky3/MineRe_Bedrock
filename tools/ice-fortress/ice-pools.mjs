import { extendHeight } from "./battlements.mjs";
import { UNDERWATER_LOOT_TABLE } from "./chests.mjs";

// Two blocks of water and a solid bed. The reef roofs end just below it.
export const POOL_DEPTH = 3;

function sunkenCache(piece, x, z) {
  piece.setChest(x, 1, z, UNDERWATER_LOOT_TABLE, { "minecraft:cardinal_direction": "south" });
  piece.waterlogged = [piece.index(x, 1, z)];
}

function underFreeze(piece, name) {
  const top = POOL_DEPTH;
  piece.fill(0, 0, 0, 14, top - 1, 14, "packed_ice_bricks");
  piece.fill(2, 0, 2, 12, 0, 12, "dark_prismarine");
  piece.fill(2, 1, 2, 12, top - 1, 12, "water");

  // Protect the dry east-west route, the spawner and any variant-specific
  // pillars. Both sheets open into the same swimmable space below the aisle.
  for (let x = 2; x <= 12; x++) {
    for (const z of [2, 3, 4, 5, 9, 10, 11, 12]) {
      if (piece.get(x, top + 1, z).name !== "minecraft:air") {
        continue;
      }
      if ((x + z) % 3 === 0) {
        piece.set(x, top, z, "ice");
      } else {
        piece.set(x, top, z, "brittle_ice", { age: 0 });
      }
    }
  }

  // Clear windows show ore immediately underfoot. Preserve the columns,
  // spawner platforms and snowbanks even where they cover part of a vein.
  const veins = [
    [6, 2, "iron_ore"],
    [7, 2, "iron_ore"],
    [7, 3, "gold_ore"],
    [8, 3, "gold_ore"],
    [3, 10, "lapis_ore"],
    [4, 10, "lapis_ore"],
    [4, 11, "iron_ore"],
    [5, 11, "iron_ore"],
  ];
  for (const [x, z, ore] of veins) {
    piece.set(x, top - 1, z, ore);
    if (piece.get(x, top + 1, z).name === "minecraft:air") {
      piece.set(x, top, z, "ice");
    }
  }
  // Two open squares beside the permanent rim give a way back onto land.
  piece.fill(11, top, 3, 12, top, 3, "air");
  piece.set(12, 1, 6, "gold_ore");
  piece.set(12, 1, 7, "iron_ore");
  piece.set(10, top, 2, "ice");
  piece.set(10, 0, 2, "prismarine_bricks");
  sunkenCache(piece, 10, 2);
  if (name === "freeze_stairs" || name === "freeze_barrow") {
    piece.set(4, top - 1, 11, "emerald_ore");
  }
}

export function addIcePools(pieces) {
  // All alternatives in a pool must retain the same relative threshold.
  // The dry dens reserve the same volume as structure void, preserving rock.
  for (const [name, piece] of pieces) {
    const freeze = name.startsWith("freeze_");
    if (!freeze && name !== "dire_wolf" && name !== "yeti") {
      continue;
    }
    const raised = extendHeight(piece, POOL_DEPTH, 0);
    if (freeze) {
      underFreeze(raised, name);
    }
    pieces.set(name, raised);
  }

  // The gallery already has a brittle bridge and a recessed catch basin.
  // Put a vein in the bed underneath the fall and a cache against the bank.
  const gallery = pieces.get("gallery");
  gallery.fill(9, 8, 5, 14, 8, 5, "ice");
  gallery.fill(10, 0, 6, 12, 0, 6, "iron_ore");
  gallery.set(12, 0, 7, "gold_ore");
  gallery.set(13, 0, 7, "gold_ore");
  sunkenCache(gallery, 14, 4);
}
