import { UNDERWATER_LOOT_TABLE } from "./chests.mjs";
import { POOL_DEPTH } from "./ice-pools.mjs";

const ice = "packed_ice_bricks";
const stone = "prismarine";
const dark = "dark_prismarine";
const brick = "prismarine_bricks";

// Nine-block lanes keep both bends clear of the broken caves and the
// high grotto. Every submerged threshold has matching water on both sides.
function wetDoor(piece, side, pool, door, incoming = false) {
  door(piece, side, 4, pool, incoming, 0, stone);
  const x = side === "west" ? 0 : side === "east" ? piece.size[0] - 1 : 4;
  const z = side === "north" ? 0 : side === "south" ? 8 : 4;
  const dx = Number(x === 4);
  piece.fill(x - dx, 1, z - 1 + dx, x + dx, 4, z + 1 - dx, "water");
}

function buildTunnels(room, door) {
  function shell(name, width = 9) {
    const piece = room(name, width, 9, 9, stone, dark);
    piece.fill(0, 0, 0, width - 1, 8, 8, stone);
    piece.fill(1, 0, 1, width - 2, 6, 7, dark);
    piece.fill(2, 1, 2, width - 3, 5, 6, "water");
    return piece;
  }
  function pocket(piece, x) {
    piece.fill(x - 1, 6, 3, x + 1, 7, 5, "air");
    piece.set(x, 6, 2, "sea_lantern");
  }
  function port(piece, side, pool, incoming = false) {
    const last = piece.size[0] - 1;
    if (side === "west" || side === "east") {
      const x = side === "west" ? 1 : last - 1;
      piece.fill(x, 1, 3, x, 4, 5, "water");
    } else {
      const z = side === "north" ? 1 : 7;
      piece.fill(3, 1, z, 5, 4, z, "water");
    }
    wetDoor(piece, side, pool, door, incoming);
  }
  function cache(piece, x, z) {
    // Solid backing and a waterlogged chest opening into the swimming lane.
    piece.set(x + 1, 1, z, dark);
    piece.setChest(x, 1, z, UNDERWATER_LOOT_TABLE, { "minecraft:cardinal_direction": "west" });
    piece.waterlogged = [piece.index(x, 1, z)];
  }

  // Both outlets use the same hub, rotated around its west socket. Every
  // lane either turns away from the basin or ends in a sealed diving bell.
  const exits = {
    tunnels: ["north", "south"],
    reef_north: ["north", "east"],
    reef_south: ["south", "east"],
    reef_cross: ["north", "south", "east"],
    reef_straight: ["east"],
  };
  const pools = {
    tunnels: Object.keys(exits),
    reef_north: ["reef_north_elbow", "reef_north_bell"],
    reef_south: ["reef_south_elbow", "reef_south_bell"],
    reef_pass: ["reef_ribs", "reef_columns", "reef_icefall", "reef_arcade"],
    reef_end: ["reef_cache", "reef_shrine", "reef_fissure", "reef_cistern"],
  };
  for (const [name, sides] of Object.entries(exits)) {
    const hub = shell(name);
    port(hub, "west", "tunnels", true);
    pocket(hub, 4);
    hub.fill(3, 0, 3, 5, 0, 5, brick);
    for (const side of sides) {
      port(hub, side, side === "east" ? "reef_pass" : "reef_" + side);
    }
  }

  for (const side of ["north", "south"]) {
    const pool = "reef_" + side;
    const incoming = side === "north" ? "south" : "north";
    const bend = shell(pool + "_elbow");
    port(bend, incoming, pool, true);
    port(bend, "east", "reef_pass");
    bend.fill(3, 0, 3, 5, 0, 5, brick);

    const bell = shell(pool + "_bell");
    port(bell, incoming, pool, true);
    pocket(bell, 4);
    for (const z of [2, 6]) {
      bell.fill(2, 1, z, 2, 5, z, brick);
      bell.fill(6, 1, z, 6, 5, z, brick);
    }
    cache(bell, 6, 4);
  }
  for (const name of pools.reef_pass) {
    const hall = shell(name, 13);
    port(hall, "west", "reef_pass", true);
    port(hall, "east", "reef_end");
    if (name === "reef_icefall") {
      // Alternating teeth force a slalom without narrowing the thresholds.
      for (const [x, z] of [[3, 2], [6, 5], [9, 2]]) {
        hall.fill(x, 1, z, x + 1, 5, z + 1, "packed_ice");
        hall.set(x, 3, z === 2 ? 3 : 5, "blue_ice");
      }
    } else if (name === "reef_arcade") {
      // Swim over the first sill, under the low arch, then over the last sill.
      for (const x of [3, 9]) {
        hall.fill(x, 1, 2, x, 2, 6, brick);
      }
      hall.fill(6, 4, 2, 6, 5, 6, dark);
    } else {
      for (const x of [3, 9]) {
        for (const z of [2, 6]) {
          hall.fill(x, 1, z, x, 5, z, brick);
        }
        if (name === "reef_ribs") {
          hall.fill(x, 5, 3, x, 5, 5, stone);
        }
      }
      if (name === "reef_columns") {
        hall.fill(6, 1, 4, 6, 5, 4, dark);
      }
    }
  }
  for (const name of pools.reef_end) {
    const end = shell(name, 13);
    port(end, "west", "reef_end", true);
    pocket(end, 7);
    for (const z of [2, 6]) {
      end.fill(8, 1, z, 8, 5, z, name === "reef_cache" ? stone : brick);
    }
    if (name === "reef_shrine") {
      end.fill(10, 2, 3, 10, 4, 5, "blue_ice");
      end.set(10, 3, 4, "gold_block");
    } else if (name === "reef_fissure") {
      for (const [x, z, height] of [[3, 2, 3], [5, 5, 2], [9, 6, 4]]) {
        end.fill(x, 1, z, x + 1, height, z, "packed_ice");
        end.set(x, height, z, "blue_ice");
      }
    } else if (name === "reef_cistern") {
      end.fill(3, 1, 3, 4, 5, 5, brick);
      end.fill(8, 0, 3, 10, 0, 5, "prismarine");
      end.fill(10, 1, 3, 10, 5, 5, dark);
    }
    cache(end, name === "reef_shrine" || name === "reef_cistern" ? 9 : 10, 4);
  }
  return pools;
}

function basin(room, door, name, offset) {
  // Lower both reef branches together. Their battlements otherwise touch
  // the underside of the Freeze rooms when the junction is mirrored.
  const surface = 12 + POOL_DEPTH;
  const flood = room(name, 25, surface + 9, 25, ice, stone);
  // Keep the dry entry at the junction's elevation and lower the basin floor.
  for (let x = 0; x <= 24; x++) {
    for (let z = 0; z <= 24; z++) {
      const radius = Math.hypot(x - 12, z - 12);
      if (radius > 11.5) {
        flood.fill(x, 0, z, x, surface - 1, z, stone);
        flood.fill(x, surface, z, x, surface + 8, z, ice);
      } else {
        flood.fill(x, 1, z, x, surface, z, "water");
        if (radius <= 2.5 || (radius > 8 && radius < 9)) {
          flood.set(x, 0, z, dark);
        }
      }
    }
  }
  door(flood, "west", offset, name, true, surface, ice);
  flood.fill(1, surface, offset - 2, 5, surface, offset + 2, ice);
  flood.fill(1, surface + 1, offset - 1, 5, surface + 4, offset + 1, "air");
  for (const x of [5, 17]) {
    for (const z of [5, 17]) {
      flood.fill(x, surface, z, x + 2, surface, z + 2, "packed_ice");
      flood.set(x + 1, 0, z + 1, "prismarine_bricks");
    }
  }

  flood.fill(12, 1, 12, 12, 4, 12, "iron_chain", { pillar_axis: "y" });
  flood.setSpawner(12, 5, 12, "minere:biter");
  flood.waterlogged = [1, 2, 3, 4, 5].map((y) => flood.index(12, y, 12));
  door(flood, "east", 12, "tunnels", false, 0, stone);
  flood.fill(24, 1, 11, 24, 4, 13, "water");

  // Keep the second hub toward the grand room under either junction rotation.
  // Offset it by two so the outer bend misses the other network's first corner.
  const mirrored = name === "flood_mirror";
  const x = 10;
  const z = mirrored ? 24 : 0;
  door(flood, mirrored ? "south" : "north", x, "tunnels", false, 0, stone);
  flood.fill(x - 1, 1, z, x + 1, 4, mirrored ? 22 : 2, "water");
}

export function buildFlood(room, door) {
  // A half-turn flips the offset of the west-facing entrance. Mirror the
  // threshold so each basin occupies the same strip south of the grand room.
  basin(room, door, "flood", 6);
  basin(room, door, "flood_mirror", 18);
  return buildTunnels(room, door);
}
