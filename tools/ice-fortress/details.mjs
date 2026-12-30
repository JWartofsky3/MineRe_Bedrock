// Round the interior while retaining the full rectangular shell against cave terrain.
export function shapeRoom(piece, wall) {
  const [width, height, depth] = piece.size;
  const radius = Math.ceil(Math.min(width, depth) * 0.32);
  for (let x = 1; x < width - 1; x++) {
    for (let z = 1; z < depth - 1; z++) {
      const dx = Math.min(x, width - 1 - x);
      const dz = Math.min(z, depth - 1 - z);
      const curve = Math.hypot(Math.max(0, radius - dx), Math.max(0, radius - dz));
      if (curve > radius - 0.5) {
        piece.fill(x, 1, z, x, height - 2, z, wall);
        continue;
      }
      // Stepped vaults follow the rounded perimeter with uneven snow and ice shelves.
      const edge = Math.min(dx, dz, radius - curve);
      const ripple = Math.sin(x * 0.86 + z * 0.32) + Math.cos(z * 0.73 - x * 0.48);
      const layers = Math.min(Math.floor(height / 4), Math.floor(3.6 - edge + ripple * 0.65));
      if (layers > 0) {
        piece.fill(x, height - 1 - layers, z, x, height - 2, z, wall);
      }
    }
  }
}

function ceiling(piece, x, z) {
  let y = piece.size[1] - 2;
  while (y > 0 && piece.get(x, y, z).name !== "minecraft:air") {
    y--;
  }
  return y;
}

// Keep the upper paths and Glacier's emergence clear.
function clearance(name, x, z, height) {
  if (name.startsWith("grand_") || name === "gallery") {
    return 12;
  }
  if (name === "entry" || name === "ascent") {
    return 11;
  }
  if (name.startsWith("flood")) {
    return height - 4;
  }
  if (name === "arena" && Math.hypot(x - 15, z - 15) < 6) {
    return 13;
  }
  return 5;
}

export function decorate(name, piece) {
  if (name === "tunnels" || name.startsWith("reef_") || name === "spiral") {
    return;
  }
  const [w, h, d] = piece.size;
  // Only the sealed underwater air pockets retain light sources.
  // Repeatable clusters of tapering icicles interspersed with bare ceiling.
  for (let x = 1; x < w - 1; x++) {
    for (let z = 1; z < d - 1; z++) {
      const ridge = Math.sin(x * 1.7 + z * 0.58) + Math.cos(z * 1.23 - x * 0.71);
      if (ridge < 0.72) {
        continue;
      }
      const top = ceiling(piece, x, z);
      if (
        !["minecraft:snow_bricks", "minecraft:packed_ice_bricks"].includes(piece.get(x, top + 1, z).name) ||
        top < h - 5 ||
        top <= clearance(name, x, z, h)
      ) {
        continue;
      }
      const length = Math.min(top - clearance(name, x, z, h) + 1, Math.ceil((ridge * h) / 6));
      const tip = top - length + 1;
      for (let y = tip; y <= top; y++) {
        let thickness = "middle";
        if (y === tip) {
          thickness = "tip";
        } else if (y === tip + 1) {
          thickness = "frustum";
        } else if (y === top) {
          thickness = "base";
        }
        piece.set(x, y, z, "minecraft:icicle", {
          hanging: true,
          attached_bit: false,
          dripstone_thickness: thickness,
        });
      }
    }
  }
}
