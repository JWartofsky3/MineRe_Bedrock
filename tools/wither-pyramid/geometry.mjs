import { Structure, nbt } from './structure.mjs';

const TILE_WIDTH = 37;
const HEIGHT = 56;
const HALF_WIDTH = Math.floor(TILE_WIDTH * 3 / 2);

const BLACKSTONE = 'minecraft:blackstone';
const POLISHED_BLACKSTONE = 'minecraft:polished_blackstone';
const BLACKSTONE_BRICKS = 'minecraft:polished_blackstone_bricks';
const CHISELED_BLACKSTONE = 'minecraft:chiseled_polished_blackstone';
const NETHER_BRICK = 'minecraft:nether_brick';
const CHISELED_BRICKS = 'minecraft:chiseled_nether_bricks';
const SOUL_SAND = 'minecraft:soul_sand';
const BASALT = 'minecraft:basalt';
const AIR = 'minecraft:air';
const OBSIDIAN = 'minecraft:obsidian';

export function radiusAt(y) {
  // Continue the one-block slope all the way to the widest course at the roof.
  return Math.min(y, HALF_WIDTH);
}

function createPieces() {
  const pieces = [];
  for (let tileZ = -1; tileZ <= 1; tileZ++) {
    for (let tileX = -1; tileX <= 1; tileX++) {
      pieces.push({
        id: `main_${tileX + 1}_${tileZ + 1}`,
        tileX,
        tileZ,
        structure: new Structure(TILE_WIDTH, HEIGHT, TILE_WIDTH),
      });
    }
  }
  return pieces;
}

// The geometry is drawn in one shared coordinate system before being split
// into the nine templates. This keeps stair shafts and hallways continuous
// across tile boundaries.
class Pyramid {
  constructor() {
    this.pieces = createPieces();
  }

  set(x, y, z, name, states = {}, blockEntity = undefined) {
    if (y < 0 || y >= HEIGHT || Math.max(Math.abs(x), Math.abs(z)) > radiusAt(y)) {
      return;
    }

    this.setInTile(x, y, z, name, states, blockEntity);
  }

  // Entry platforms project outside the regular slope, within the tile bounds.
  setInTile(x, y, z, name, states = {}, blockEntity = undefined) {
    const pieceX = Math.floor((x + HALF_WIDTH) / TILE_WIDTH);
    const pieceZ = Math.floor((z + HALF_WIDTH) / TILE_WIDTH);
    const piece = this.pieces[pieceZ * 3 + pieceX];
    piece.structure.set(
      x + HALF_WIDTH - pieceX * TILE_WIDTH,
      y,
      z + HALF_WIDTH - pieceZ * TILE_WIDTH,
      name,
      states,
      blockEntity,
    );
  }

  fill(x1, y1, z1, x2, y2, z2, name, states = {}) {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        for (let z = z1; z <= z2; z++) {
          this.set(x, y, z, name, states);
        }
      }
    }
  }

  carve(x1, y1, z1, x2, y2, z2) {
    this.fill(x1, y1, z1, x2, y2, z2, AIR);
  }

  buildShell() {
    for (let y = 0; y < HEIGHT; y++) {
      const radius = radiusAt(y);
      for (let x = -radius; x <= radius; x++) {
        for (let z = -radius; z <= radius; z++) {
          const distance = Math.max(Math.abs(x), Math.abs(z));
          const isOuterWall = radius - distance < 3;
          let material;
          if (isOuterWall || y >= 43) {
            material = NETHER_BRICK;
          } else {
            material = y % 5 === 0 ? BLACKSTONE : BLACKSTONE_BRICKS;
          }
          this.set(x, y, z, material);
        }
      }
    }
  }

  // The chamfered 4×4 footprint and grid of pillars come from the original
  // pyramid's boss chamber, scaled to the new chamber boundaries.
  bossPillar(x, z) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let y = 44; y <= 52; y++) {
          this.set(x + dx, y, z + dz, (y - 44) % 3 === 0 ? CHISELED_BRICKS : NETHER_BRICK);
        }
      }
    }
  }

  pillar(x1, floorY, ceilingY, z1, x2 = x1, z2 = z1) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minZ = Math.min(z1, z2);
    const maxZ = Math.max(z1, z2);
    const upper = floorY >= 43;
    const trim = upper ? CHISELED_BRICKS : CHISELED_BLACKSTONE;
    const shaft = upper ? NETHER_BRICK : BLACKSTONE_BRICKS;
    for (let y = floorY + 1; y <= ceilingY; y++) {
      const material = (y - floorY - 1) % 3 === 0 ? trim : shaft;
      this.fill(minX, y, minZ, maxX, y, maxZ, material);
    }
  }

  // Doorways cross the z axis; place trim along their masonry jambs and
  // above the opening, without narrowing the five-block-wide passage.
  frameDoor(x, floorY, z, clearHeight) {
    for (const side of [-1, 1]) {
      this.pillar(x + side * 3, floorY, floorY + clearHeight, z);
    }
    const trim = floorY >= 43 ? CHISELED_BRICKS : CHISELED_BLACKSTONE;
    this.fill(x - 4, floorY + clearHeight + 1, z, x + 4, floorY + clearHeight + 1, z, trim);
  }

  bossRitual() {
    // A chamfered dais is centered above the pyramid's start jigsaw, which
    // remains in the obsidian floor at (0, 43, 0).
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        const distance = Math.abs(x) + Math.abs(z);
        if (distance > 5) {
          continue;
        }
        const edge = Math.max(Math.abs(x), Math.abs(z)) === 3;
        this.set(x, 44, z, distance <= 2 ? SOUL_SAND : edge ? CHISELED_BLACKSTONE : POLISHED_BLACKSTONE);
      }
    }
    this.set(0, 45, 0, SOUL_SAND);

    // summonWither.ts requires all three wither skulls to stand on soul sand
    // and their centroid to be the raised soul sand at the exact center.
    const skulls = [
      { x: -2, y: 45, z: -1, rotation: -67.5 },
      { x: 2, y: 45, z: -1, rotation: 67.5 },
      { x: 0, y: 45, z: 2, rotation: 180 },
    ];
    for (const { x, y, z, rotation } of skulls) {
      this.set(x, y - 1, z, SOUL_SAND);
      this.set(x, y, z, 'minecraft:wither_skeleton_skull', { facing_direction: 1 }, {
        id: 'Skull',
        SkullType: nbt.byte(1),
        DoingAnimation: nbt.byte(0),
        MouthTickCount: 0,
        Rotation: nbt.float(rotation),
      });
    }
    for (const x of [-2, 2]) {
      for (const z of [-2, 2]) {
        this.set(x, 45, z, 'minecraft:black_candle', { candles: 2, lit: true });
      }
    }
    for (const [x, z] of [[0, -3], [-3, 0], [3, 0], [0, 3]]) {
      this.set(x, 45, z, 'minecraft:purple_candle', { candles: 1, lit: true });
    }
  }

  exteriorDoor(axis, side, center, floor, halfWidth, height, innerDepth) {
    const upper = floor === 43;
    const stone = upper ? NETHER_BRICK : BLACKSTONE_BRICKS;
    const trim = upper ? CHISELED_BRICKS : CHISELED_BLACKSTONE;
    const put = (offset, y, depth, name) => {
      const along = side * depth;
      const across = center + offset;
      this.setInTile(axis === 'x' ? along : across, y, axis === 'x' ? across : along, name);
    };

    // Project three blocks beyond the threshold with a contrasting edge.
    for (let depth = floor; depth <= floor + 3; depth++) {
      for (let offset = -halfWidth - 1; offset <= halfWidth + 1; offset++) {
        const border = depth === floor + 3 || Math.abs(offset) === halfWidth + 1;
        put(offset, floor, depth, border ? trim : stone);
      }
    }
    // Cut through the full overhang; frame the mouth along the slope.
    for (let y = floor + 1; y <= floor + height; y++) {
      for (let offset = -halfWidth; offset <= halfWidth; offset++) {
        for (let depth = innerDepth; depth <= Math.max(y, floor + 3); depth++) {
          put(offset, y, depth, AIR);
        }
      }
      for (const edge of [-halfWidth - 1, halfWidth + 1]) {
        put(edge, y, y, trim);
      }
    }
    for (let offset = -halfWidth - 1; offset <= halfWidth + 1; offset++) {
      put(offset, floor + height + 1, floor + height + 1, trim);
    }
  }

  ritualMonument(side) {
    // Keep the lava core behind the carved skull positions sealed.
    const wall = side * 17;
    const face = side * 18;
    this.fill(-1, 46, wall, 1, 46, wall, CHISELED_BRICKS);
    this.fill(-1, 45, face, 1, 45, face, SOUL_SAND);
    this.set(0, 44, face, SOUL_SAND);

    const stair = (x, y, z, direction, inverted = true) => {
      this.set(x, y, z, 'minecraft:nether_brick_stairs', {
        'minecraft:corner': 'none',
        upside_down_bit: inverted,
        weirdo_direction: direction,
      });
    };
    const towardWall = side > 0 ? 3 : 2;
    for (const x of [-4, 4]) {
      stair(x, 44, face, towardWall, false);
      stair(x, 45, face, towardWall);
      this.set(x, 46, face, 'minecraft:netherrack');
      stair(x - 1, 46, face, 0);
      stair(x + 1, 46, face, 1);
      stair(x, 46, face + side, towardWall);
      this.set(x, 47, face, 'minecraft:fire', { age: 0 });
    }
  }

  landingWall(side) {
    // Build after the passage cuts so the fluted piers project past the wall.
    const wall = side * 37;
    const face = side * 36;
    const back = side * 39;
    this.carve(Math.min(wall, back), 44, -2, Math.max(wall, back), 49, 2);
    this.fill(back, 44, -2, back, 49, 2, BLACKSTONE_BRICKS);
    for (const sign of [-1, 1]) {
      const z = sign * 4;
      this.pillar(face, 43, 50, z - 1, wall, z + 1);
      this.pillar(side * 35, 43, 50, z);
      for (const y of [44, 49]) {
        this.fill(side * 35, y, z - 1, side * 35, y, z + 1, CHISELED_BRICKS);
      }
      // The lava sits behind a grille and drains onto a solid sill.
      this.fill(back, 45, sign * 2, back, 48, sign * 2, 'minecraft:lava', { liquid_depth: 0 });
      this.fill(side * 38, 44, sign * 2, side * 38, 49, sign * 2, CHISELED_BRICKS);
      this.fill(side * 38, 45, sign * 2, side * 38, 48, sign * 2, 'minecraft:nether_brick_fence', {
        'minecraft:connection_north': true,
        'minecraft:connection_south': true,
        'minecraft:connection_east': false,
        'minecraft:connection_west': false,
      });
      this.fill(back, 44, sign, back, 49, sign, CHISELED_BLACKSTONE);
      for (const depth of [36, 37]) {
        this.set(side * depth, 49, sign * 2, 'minecraft:nether_brick_stairs', {
          'minecraft:corner': 'none',
          upside_down_bit: true,
          weirdo_direction: side > 0 ? 3 : 2,
        });
      }
    }
    this.fill(face, 50, -3, wall, 50, 3, CHISELED_BRICKS);
    this.fill(back, 45, 0, back, 48, 0, 'minecraft:gilded_blackstone');
    this.set(wall, 49, 0, 'minecraft:soul_lantern', { hanging: true });
  }

  upperFloor() {
    // Three courses across: inner masonry, lava, outer masonry.
    this.carve(-14, 44, -14, 14, 52, 14);
    this.fill(-17, 43, -17, 17, 43, 17, OBSIDIAN);
    // A complete lava reservoir beneath the boss floor remains contained by
    // a blackstone perimeter and the solid middle-floor ceiling below it.
    this.fill(-16, 41, -16, 16, 42, 16, BLACKSTONE);
    this.fill(-15, 42, -15, 15, 42, 15, 'minecraft:lava', { liquid_depth: 0 });
    for (const side of [-1, 1]) {
      this.carve(Math.min(side * 15, side * 17), 44, -2, Math.max(side * 15, side * 17), 48, 2);
    }
    for (const x of [-11, 0, 11]) {
      for (const z of [-11, 0, 11]) {
        if (x !== 0 || z !== 0) {
          this.bossPillar(x, z);
        }
      }
    }
    this.bossRitual();

    // Stone marks exposed floor cells for the placement processor. Keep the
    // ritual base, pillar footings and both entrance approaches solid.
    for (let x = -14; x <= 14; x++) {
      for (let z = -14; z <= 14; z++) {
        const ritual = Math.abs(x) <= 3 && Math.abs(z) <= 3;
        const pillar = Math.abs(x - Math.round(x / 11) * 11) <= 1 &&
          Math.abs(z - Math.round(z / 11) * 11) <= 1;
        if (!ritual && !pillar && Math.abs(z) > 2) {
          this.set(x, 43, z, 'minecraft:stone');
        }
      }
    }

    // A continuous ring wraps the boss chamber. The north and south arms
    // extend to the outer pair of rooms on each side.
    this.carve(-33, 44, -23, 33, 50, -17);
    this.carve(-33, 44, 17, 33, 50, 23);
    this.carve(-23, 44, -16, -17, 50, 16);
    this.carve(17, 44, -16, 23, 50, 16);

    for (const side of [-1, 1]) {
      const z = side * 31;
      // Outer room walls remain solid except for the two exterior entrances.
      for (const x of [-31, 0, 31]) {
        this.carve(x - 6, 44, z - 6, x + 6, 50, z + 6);
        const doorMinZ = z < 0 ? -25 : 23;
        const doorMaxZ = z < 0 ? -23 : 25;
        this.carve(x - 2, 44, doorMinZ, x + 2, 48, doorMaxZ);
        this.frameDoor(x, 43, z < 0 ? -24 : 24, 5);
      }
    }

    for (const side of [-1, 1]) {
      this.exteriorDoor('z', side, 0, 43, 2, 6, 38);
      this.frameDoor(0, 43, side * 38, 6);
      // The smaller rooms fit between the entry and the corner vaults.
      for (const x of [-13, 13]) {
        const z = side * 31;
        this.carve(x - 4, 44, z - 4, x + 4, 50, z + 4);
        this.carve(x - 2, 44, Math.min(side * 23, side * 26), x + 2, 48, Math.max(side * 23, side * 26));
        this.frameDoor(x, 43, side * 24, 5);
      }
    }

    // The side rooms connect the main ring with the staircase landings.
    // Cross passages also link the side rooms to the corner vaults.
    for (const side of [-1, 1]) {
      const x = side * 31;
      this.carve(Math.min(side * 34, side * 36), 44, -2, Math.max(side * 34, side * 36), 50, 2);

      for (const zSide of [-1, 1]) {
        const z = zSide * 11;
        this.carve(x - 4, 44, z - 4, x + 4, 50, z + 4);
        this.carve(x - 2, 44, zSide * 16, x + 2, 48, zSide * 16);
        // Keep the link inside the clear center lane of both template pools.
        this.carve(x - 1, 44, Math.min(zSide * 16, zSide * 24),
          x + 1, 47, Math.max(zSide * 16, zSide * 24));
        this.frameDoor(x, 43, zSide * 24, 5);
        this.fill(x, 48, zSide * 20, x, 50, zSide * 20, 'minecraft:iron_chain', { pillar_axis: 'y' });
        this.set(x, 47, zSide * 20, 'minecraft:soul_lantern', { hanging: true });

        this.frameDoor(x, 43, zSide * 16, 5);
        this.carve(Math.min(side * 29, side * 36), 44, Math.min(zSide * 3, zSide * 5),
          Math.max(side * 29, side * 36), 50, Math.max(zSide * 3, zSide * 5));
        this.carve(x - 2, 44, zSide * 6, x + 2, 48, zSide * 6);
        this.frameDoor(x, 43, zSide * 6, 5);
      }
    }

    for (const side of [-1, 1]) {
      for (const x of [-28, -17, -8, 8, 17, 28]) {
        this.pillar(x - 1, 43, 50, side * 17, x + 1, side * 19);
      }
      for (const z of [-12, -5, 5, 12]) {
        this.pillar(side * 17, 43, 50, z - 1, side * 19, z + 1);
      }
    }

    // Restore the outer skin after carving the ring. Stop the lava at
    // the solid jambs and resume above the lintels on the stairway sides.
    for (const side of [-1, 1]) {
      for (const depth of [15, 16, 17]) {
        const x = side * depth;
        for (const z of [-3, 3]) {
          this.pillar(x, 43, 48, z);
        }
        this.fill(x, 49, -3, x, 49, 3, CHISELED_BRICKS);
      }
      const outer = side * 17;
      const core = side * 16;
      this.fill(-17, 44, outer, 17, 52, outer, NETHER_BRICK);
      this.fill(-16, 44, core, 16, 52, core, 'minecraft:lava', { liquid_depth: 0 });
      for (const [start, end] of [[-16, -4], [4, 16]]) {
        this.fill(outer, 44, start, outer, 52, end, NETHER_BRICK);
        this.fill(core, 44, start, core, 52, end, 'minecraft:lava', { liquid_depth: 0 });
      }
      this.fill(outer, 50, -3, outer, 52, 3, NETHER_BRICK);
      this.fill(core, 50, -3, core, 52, 3, 'minecraft:lava', { liquid_depth: 0 });
    }

    for (const side of [-1, 1]) {
      this.ritualMonument(side);
    }

    for (const side of [-1, 1]) {
      this.landingWall(side);
    }

    for (const x of [-26, 26]) {
      this.set(x, 50, Math.sign(x) * 20, 'minecraft:soul_lantern', { hanging: true });
    }
  }

  middleFloor() {
    // Polished blackstone corridors and brick inlays repeat throughout the middle
    // level. Keep the shell three solid blocks thick on the floor perimeter.
    for (let x = -28; x <= 28; x++) {
      for (let z = -28; z <= 28; z++) {
        const material = (Math.floor(x / 3) + Math.floor(z / 3)) % 2 === 0
          ? BLACKSTONE_BRICKS
          : POLISHED_BLACKSTONE;
        this.set(x, 31, z, material);
      }
    }

    // Stop at the outer room door edges and the stair landings. This keeps
    // the perimeter solid behind each room and off the ends of the stairs.
    this.carve(-26, 32, -6, 26, 40, 6);
    this.carve(-7, 32, -19, 7, 40, 19);
    this.carve(-6, 32, -26, 6, 40, -20);
    this.carve(-6, 32, 20, 6, 40, 26);
    this.carve(-10, 32, -10, 10, 40, 10);

    for (const zSide of [-1, 1]) {
      const z = zSide * 24;
      for (const xSide of [-1, 1]) {
        // Connect both rooms in each row to a shared lateral passage, keep
        // it on its own side of the north/south descending staircase, and
        // tie it into the main east/west corridor.
        this.carve(Math.min(xSide * 4, xSide * 28), 32, Math.min(zSide * 15, zSide * 19),
          Math.max(xSide * 4, xSide * 28), 39, Math.max(zSide * 15, zSide * 19));

        for (const x of [xSide * 12, xSide * 24]) {
          this.carve(x - 4, 32, z - 4, x + 4, 39, z + 4);
          this.frameDoor(x, 31, zSide * 19, 6);
        }

        const outerX = xSide * 24;
        const doorMinZ = z < 0 ? -15 : 6;
        const doorMaxZ = z < 0 ? -6 : 15;
        this.carve(outerX - 2, 32, doorMinZ, outerX + 2, 37, doorMaxZ);
      }
    }

    for (const side of [-1, 1]) {
      for (const x of [-18, -13, 13, 18]) {
        this.pillar(x, 31, 40, side * 6, x + 2, side * 4);
      }
      for (const z of [-12, 11]) {
        this.pillar(side * 7, 31, 40, z, side * 5, z + 2);
      }
      for (const xSide of [-1, 1]) {
        this.pillar(xSide * 7, 31, 40, side * 7, xSide * 5, side * 5);
      }
    }

    // The north and south faces already have Nether brick entrances above.
    // Join the east/west exits directly to the outer room approach corridors.
    for (const side of [-1, 1]) {
      for (const offset of [-11, 11]) {
        this.exteriorDoor('x', side, offset, 31, 1, 5, 26);
      }
    }

    for (const x of [-13, 13]) {
      this.set(x, 40, Math.sign(x) * 3, 'minecraft:soul_lantern', { hanging: true });
    }
  }

  lowestFloor() {
    this.fill(-16, 19, -16, 16, 19, 16, BASALT, { pillar_axis: 'y' });
    this.carve(-8, 20, -8, 8, 29, 8);
    this.carve(-2, 20, -15, 2, 25, -8);
    this.carve(-2, 20, 8, 2, 25, 15);
    for (const side of [-1, 1]) {
      // Leave the entire reserved room volume clear for random templates
      // and frame the two approaches into the chamber.
      this.frameDoor(0, 19, side * 9, 6);
      this.frameDoor(0, 19, side * 11, 6);
    }
    // Leave the random room's full volume free, then connect its ladder
    // through the basalt floor away from both center jigsaw sockets.
    this.carve(-5, 9, -5, 5, 16, 5);
    this.fill(0, 17, -4, 0, 18, -4, 'minecraft:ladder', { facing_direction: 3 });
    this.set(0, 19, -4, BASALT, { pillar_axis: 'x' });
    this.set(0, 25, -11, 'minecraft:soul_lantern', { hanging: true });
    this.set(0, 25, 11, 'minecraft:soul_lantern', { hanging: true });
  }

  addStairs(axis, side, topY, outerPosition) {
    const facing = axis === 'x' ? (side > 0 ? 0 : 1) : (side > 0 ? 2 : 3);
    const bottomY = topY - 12;
    const stair = topY === 43 ? 'minecraft:nether_brick_stairs' : 'minecraft:polished_blackstone_brick_stairs';
    const stairStates = {
      'minecraft:corner': 'none',
      upside_down_bit: false,
      weirdo_direction: facing,
    };
    const ceilingStates = { ...stairStates, upside_down_bit: true, weirdo_direction: facing ^ 1 };

    // Stop the sloped roof where it meets the flat ceiling of the lower hall.
    const landingCeilingY = bottomY + (axis === 'x' ? 10 : 7);
    for (let y = topY; y > bottomY; y--) {
      const position = side * (outerPosition - (topY - y));
      const ceilingY = Math.max(y + 7, landingCeilingY);
      for (let width = -2; width <= 2; width++) {
        const x = axis === 'x' ? position : width;
        const z = axis === 'z' ? position : width;
        this.carve(x, y + 1, z, x, ceilingY - 1, z);
        if (ceilingY > landingCeilingY) {
          // Backfill the roof where the lower flight crosses the middle hall.
          if (axis === 'z' && ceilingY > topY && ceilingY < 40) {
            this.fill(x, ceilingY + 1, z, x, 40, z, BLACKSTONE_BRICKS);
          }
          this.set(x, ceilingY, z, stair, ceilingStates);
        }
        const distance = Math.max(Math.abs(x), Math.abs(z));
        for (let supportY = bottomY + 1; supportY < y; supportY++) {
          // The exterior taper already supports these steps near the edge;
          // preserve its three-block shell rather than repainting it.
          if (radiusAt(supportY) - distance >= 3) {
            this.set(x, supportY, z, supportY >= 43 ? NETHER_BRICK : BLACKSTONE_BRICKS);
          }
        }
        this.set(x, y, z, stair, stairStates);
      }
    }
  }

  lowerStairSupport(side) {
    // Widen the roof's thin springing on both sides, outside the five treads.
    // The lateral passages start at |x| = 4, immediately beyond these piers.
    for (const x of [-3, 3]) {
      this.pillar(x, 31, 40, side * 17, x, side * 19);
    }

    // Rise toward the central hall, meeting the underside of its roof at
    // y = 40. The top half of each inverted stair backs onto solid masonry.
    const springY = 36; // Four clear blocks above the middle floor.
    for (let y = springY; y <= 40; y++) {
      const z = side * (16 - (y - springY));
      if (y < 40) {
        this.fill(-3, y + 1, z, 3, 40, z, BLACKSTONE_BRICKS);
      }
      this.fill(-3, y, z, 3, y, z, 'minecraft:polished_blackstone_brick_stairs', {
        'minecraft:corner': 'none',
        upside_down_bit: true,
        weirdo_direction: side > 0 ? 2 : 3,
      });
    }
  }

  bossExitWall(side) {
    // Keep the original hallway boundary at depth 24. The stair ceiling
    // below rises one block per step, so the deeper courses start higher.
    const face = side * 24;
    const recess = side * 25;
    const back = side * 26;
    this.fill(face, 44, -4, face, 50, 4, BLACKSTONE_BRICKS);
    this.carve(face, 45, -2, face, 48, 2);
    this.carve(recess, 46, -1, recess, 48, 1);
    this.fill(face, 49, -2, face, 50, 2, CHISELED_BRICKS);
    this.fill(back, 46, -1, back, 48, 1, CHISELED_BLACKSTONE);
    this.fill(back, 46, 0, back, 48, 0, 'minecraft:gilded_blackstone');
    for (const sign of [-1, 1]) {
      const z = sign * 3;
      this.pillar(face, 43, 50, z - 1, face, z + 1);
      this.set(face, 45, sign, 'minecraft:soul_soil');
      this.set(face, 46, sign, 'minecraft:soul_fire', { age: 0 });
      this.set(face, 48, sign, 'minecraft:nether_brick_stairs', {
        'minecraft:corner': 'none',
        upside_down_bit: true,
        weirdo_direction: side > 0 ? 0 : 1,
      });
    }
  }

  stairs() {
    for (const side of [-1, 1]) {
      this.addStairs('x', side, 43, 33);
      this.bossExitWall(side);
      this.addStairs('z', side, 31, 24);
      this.lowerStairSupport(side);
    }
  }
}

export function buildMainPieces() {
  const pyramid = new Pyramid();
  pyramid.buildShell();
  pyramid.upperFloor();
  pyramid.middleFloor();
  pyramid.lowestFloor();
  pyramid.stairs();
  return pyramid.pieces;
}
