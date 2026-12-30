import { Structure } from "../wither-pyramid/structure.mjs";

// NBT and fluid indices use X-major, then Y, then Z order. Keep the same
// horizontal origin when adding a cellar, battlements, or both.
export function extendHeight(piece, below, above) {
  const [w, h, d] = piece.size;
  const result = new Structure(w, h + below + above, d);
  result.palette = piece.palette;
  result.paletteIndices = piece.paletteIndices;
  result.entities = piece.entities;
  if (below) {
    for (const entity of result.entities) {
      entity.Pos.value.values[1] += below;
    }
  }
  function remap(index) {
    return index + (Math.floor(index / (h * d)) * (below + above) + below) * d;
  }
  for (let x = 0; x < w; x++) {
    const start = x * h * d;
    result.blocks.set(piece.blocks.subarray(start, start + h * d), remap(start));
  }
  for (const [index, data] of piece.blockEntities) {
    result.blockEntities.set(remap(index), { ...data, y: data.y + below });
  }
  result.waterlogged = piece.waterlogged?.map(remap);
  return result;
}

const masonry = new Set([
  "minecraft:snow",
  "minecraft:snow_bricks",
  "minecraft:packed_ice",
  "minecraft:packed_ice_bricks",
  "minecraft:chiseled_packed_ice",
  "minecraft:blue_ice",
]);
const floors = new Set([
  ...masonry,
  "minecraft:spruce_planks",
  "minecraft:dark_oak_planks",
  "minecraft:deepslate_tiles",
  "minecraft:blue_wool",
  "minecraft:cyan_wool",
]);

// Only soften the roof itself. Stop at the first obstruction: an existing
// balcony is a good landing, a chain, spawner or brittle bridge is not.
function landing(piece, x, z) {
  const height = piece.size[1];
  let y = height - 1;
  while (y > 0 && masonry.has(piece.get(x, y, z)?.name)) {
    y--;
  }
  const ceiling = y;
  while (y > 0 && piece.get(x, y, z)?.name === "minecraft:air") {
    y--;
  }
  const drop = ceiling - y;
  if (ceiling === height - 1 || ceiling < height - 5 || drop < 3 || drop > 17 || !floors.has(piece.get(x, y, z)?.name)) {
    return undefined;
  }
  return { floor: y, ceiling };
}

function snowDrifts(name, piece, roof) {
  const [w, h, d] = piece.size;
  const landings = new Map();
  const candidates = [];
  // A full 2×2 hole avoids getting caught on a block edge. Prefer upper
  // platforms so players fall onto a shelf rather than down an entire tower.
  for (let x = 2; x < w - 2; x++) {
    for (let z = 2; z < d - 2; z++) {
      const spot = landing(piece, x, z);
      if (!spot) {
        continue;
      }
      const i = x * d + z;
      landings.set(i, spot);
      if ([i - 1, i - d, i - d - 1].every((j) => landings.get(j)?.floor === spot.floor)) {
        candidates.push({ x, z, floor: spot.floor });
      }
    }
  }
  if (!candidates.length) {
    throw new Error("No clear powder snow landing in " + name);
  }
  const limit = Math.ceil((w * d) / 400);
  const chosen = [];
  candidates.sort((a, b) => b.floor - a.floor);
  for (const spot of candidates) {
    const { x, z, floor } = spot;
    if (chosen.some((p) => Math.hypot(x - p.x, z - p.z) < 8)) {
      continue;
    }
    // Feather the two-wide core at the sides when the landing continues.
    for (const [u, v] of [[0, 0], [-1, 0], [0, -1], [-1, -1], [-2, -1], [1, 0]]) {
      const cell = landings.get((x + u) * d + z + v);
      if (cell?.floor === floor) {
        roof.fill(x + u, cell.ceiling + 1, z + v, x + u, h - 1, z + v, "powder_snow");
      }
    }
    chosen.push(spot);
    if (chosen.length === limit) {
      break;
    }
  }
}

export function crown(name, piece) {
  // The basin and its reef networks keep their sealed prismarine caps.
  // Retain the same jigsaw bounds as their dry neighbours without carving air.
  if (name.startsWith("flood") || name === "tunnels" || name.startsWith("reef_")) {
    return extendHeight(piece, 0, 3);
  }
  const [w, h, d] = piece.size;
  const roof = extendHeight(piece, 0, 3);

  // Follow the top of the shell, including the Snow Tower's circular rim and
  // the jagged ends of ruined passages. Preserve terrain outside the parapet.
  function solid(x, z) {
    if (x < 0 || z < 0 || x >= w || z >= d) {
      return false;
    }
    const cap = piece.get(x, h - 1, z);
    return cap && cap.name !== "minecraft:air";
  }
  for (let x = 0; x < w; x++) {
    for (let z = 0; z < d; z++) {
      if (!solid(x, z)) {
        continue;
      }
      const edgeX = !solid(x - 1, z) || !solid(x + 1, z);
      const edgeZ = !solid(x, z - 1) || !solid(x, z + 1);
      // Cut a shallow strip out of the cave for the crenels to remain visible.
      roof.fill(x, h, z, x, h + 2, z, "air");
      if (!edgeX && !edgeZ) {
        continue;
      }
      const corner = (x === 0 || x === w - 1) && (z === 0 || z === d - 1);
      const along = edgeX ? z : x;
      const span = edgeX ? d : w;
      const tooth =
        name === "snow_tower"
          ? Math.cos(16 * Math.atan2(z - 14, x - 14)) > 0
          : Math.min(along, span - 1 - along) % 4 < 2;
      // Carved corner piers and narrow blue bands carry the crenels down
      // the outside walls. Avoid door cutouts and the submerged lining.
      if (corner && !name.startsWith("breach_")) {
        for (let y = 1; y < h - 1; y++) {
          if (roof.get(x, y, z)?.name !== "minecraft:prismarine") {
            roof.set(x, y, z, y % 5 === 0 ? "blue_ice" : "packed_ice_bricks");
          }
        }
      }
      roof.set(x, h - 1, z, "packed_ice_bricks");
      roof.set(x, h, z, corner ? "chiseled_packed_ice" : "packed_ice_bricks");
      if (tooth || corner) {
        roof.set(x, h + 1, z, corner ? "blue_ice" : "snow_bricks");
      }
      if (corner) {
        roof.set(x, h + 2, z, "chiseled_packed_ice");
      }
    }
  }
  if (!name.startsWith("breach_")) {
    snowDrifts(name, piece, roof);
  }
  return roof;
}
