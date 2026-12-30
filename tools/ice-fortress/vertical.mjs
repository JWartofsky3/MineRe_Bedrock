const brick = "packed_ice_bricks";
const carved = "chiseled_packed_ice";
const snow = "snow_bricks";

function buildTower(room, door) {
  const tower = room("snow_tower", 29, 36, 29);
  // Preserve the cave beyond the drum. The extra half-block margin keeps the
  // shell sealed along the diagonal runs as well as the cardinal walls.
  for (let x = 0; x <= 28; x++) {
    for (let z = 0; z <= 28; z++) {
      const radius = Math.hypot(x - 14, z - 14);
      if (radius > 14.5) {
        tower.fill(x, 0, z, x, 35, z, "structure_void");
      } else if (radius > 13.25) {
        tower.fill(x, 0, z, x, 35, z, snow);
        for (const y of [0, 9, 19, 27, 34]) {
          tower.set(x, y, z, brick);
        }
      } else {
        tower.fill(x, 1, z, x, 34, z, "air");
        tower.set(x, 35, z, "packed_ice");
        if (radius > 12) {
          tower.set(x, 0, z, brick);
        }
      }
    }
  }

  // Broad landings at the bends also make good staging points for combat.
  // The stair coils past the two exits to a final lookout over the entrance.
  const stair = "snow_brick_stairs";
  const west = { weirdo_direction: 1, upside_down_bit: false };
  const north = { weirdo_direction: 3, upside_down_bit: false };
  const east = { weirdo_direction: 0, upside_down_bit: false };
  const south = { weirdo_direction: 2, upside_down_bit: false };
  for (let i = 0; i < 4; i++) {
    tower.fill(11 - i, 1 + i, 22, 11 - i, 1 + i, 24, stair, west);
    tower.fill(17 + i, 11 + i, 3, 17 + i, 11 + i, 5, stair, east);
    tower.fill(22, 21 + i, 17 + i, 24, 21 + i, 17 + i, stair, south);
    tower.fill(19 - i, 25 + i, 22, 19 - i, 25 + i, 24, stair, west);
  }
  for (let i = 0; i < 6; i++) {
    tower.fill(4, 5 + i, 20 - i, 6, 5 + i, 20 - i, stair, north);
    tower.fill(22, 15 + i, 8 + i, 24, 15 + i, 8 + i, stair, south);
  }

  tower.fill(5, 4, 21, 7, 4, 23, brick);
  tower.fill(4, 4, 21, 4, 4, 22, brick);
  tower.fill(2, 10, 11, 6, 10, 14, brick);
  tower.fill(3, 10, 8, 6, 10, 10, brick);
  tower.fill(5, 10, 5, 8, 10, 8, brick);
  tower.fill(7, 10, 3, 16, 10, 6, brick);
  tower.fill(21, 14, 5, 23, 14, 7, brick);
  tower.fill(21, 14, 4, 22, 14, 4, brick);
  tower.fill(24, 14, 6, 24, 14, 7, brick);
  tower.fill(22, 20, 14, 27, 20, 16, brick);
  tower.fill(20, 24, 21, 23, 24, 23, brick);
  tower.fill(20, 24, 24, 22, 24, 24, brick);
  tower.fill(11, 28, 22, 15, 28, 26, brick);

  // Octagonal central ice pier with collars supporting each crossing.
  tower.fill(12, 1, 13, 16, 34, 15, brick);
  tower.fill(13, 1, 12, 15, 34, 16, brick);
  for (const y of [0, 10, 20, 28]) {
    tower.fill(10, y, 11, 18, y, 17, brick);
    tower.fill(11, y, 10, 17, y, 18, brick);
    for (const x of [12, 16]) {
      for (const z of [12, 16]) {
        tower.set(x, y, z, carved);
      }
    }
  }
  for (const x of [12, 16]) {
    for (const z of [13, 15]) {
      tower.fill(x, 1, z, x, 34, z, "blue_ice");
    }
  }
  tower.fill(5, 10, 12, 10, 10, 14, brick);
  tower.fill(13, 10, 1, 15, 10, 10, brick);
  tower.fill(18, 20, 14, 22, 20, 16, brick);
  tower.fill(13, 28, 18, 15, 28, 22, brick);

  // These empty shelves are level with the adjacent flights and bridges.
  tower.fill(7, 4, 18, 10, 4, 21, snow);
  tower.fill(7, 10, 7, 11, 10, 9, snow);
  tower.fill(18, 14, 6, 21, 14, 9, snow);
  tower.fill(17, 24, 18, 20, 24, 21, snow);
  tower.fill(8, 28, 21, 11, 28, 24, snow);
  for (const [x, y, z] of [
    [8, 4, 20],
    [8, 10, 8],
    [19, 14, 8],
    [18, 24, 20],
    [9, 28, 22],
  ]) {
    tower.fill(x, y - 2, z, x, y - 1, z, "blue_ice");
    tower.set(x, y, z, carved);
  }

  tower.fill(13, 10, 0, 15, 10, 0, brick);
  tower.fill(28, 20, 13, 28, 20, 15, brick);
  door(tower, "south", 14, "snow_tower", true);
  door(tower, "north", 14, "high_den", false, 10, brick);
  door(tower, "east", 14, "landing", false, 20, brick);
}

function buildDen(room, door, encounter) {
  const den = room("high_den", 23, 17, 23, snow, "snow");
  // Snow banks frame the nesting hollows. Keep the stair and both flanks
  // firm so neither the large mobs nor the player sink into powder snow.
  for (const x of [2, 17]) {
    for (const z of [3, 16]) {
      den.fill(x, 1, z, x + 3, 1, z + 3, "snow");
      den.fill(x + 1, 2, z + 1, x + 2, 3, z + 2, "packed_ice");
      den.fill(x + 1, 4, z + 1, x + 2, 4, z + 2, "snow");
      den.fill(x + 2, 5, z + 2, x + 2, 9, z + 2, "blue_ice");
    }
  }

  // Climb to the north shelf, then turn onto the east bridge above the den.
  den.fill(6, 1, 1, 16, 6, 4, brick);
  den.fill(7, 6, 1, 15, 6, 3, "snow");
  for (let i = 0; i < 6; i++) {
    den.fill(9, 1, 5 + i, 13, 6 - i, 5 + i, brick);
    den.fill(10, 6 - i, 5 + i, 12, 6 - i, 5 + i, "snow_brick_stairs", {
      weirdo_direction: 3,
      upside_down_bit: false,
    });
  }
  for (const x of [6, 14]) {
    den.fill(x, 6, 5, x + 2, 6, 8, brick);
    den.fill(x + 1, 1, 7, x + 1, 5, 7, "blue_ice");
    den.set(x + 1, 6, 7, carved);
  }
  den.fill(14, 6, 9, 16, 6, 12, brick);
  den.fill(17, 6, 10, 22, 6, 12, brick);
  door(den, "south", 11, "high_den", true, 0, "snow");
  door(den, "east", 11, "landing", false, 6, brick);

  for (const x of [5.5, 17.5]) {
    den.addEntity("minere:yeti", x, 1, 10.5, { useSpawnDefaults: true });
    encounter(den, "minere:skelemoose", x, 14.5, 7, true);
  }
  for (const [x, z] of [
    [7, 18],
    [8, 17],
    [14, 17],
    [15, 18],
  ]) {
    den.addEntity("minere:penguin", x + 0.5, 1, z + 0.5, { useSpawnDefaults: true });
  }
}

export function buildVertical(room, door, encounter) {
  buildTower(room, door);
  buildDen(room, door, encounter);
}
