// Both stairs rise to the north. The full-width shoulders frame the flight
// without narrowing the three-block aisle between the jigsaw thresholds.
function flight(piece, firstZ, stairs) {
  const [width, height, depth] = piece.size;
  const mid = Math.floor(width / 2);
  const roof = height - 2;
  // A vaulted ice strip keeps the ceiling icicles clear of the upper steps.
  piece.fill(mid - 1, 1, 1, mid + 1, roof - 1, depth - 2, "air");
  piece.fill(mid - 1, roof, 1, mid + 1, roof, depth - 2, "packed_ice");
  piece.fill(mid - 1, 0, 1, mid + 1, 0, depth - 2, "snow_bricks");
  for (let z = 1; z < firstZ; z++) {
    piece.fill(mid - 2, 1, z, mid + 2, 6, z, "snow_bricks");
    piece.set(mid, 6, z, "blue_ice");
  }
  for (let step = 0; step < 6; step++) {
    const z = firstZ + step;
    const y = 6 - step;
    piece.fill(mid - 2, 0, z, mid + 2, y, z, "snow_bricks");
    piece.fill(mid - 1, y, z, mid + 1, y, z, stairs, {
      "minecraft:corner": "none",
      upside_down_bit: false,
      weirdo_direction: 3,
    });
    for (const x of [mid - 2, mid + 2]) {
      piece.set(x, y + 1, z, step % 2 === 0 ? "chiseled_packed_ice" : "blue_ice");
    }
  }
  piece.fill(mid, 0, firstZ + 6, mid, 0, depth - 2, "blue_ice");
}

export function lowerEntry(entry, door) {
  door(entry, "north", 4, "entry", true, 6);
  // Finish at z=6 so the supply barrel on the lower landing remains accessible.
  flight(entry, 1, "snow_brick_stairs");
}

export function buildStairways(room, door) {
  const ascent = room("ascent", 11, 13, 13);
  door(ascent, "south", 5, "ascent", true);
  door(ascent, "north", 5, "arena", false, 6);
  flight(ascent, 3, "packed_ice_brick_stairs");
}
