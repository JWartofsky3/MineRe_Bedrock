// The north and south thresholds are 13 blocks from the Glacier marker.
// Frame the doorway in solid ice so its 3 x 4 opening is the only path through.
export function buildGate(arena) {
  const bricks = "packed_ice_bricks";
  const carved = "chiseled_packed_ice";
  for (const plane of [2, 28]) {
    arena.fill(11, 1, plane, 19, 6, plane, bricks);
    arena.fill(14, 1, plane, 16, 4, plane, "air");
    for (const x of [13, 17]) {
      const outside = x < 15 ? x - 2 : x + 2;
      arena.fill(x, 1, plane, x, 4, plane, carved);
      for (const z of [plane - 1, plane + 1]) {
        arena.fill(Math.min(x, outside), 1, z, Math.max(x, outside), 4, z, bricks);
        arena.set(x, 3, z, carved);
      }
    }
    for (const z of [plane - 1, plane + 1]) {
      arena.fill(14, 5, z, 16, 5, z, bricks);
      arena.set(15, 5, z, carved);
    }
  }
}
