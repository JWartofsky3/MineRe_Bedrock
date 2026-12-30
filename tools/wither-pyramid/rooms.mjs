import { placeGhostPot } from "../structure-helpers/ghost-pot.mjs";
import { Structure } from "./structure.mjs";

const COMMON_LOOT_TABLE = "loot_tables/chests/wither_pyramid_common.json";
const TREASURE_LOOT_TABLE = "loot_tables/chests/wither_pyramid_treasure.json";
const BARREL_LOOT_TABLE = "loot_tables/chests/wither_pyramid_barrel.json";
const ROOM_NAMESPACE = "minere:wither_pyramid_v2/";
const BLACKSTONE = "minecraft:polished_blackstone_bricks";
const POLISHED_BLACKSTONE = "minecraft:polished_blackstone";
const CHISELED_BLACKSTONE = "minecraft:chiseled_polished_blackstone";
const CRACKED_BLACKSTONE = "minecraft:cracked_polished_blackstone_bricks";
const NETHER_BRICK = "minecraft:nether_brick";
const CHISELED_BRICK = "minecraft:chiseled_nether_bricks";
const CRACKED_BRICK = "minecraft:cracked_nether_bricks";
const RED_BRICK = "minecraft:red_nether_brick";
const RED_CHAMBERS = new Set(["vampire_sanctum", "demon_hall"]);

const LOWER_MASONRY = new Map([
  [NETHER_BRICK, BLACKSTONE],
  [CHISELED_BRICK, CHISELED_BLACKSTONE],
  [CRACKED_BRICK, CRACKED_BLACKSTONE],
  ["minecraft:nether_brick_stairs", "minecraft:polished_blackstone_brick_stairs"],
]);

function decorateLowerMasonry(structure, preserveCageFences = false) {
  const [width, height, depth] = structure.size;
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      for (let z = 0; z < depth; z++) {
        const block = structure.get(x, y, z);
        if (!block) {
          continue;
        }
        const replacement = LOWER_MASONRY.get(block.name);
        if (replacement) {
          structure.set(x, y, z, replacement, block.states);
        } else if (block.name === "minecraft:nether_brick_fence" && !preserveCageFences) {
          structure.set(x, y, z, "minecraft:polished_blackstone_brick_wall", {
            wall_connection_type_east: "none",
            wall_connection_type_north: "none",
            wall_connection_type_south: "none",
            wall_connection_type_west: "none",
            wall_post_bit: true,
          });
        }
      }
    }
  }
}

function createVariant(pool, variant, size, height, weight, decorate) {
  const structure = new Structure(size, height, size);
  const center = (size - 1) / 2;

  decorate(structure, center);
  if (pool === "middle_encounter" && variant !== "soul_stomp" && variant !== "lava_pit") {
    const spawnerY = variant === "caged_golem" ? 6 : 5;
    structure.setSpawner(center, spawnerY, center, "minere:soul_stomp");
    hangChain(structure, center, center, spawnerY + 1);
  }
  if (EXTRA_CHEST_VARIANTS.get(pool)?.has(variant)) {
    decorateAdditionalChest(structure, center, `${pool}/${variant}`);
  }
  if ((pool === "middle_room" && variant !== "vampire_vault") || pool === "middle_side_room" || pool === "middle_encounter" ||
      (pool === "bottom_chamber" && !RED_CHAMBERS.has(variant))) {
    decorateLowerMasonry(structure, variant.endsWith("prison") || variant === "caged_golem");
  }
  structure.setJigsaw(center, 0, center, {
    facing: "down",
    rotation: 0,
    name: `${ROOM_NAMESPACE}${pool}`,
    target: "minecraft:empty",
    pool: "minecraft:empty",
    // The downward connector occupies the lava pit's central source cell.
    finalBlock: variant === "lava_pit" ? "minecraft:lava" : "minecraft:air",
    joint: "aligned",
  });

  return { id: `room_${pool}_${variant}`, pool, weight, structure };
}

function placeWallChest(structure, side, z, lootTable = COMMON_LOOT_TABLE, y = 0) {
  const x = side < 0 ? 0 : structure.size[0] - 1;
  structure.setChest(x, y, z, lootTable, {
    "minecraft:cardinal_direction": side < 0 ? "east" : "west",
  });
  // Cut a lid recess when the chamber has a solid wall lining.
  structure.set(x, y + 1, z, "minecraft:air");
  if (y > 0) {
    structure.set(x, y - 1, z, CHISELED_BRICK);
  }
  for (const dz of [-1, 1]) {
    structure.set(x, y, z + dz, CHISELED_BRICK);
    structure.set(x, y + 1, z + dz, CRACKED_BRICK);
    structure.set(x, y + 2, z + dz, CHISELED_BRICK);
  }
  structure.set(x, y + 2, z, CHISELED_BRICK);
  if (lootTable === TREASURE_LOOT_TABLE) {
    placeLantern(structure, x, y + 3, z);
  }
}

const EXTRA_CHEST_VARIANTS = new Map([
  ["upper_room", new Set(["wither_skeleton", "skeleton", "demon_skull", "skulls", "empty"])],
  ["upper_side_room", new Set(["lava_well", "skulls"])],
  ["middle_room", new Set(["wither_skeleton", "skeleton", "demon_skull", "ghost"])],
  ["middle_side_room", new Set(["demon_skull", "skeleton_crypt", "runic_shrine"])],
]);

function decorateAdditionalChest(structure, center, variantId) {
  const solidBase = new Set([
    NETHER_BRICK, CHISELED_BRICK, CRACKED_BRICK,
    BLACKSTONE, POLISHED_BLACKSTONE, CHISELED_BLACKSTONE, CRACKED_BLACKSTONE,
    "minecraft:soul_sand", "minecraft:soul_soil",
  ]);
  const clear = (x, y, z) => !structure.get(x, y, z);
  for (const side of [1, -1]) {
    const x = side < 0 ? 0 : structure.size[0] - 1;
    const approach = x - side;
    for (const offset of [0, -2, 2, -1, 1, -3, 3]) {
      const z = center + offset;
      for (const y of [0, 1]) {
        const base = structure.get(x, 0, z);
        const approachBase = structure.get(approach, 0, z);
        if (
          (y === 1 && base && !solidBase.has(base.name)) ||
          (approachBase && !solidBase.has(approachBase.name)) ||
          !clear(approach, 1, z) || !clear(approach, 2, z)
        ) {
          continue;
        }
        let available = true;
        for (let dz = -1; dz <= 1; dz++) {
          for (let level = y; level <= y + 2; level++) {
            if (!clear(x, level, z + dz)) {
              available = false;
            }
          }
        }
        if (available && clear(x, y + 3, z)) {
          placeWallChest(structure, side, z, COMMON_LOOT_TABLE, y);
          return;
        }
      }
    }
  }
  throw new Error(`No clear wall niche for the additional chest in ${variantId}.`);
}

function placeSkull(structure, x, z, type = "skeleton_skull") {
  structure.set(x, 0, z, `minecraft:${type}`, { facing_direction: 1 });
}

function placeLantern(structure, x, y, z) {
  structure.set(x, y, z, "minecraft:soul_lantern", { hanging: false });
}

function placeStairs(structure, x, y, z, direction, block = "minecraft:nether_brick_stairs") {
  structure.set(x, y, z, block, {
    "minecraft:corner": "none",
    upside_down_bit: false,
    weirdo_direction: direction,
  });
}

function placeFencePost(structure, x, y, z) {
  structure.set(x, y, z, "minecraft:nether_brick_fence", {
    "minecraft:connection_east": false,
    "minecraft:connection_west": false,
    "minecraft:connection_north": false,
    "minecraft:connection_south": false,
  });
}

function placeLampPlinth(structure, x, z, base = CHISELED_BRICK) {
  structure.set(x, 0, z, base);
  placeLantern(structure, x, 1, z);
}

function hangChain(structure, x, z, bottom) {
  const top = structure.size[1] - 1;
  structure.fill(x, bottom, z, x, top, z, "minecraft:iron_chain", { pillar_axis: "y" });
}

function placeCandles(structure, x, y, z, type = "black_candle") {
  structure.set(x, y, z, `minecraft:${type}`, { candles: 2, lit: true });
}

function placeSoulFire(structure, x, z) {
  structure.set(x, 0, z, "minecraft:soul_soil");
  structure.set(x, 1, z, "minecraft:soul_fire", { age: 0 });
}

function decorateSoulFloor(structure, center) {
  const [width, , depth] = structure.size;
  for (let x = 0; x < width; x++) {
    if (Math.abs(x - center) <= 1) {
      continue;
    }
    for (let z = 0; z < depth; z++) {
      if (!structure.get(x, 0, z)) {
        const material = (x + z * 2) % 5 === 0 ? "minecraft:soul_soil" : "minecraft:soul_sand";
        structure.set(x, 0, z, material);
      }
    }
  }
}

// Decorative supports hug the corners, leaving the central entry lanes and
// room-specific furniture clear on both the 9- and 13-block room footprints.
function decorateStandardArchitecture(structure, center, pool) {
  const middle = pool === "middle_room" || pool === "middle_side_room";
  const bricks = middle ? BLACKSTONE : NETHER_BRICK;
  const chiseled = middle ? CHISELED_BLACKSTONE : CHISELED_BRICK;
  const cracked = middle ? CRACKED_BLACKSTONE : CRACKED_BRICK;
  const stair = middle ? "minecraft:polished_blackstone_brick_stairs" : "minecraft:nether_brick_stairs";
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const x = center + xSign * (center - 1);
      const z = center + zSign * center;
      structure.set(x, 0, z, chiseled);
      if (xSign === zSign) {
        structure.set(x, 1, z, cracked);
        structure.set(x, 2, z, bricks);
      } else {
        if (middle) {
          structure.set(x, 1, z, BLACKSTONE);
        } else {
          placeFencePost(structure, x, 1, z);
        }
        structure.set(x, 2, z, chiseled);
      }
      if (xSign < 0 && zSign > 0) {
        placeLantern(structure, x, 3, z);
      }
      placeStairs(structure, x - xSign, 0, z, xSign === -1 ? 1 : 0, stair);
    }
  }
}

function decorateSpawner(entity) {
  return (structure, center) => {
    const x = center - 3;
    const z = center + 2;

    hangChain(structure, x, z, 4);
    hangChain(structure, center + 2, center - 2, 3);
    structure.set(x, 0, z, CHISELED_BRICK);
    structure.set(x, 0, z - 1, NETHER_BRICK);
    placeStairs(structure, x + 1, 0, z, 1);
    structure.setSpawner(x, 1, z, entity);
    placeSkull(structure, center + 2, center - 2);
    placeLampPlinth(structure, center + 3, center + 2);
    structure.set(center + 3, 0, center - 2, CRACKED_BRICK);
    structure.set(center + 3, 1, center - 2, BLACKSTONE);
  };
}

function decorateLoot(structure, center, lootTable = COMMON_LOOT_TABLE) {
  for (const side of [-1, 1]) {
    // Grow a patch opposite each chest, away from its approach.
    const x = center + side * 2;
    const z = center + side * 2;
    structure.set(x, 0, z, "minecraft:crimson_nylium");
    structure.set(x, 1, z, "minecraft:crimson_roots");
    hangChain(structure, x, z, 4);
  }
  placeLampPlinth(structure, center + 3, center + 2);
  placeLampPlinth(structure, center - 3, center - 2, NETHER_BRICK);
  placeStairs(structure, center - 4, 0, center - 2, 0);
  placeStairs(structure, center + 4, 0, center + 2, 1);
  placeWallChest(structure, -1, center + 2, lootTable);
  placeWallChest(structure, 1, center - 2, lootTable);
}

function decorateLavaWell(structure, center) {
  const x = center - 3;
  const z = center;

  // The solid base and continuous, decorated rim contain all three sources.
  structure.fill(x - 1, 0, z - 2, x + 1, 1, z + 2, NETHER_BRICK);
  for (const dx of [-1, 1]) {
    for (const dz of [-2, 2]) {
      structure.set(x + dx, 0, z + dz, NETHER_BRICK);
      structure.set(x + dx, 1, z + dz, CHISELED_BRICK);
      placeFencePost(structure, x + dx, 2, z + dz);
      structure.set(x + dx, 3, z + dz, NETHER_BRICK);
      if (dx * dz < 0) {
        placeLantern(structure, x + dx, 4, z + dz);
      }
    }
  }
  structure.fill(x, 1, z - 1, x, 1, z + 1, "minecraft:lava", { liquid_depth: 0 });
  structure.set(x + 1, 1, z, NETHER_BRICK);
  placeStairs(structure, x, 0, z - 3, 3);
  placeStairs(structure, x, 0, z + 3, 2);
  placeLampPlinth(structure, center + 3, center - 2, CHISELED_BRICK);
  placeStairs(structure, center + 3, 0, center - 1, 3);
  placeLampPlinth(structure, center + 3, center + 2, NETHER_BRICK);
}

function decorateSkulls(structure, center) {
  placeSkull(structure, center - 2, center - 2);
  placeSkull(structure, center + 3, center - 1);
  placeSkull(structure, center - 3, center + 2);
  placeSkull(structure, center + 2, center + 3);
  structure.fill(center + 3, 0, center + 1, center + 3, 0, center + 3, NETHER_BRICK);
  structure.set(center + 3, 0, center + 2, CHISELED_BRICK);
  placeLantern(structure, center + 3, 1, center + 2);
  placeStairs(structure, center - 3, 0, center - 1, 2);
  structure.set(center - 3, 0, center, NETHER_BRICK);
  placeSkull(structure, center - 2, center + 1);
  hangChain(structure, center - 3, center - 1, 3);
  hangChain(structure, center + 3, center + 2, 3);
}

// Keep the nylium intact underneath each plant and the central aisle clear.
function decorateCrimsonGarden(structure, center) {
  const top = structure.size[1] - 1;
  const radius = center === 6 ? 1 : 0;
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    for (const end of [-1, 1]) {
      const z = center + end * 3;
      const outerX = x + side * 2 * radius;
      const outerZ = z + end * 2 * radius;
      for (let y = 0; y <= top; y++) {
        const course = y % 3 === 0 || y === top ? CHISELED_BRICK : NETHER_BRICK;
        structure.fill(x, y, z, outerX, y, outerZ, course);
      }
      placeStairs(structure, x, 0, z - end, end < 0 ? 2 : 3);
      hangChain(structure, x - side, z, end === side ? 4 : 3);
      if (end === side) {
        structure.set(x - side, 3, z, "minecraft:soul_lantern", { hanging: true });
      }
    }
    structure.fill(x, 0, center - 1, x, 0, center + 1, "minecraft:crimson_nylium");
    structure.set(x, 1, center - side, "minecraft:crimson_roots");
    structure.set(x, 1, center, "minecraft:crimson_fungus");
    structure.set(x, 1, center + side, "minecraft:crimson_roots");
  }
}

function decoratePillarRoom(structure, center, pool) {
  const top = structure.size[1] - 1;
  const middle = pool === "middle_room" || pool === "middle_side_room";
  const width = structure.size[0] === 9 ? 1 : 3;
  const brick = middle ? BLACKSTONE : NETHER_BRICK;
  const cap = middle ? CHISELED_BLACKSTONE : CHISELED_BRICK;
  const stair = middle ? "minecraft:polished_blackstone_brick_stairs" : "minecraft:nether_brick_stairs";
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const x = center + xSign * 2;
      const z = center + zSign * 2;
      const outerX = x + xSign * (width - 1);
      const outerZ = z + zSign * (width - 1);
      const x1 = Math.min(x, outerX);
      const x2 = Math.max(x, outerX);
      const z1 = Math.min(z, outerZ);
      const z2 = Math.max(z, outerZ);
      for (let y = 0; y <= top; y++) {
        structure.fill(x1, y, z1, x2, y, z2, y % 3 === 0 ? cap : brick);
      }
      placeStairs(structure, outerX + xSign, 0, z, xSign === -1 ? 0 : 1, stair);
      if (xSign === zSign) {
        placeLampPlinth(structure, outerX + xSign, outerZ, middle ? CHISELED_BLACKSTONE : NETHER_BRICK);
      }
    }
  }
}

function decorateEntranceColumns(structure, center, arcade = false) {
  const levels = arcade ? [-4, 0, 4] : [-3, 3];
  for (const side of [-1, 1]) {
    const outerX = center + side * 5;
    const innerX = outerX - 2 * side;
    for (const offset of levels) {
      const z = center + offset;
      for (let y = 0; y < structure.size[1]; y++) {
        const material = y % 3 === 0 ? CHISELED_BRICK : NETHER_BRICK;
        structure.fill(outerX, y, z - 1, innerX, y, z + 1, material);
      }
    }
    placeLampPlinth(structure, center + side * 2, center + side * 2, CHISELED_BRICK);
  }
}

function decorateEntranceGuards(structure, center) {
  for (const x of [center - 0.5, center + 1.5]) {
    structure.addEntity("minecraft:skeleton", x, 0, center - 1.5);
    structure.addEntity("minecraft:wither_skeleton", x, 0, center + 2.5);
  }
}

function decorateDemonSkull(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    structure.fill(x - 1, 0, center - 2, x + 1, 0, center + 2, BLACKSTONE);
    structure.set(x, 0, center, POLISHED_BLACKSTONE);
    structure.set(x, 0, center - 2, POLISHED_BLACKSTONE);
    structure.set(x, 0, center + 2, POLISHED_BLACKSTONE);
    structure.set(x + side, 0, center - 1, CRACKED_BLACKSTONE);
    structure.set(x + side, 0, center + 1, CRACKED_BLACKSTONE);
  }

  const x = center - 3;
  const z = center;
  structure.setSpawner(x, 3, z, "minere:demon_skull");
  hangChain(structure, x, z, 4);
  hangChain(structure, center - 3, center - 3, 3);
  hangChain(structure, center + 3, center + 3, 3);
  for (const xOffset of [-3, 3]) {
    placeSoulFire(structure, center + xOffset, center + 2);
    structure.set(center + xOffset, 1, center - 2, "minecraft:skeleton_skull", { facing_direction: 1 });
  }
  placeSkull(structure, center + 2, center - 3);
  placeLampPlinth(structure, center + 3, center - 3, CHISELED_BRICK);
}

function decorateStandardGhost(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    structure.fill(x - 1, 0, center - 2, x + 1, 0, center + 2, "minecraft:soul_sand");
    structure.set(x, 0, center + 1, "minecraft:soul_soil");
    structure.set(x, 0, center - 2, "minecraft:soul_soil");
    placeCandles(structure, x, 1, center - 2);
    placeCandles(structure, x, 1, center + 1, "white_candle");
    hangChain(structure, x, center + 2, 3);
  }
  structure.set(center - 3, 0, center, CHISELED_BRICK);
  structure.setSpawner(center - 3, 1, center, "minere:ghost");
  placeGhostPot(structure, center + 3, 1, center - 1, "south");
  placeGhostPot(structure, center + 3, 1, center + 2, "north");
  placeGhostPot(structure, center - 3, 1, center + 2, "north");
  placeLampPlinth(structure, center + 3, center + 3, CHISELED_BRICK);
  hangChain(structure, center - 3, center - 3, 3);
  hangChain(structure, center + 3, center - 3, 3);
  decorateSoulFloor(structure, center);
}

function decorateGuardRoom(structure, center) {
  decorateSpawner("minecraft:wither_skeleton")(structure, center);
  placeWallChest(structure, 1, center - 3);
  for (const z of [center - 2, center, center + 2]) {
    placeFencePost(structure, 0, 0, z);
    structure.set(0, 1, z, CHISELED_BRICK);
  }
}

function decorateLavaForge(structure, center) {
  decorateLavaWell(structure, center);
  structure.set(center + 3, 0, center, "minecraft:anvil", { "minecraft:cardinal_direction": "west" });
  structure.set(center + 3, 0, center - 3, "minecraft:smithing_table");
  hangChain(structure, center - 3, center, 4);
  hangChain(structure, center + 3, center, 3);
}

function decorateArmory(structure, center) {
  for (const z of [center - 2, center + 2]) {
    placeWallChest(structure, -1, z);
  }
  placeWallChest(structure, 1, center + 2);
  structure.set(center + 3, 0, center - 2, "minecraft:smithing_table");
  structure.set(center + 3, 0, center, "minecraft:grindstone", { attachment: "standing", direction: 1 });
  structure.set(0, 0, center, "minecraft:barrel", { facing_direction: 5, open_bit: false }, {
    id: "Barrel",
    LootTable: BARREL_LOOT_TABLE,
  });
  hangChain(structure, center + 3, center, 3);
}

function decorateSkullShrine(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    structure.fill(x, 0, center - 2, x, 0, center + 2, NETHER_BRICK);
    structure.set(x, 0, center, CHISELED_BRICK);
    structure.set(x, 1, center, "minecraft:skeleton_skull", { facing_direction: 1 });
    structure.set(x, 1, center - 1, "minecraft:skeleton_skull", { facing_direction: 1 });
    placeCandles(structure, x, 1, center - 2);
    placeCandles(structure, x, 1, center + 2, "white_candle");
    hangChain(structure, x, center, 3);
  }
}

function decoratePillarAltar(structure, center, pool) {
  decoratePillarRoom(structure, center, pool);
  // Two altar wings at the center of the room leave a continuous passage.
  for (const side of [-1, 1]) {
    const x = center + side * 2;
    structure.fill(x, 0, center - 1, x + side, 0, center + 1, NETHER_BRICK);
    structure.set(x, 0, center, CHISELED_BRICK);
    placeCandles(structure, x, 1, center);
    placeCandles(structure, x + side, 1, center - 1, "white_candle");
  }
}

function decorateTreasury(structure, center) {
  decorateLoot(structure, center, TREASURE_LOOT_TABLE);
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    structure.set(x, 0, center, "minecraft:gold_block");
    placeCandles(structure, x, 1, center, "white_candle");
    structure.set(center + side * 4, 0, center + side, CHISELED_BRICK);
  }
}

function decorateSkeletonCrypt(structure, center) {
  // The coffins sit beside the aisle so the two room entrances stay open.
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    const z = center - side * 2;
    structure.fill(x, 0, z - 1, x, 0, z + 1, BLACKSTONE);
    structure.set(x, 0, z, CHISELED_BLACKSTONE);
    structure.set(x, 1, z, "minecraft:polished_blackstone_brick_slab", { "minecraft:vertical_half": "bottom" });
    structure.set(x, 1, z + 1, "minecraft:skeleton_skull", { facing_direction: 1 });
    placeCandles(structure, x, 1, z - 1, "white_candle");
    hangChain(structure, x, z, 4);
  }
  structure.set(center - 3, 0, center - 2, CHISELED_BLACKSTONE);
  structure.setSpawner(center - 3, 1, center - 2, "minecraft:skeleton");
  hangChain(structure, center - 3, center - 2, 3);
}

function buildFenceCage(structure, minX, maxX, minZ, maxZ, top, roof) {
  function hasBar(x, y, z) {
    return x >= minX && x <= maxX && z >= minZ && z <= maxZ &&
      (y === top || x === minX || x === maxX || z === minZ || z === maxZ);
  }

  for (let y = 0; y <= top; y++) {
    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        if (y === top && roof) {
          structure.set(x, y, z, roof);
        } else if (hasBar(x, y, z)) {
          structure.set(x, y, z, "minecraft:nether_brick_fence", {
            "minecraft:connection_north": hasBar(x, y, z - 1),
            "minecraft:connection_south": hasBar(x, y, z + 1),
            "minecraft:connection_east": hasBar(x + 1, y, z),
            "minecraft:connection_west": hasBar(x - 1, y, z),
          });
        }
      }
    }
  }
}

function decoratePrison(structure, center, goblins = false) {
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    buildFenceCage(structure, x - 1, x + 1, center - 2, center + 2, 3);
    hangChain(structure, x, center, 4);
    placeLampPlinth(structure, x, center + 3, CHISELED_BLACKSTONE);
  }
  if (goblins) {
    for (const side of [-1, 1]) {
      structure.addEntity("minere:goblin", center + side * 3 + 0.5, 0, center + 0.5);
    }
    return;
  }
  structure.addEntity("minecraft:skeleton", center - 2.5, 0, center + 0.5);
  placeSkull(structure, center + 3, center);
}

function decorateRunicShrine(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    structure.fill(x - 1, 0, center - 2, x + 1, 0, center + 2, POLISHED_BLACKSTONE);
    structure.set(x, 0, center, CHISELED_BLACKSTONE);
    placeCandles(structure, x, 1, center, "purple_candle");
    for (const dz of [-2, 2]) {
      placeSoulFire(structure, x, center + dz);
      structure.set(x + side, 0, center + dz, BLACKSTONE);
    }
    hangChain(structure, x, center, 3);
  }
}

function decorateReliquary(structure, center) {
  // Two recessed chests flank a central aisle lined with candlelit relics.
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    placeWallChest(structure, side, center, TREASURE_LOOT_TABLE, 1);
    for (const offset of [-2, 2]) {
      const z = center + offset;
      structure.set(x, 0, z, CHISELED_BLACKSTONE);
      structure.set(x, 1, z, "minecraft:gold_block");
      structure.set(x, 2, z, "minecraft:skeleton_skull", { facing_direction: 1 });
      structure.set(x - side, 0, z, "minecraft:gilded_blackstone");
      placeCandles(structure, x - side, 1, z, "black_candle");
      hangChain(structure, x, z, 4);
    }
  }
}

function decorateGildedVault(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    structure.fill(x, 0, center - 2, x, 0, center + 2, "minecraft:gilded_blackstone");
    placeCandles(structure, x, 1, center - 2, "white_candle");
    placeLantern(structure, x, 1, center + 2);
    structure.set(x + side, 0, center, CHISELED_BLACKSTONE);
    placeWallChest(structure, side, center, TREASURE_LOOT_TABLE, 1);
  }
}

function decorateDemonGuard(structure, center) {
  decorateCrimsonGarden(structure, center);
  structure.addEntity("minere:demon", center + 0.5, 0, center + 1.5);
}

function decorateLavaFactory(structure, center) {
  // The solid room floor below y=0 holds the recessed lava pool. Leave
  // the full central aisle open and contain the two falling streams.
  structure.fill(0, 0, 2, 4, 0, 10, NETHER_BRICK);
  structure.fill(1, 0, 3, 3, 0, 9, "minecraft:lava", { liquid_depth: 0 });
  for (const z of [2, 10]) {
    for (const x of [0, 4]) {
      structure.set(x, 0, z, CHISELED_BRICK);
      placeLantern(structure, x, 1, z);
    }
  }
  for (const z of [center - 2, center + 2]) {
    // Hot feed lines enter from the west wall through flanged pipe mouths.
    structure.fill(0, 4, z - 1, 2, 6, z + 1, NETHER_BRICK);
    structure.fill(2, 4, z - 1, 2, 6, z + 1, CHISELED_BRICK);
    structure.fill(0, 5, z, 2, 5, z, "minecraft:lava", { liquid_depth: 0 });
    structure.set(2, 4, z, "minecraft:lava", { liquid_depth: 8 });
    structure.fill(2, 1, z, 2, 3, z, "minecraft:flowing_lava", { liquid_depth: 8 });
    structure.fill(10, 0, z - 1, 12, 0, z + 1, NETHER_BRICK);
    structure.set(11, 1, z, "minecraft:blast_furnace", { "minecraft:cardinal_direction": "west" });
    structure.fill(11, 2, z, 11, 6, z, CHISELED_BRICK);
    structure.set(10, 0, z, "minecraft:magma");
    hangChain(structure, 9, z, 3);
  }
}

function decorateTreasureGallery(structure, center) {
  for (const side of [-1, 1]) {
    placeWallChest(structure, side, center, TREASURE_LOOT_TABLE, 1);
    for (const end of [-1, 1]) {
      const x = center + side * 4;
      const z = center + end * 3;
      structure.fill(x - 1, 0, z - 1, x + 1, 0, z + 1, NETHER_BRICK);
      structure.set(x, 1, z, "minecraft:gold_block");
      structure.set(x, 2, z, CHISELED_BRICK);
      structure.set(x, 3, z, "minecraft:gilded_blackstone");
      hangChain(structure, x, z, 4);
      placeCandles(structure, x - side, 1, z, "red_candle");
      placeCandles(structure, x, 1, z - end, "black_candle");
    }
  }
}

function decorateGlowstoneTrove(structure, center) {
  for (const side of [-1, 1]) {
    placeWallChest(structure, side, center, COMMON_LOOT_TABLE, 1);
    for (const end of [-1, 1]) {
      const x = center + side * 4;
      const z = center + end * 3;
      structure.fill(x - 1, 0, z - 1, x + 1, 0, z + 1, "minecraft:netherrack");
      // Offset crystal growths on the floor and ceiling.
      for (const [dx, dz, height] of [[0, 0, 2], [1, 0, 3], [1, -1, 1], [0, 1, 1]]) {
        structure.fill(x + side * dx, 1, z + end * dz, x + side * dx, height, z + end * dz, "minecraft:glowstone");
        structure.fill(x - side * dx, 7 - height, z - end * dz, x - side * dx, 6, z - end * dz, "minecraft:glowstone");
      }
      structure.set(x - side, 0, z - end, "minecraft:crimson_nylium");
      structure.set(x - side, 1, z - end, "minecraft:crimson_roots");
    }
  }
}

const UPPER_VARIANTS = [
  { name: "lava_factory", weight: 2, decorate: decorateLavaFactory },
  { name: "treasure_gallery", weight: 2, decorate: decorateTreasureGallery },
  { name: "glowstone_trove", weight: 2, decorate: decorateGlowstoneTrove },
];

const STANDARD_VARIANTS = [
  { name: "demon_guard", weight: 2, decorate: decorateDemonGuard },
  { name: "wither_skeleton", weight: 2, decorate: decorateSpawner("minecraft:wither_skeleton") },
  { name: "skeleton", weight: 2, decorate: decorateSpawner("minecraft:skeleton") },
  { name: "demon_skull", weight: 2, decorate: decorateDemonSkull },
  { name: "loot", weight: 2, decorate: (room, center) => decorateLoot(room, center) },
  { name: "lava_well", weight: 2, decorate: decorateLavaWell },
  { name: "skulls", weight: 2, decorate: decorateSkulls },
  { name: "empty", weight: 2, decorate: decorateCrimsonGarden },
  { name: "pillar", weight: 2, decorate: decoratePillarRoom },
  { name: "ghost", weight: 2, decorate: decorateStandardGhost },
];

const ENTRANCE_VARIANTS = [
  { name: "pillar", weight: 2, decorate: decoratePillarRoom },
  { name: "side_pillars", weight: 2, decorate: (structure, center) => decorateEntranceColumns(structure, center) },
  { name: "arcade", weight: 2, decorate: (structure, center) => decorateEntranceColumns(structure, center, true) },
];

const UPPER_SIDE_VARIANTS = [
  { name: "wither_skeleton", weight: 2, decorate: decorateGuardRoom },
  { name: "lava_well", weight: 2, decorate: decorateLavaForge },
  { name: "armory", weight: 2, decorate: decorateArmory },
  { name: "skulls", weight: 2, decorate: decorateSkullShrine },
  { name: "pillar", weight: 2, decorate: decoratePillarAltar },
  { name: "loot", weight: 2, decorate: decorateTreasury },
];

const CORRUPTED_GOLEM_VARIANT = { name: "corrupted_golem", weight: 2, decorate: decorateCorruptedGolem };
const CAGED_GOLEM_VARIANT = { name: "caged_golem", weight: 1, decorate: decorateSideCagedGolem };

function decorateOssuary(structure, center) {
  const bone = "minecraft:bone_block";
  for (const side of [-1, 1]) {
    const wall = center + side * 4;
    structure.fill(wall, 0, 0, wall, 2, 8, bone, { pillar_axis: "x" });
    for (const offset of [-3, 0, 3]) {
      const z = center + offset;
      const x = center + side * 3;
      structure.fill(x, 0, z, x, 5, z, bone, { pillar_axis: "y" });
      hangChain(structure, x, z, 6);
      structure.set(x - side, 0, z, bone, { pillar_axis: "z" });
      placeCandles(structure, x - side, 1, z, "black_candle");
    }
    for (const offset of [-2, 2]) {
      const z = center + offset;
      structure.set(wall, 3, z, bone, { pillar_axis: "y" });
      placeCandles(structure, wall, 4, z, "black_candle");
      structure.addEntity("minecraft:skeleton", center + side * 2 + 0.5, 0, z + 0.5);
    }
  }
}

function decorateLaboratory(structure, center) {
  // Leave the central connector and north/south passage clear.
  const x = center - 2;
  structure.set(x, 0, center, "minere:indigon_ore");
  structure.fill(x, 1, center - 1, x, 1, center + 1, "minere:indigon_ore");
  structure.set(x, 2, center, "minecraft:carved_pumpkin", { "minecraft:cardinal_direction": "east" });
  for (const side of [-1, 1]) {
    const z = center + side * 2;
    structure.set(center + 3, 0, z, CHISELED_BLACKSTONE);
    structure.set(center + 3, 1, z, "minere:plasma_ball");
    hangChain(structure, center + 3, z, 4);
  }
}

function decorateVampireVault(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 3;
    const z = center + side * 2;
    for (const end of [0, center * 2]) {
      structure.fill(x - 1, 0, end, x + 1, 6, end, RED_BRICK);
    }
    structure.fill(x + side, 0, 1, x + side, 6, center * 2 - 1, RED_BRICK);
    structure.fill(x, 0, z - 1, x, 0, z + 1, RED_BRICK);
    structure.set(x, 1, z, "minecraft:nether_brick_slab", { "minecraft:vertical_half": "bottom" });
    structure.set(x, 1, z + side, "minecraft:skeleton_skull", { facing_direction: 1 });
    placeCandles(structure, x, 1, z - side, "red_candle");
    hangChain(structure, x, z, 4);
    structure.set(x, 0, center, "minecraft:gold_block");
    structure.set(x, 0, center - side, "minecraft:soul_sand");
    placeCandles(structure, x, 1, center - side);
    structure.addEntity("minere:vampire", x - side + 0.5, 0, center - side * 2 + 0.5);
    placeWallChest(structure, side, center - side * 2, side < 0 ? TREASURE_LOOT_TABLE : COMMON_LOOT_TABLE);
  }
}

// Four side sockets per pyramid, each with at most one additional vampire.
const SIDE_VAMPIRE_POSITIONS = new Map([
  ["science", [1, 0, 4]],
  ["skeleton_crypt", [2, 0, 3]],
  ["runic_shrine", [6, 1, 5]],
  ["reliquary", [2, 0, 4]],
  ["gilded_vault", [6, 0, 4]],
]);

const MIDDLE_SIDE_VARIANTS = [
  { name: "ossuary", weight: 2, decorate: decorateOssuary },
  { name: "goblin_prison", weight: 2, decorate: (room, center) => decoratePrison(room, center, true) },
  { name: "science", weight: 2, decorate: decorateLaboratory },
  { name: "demon_skull", weight: 2, decorate: decorateDemonSkull },
  { name: "ghost", weight: 2, decorate: decorateStandardGhost },
  { name: "skeleton_crypt", weight: 2, decorate: decorateSkeletonCrypt },
  { name: "prison", weight: 2, decorate: (room, center) => decoratePrison(room, center) },
  { name: "runic_shrine", weight: 2, decorate: decorateRunicShrine },
  { name: "reliquary", weight: 2, decorate: decorateReliquary },
  { name: "gilded_vault", weight: 2, decorate: decorateGildedVault },
  CORRUPTED_GOLEM_VARIANT,
  CAGED_GOLEM_VARIANT,
];

function decorateEncounterSpawner(entity) {
  return (structure, center) => {
    // The west edge leaves a full three-block spawn volume beside the dais.
    structure.addEntity("minere:corrupted_indigon_golem", 1.5, 0, center + 0.5);
    structure.fill(center - 1, 0, center - 1, center + 1, 0, center + 1, BLACKSTONE);
    for (const dx of [-1, 1]) {
      structure.set(center + dx, 0, center, POLISHED_BLACKSTONE);
      structure.set(center, 0, center + dx, POLISHED_BLACKSTONE);
    }
    structure.setSpawner(center, 1, center, entity);
    for (const xSign of [-1, 1]) {
      for (const zSign of [-1, 1]) {
        const x = center + xSign * 3;
        const z = center + zSign * 3;
        if (xSign === zSign) {
          const top = structure.size[1] - 1;
          structure.fill(x, 0, z, x, top, z, BLACKSTONE);
          for (let y = 0; y <= top; y += 3) {
            structure.set(x, y, z, CHISELED_BLACKSTONE);
          }
        } else {
          placeLampPlinth(structure, x, z, CHISELED_BLACKSTONE);
          hangChain(structure, x, z, 3);
        }
        structure.set(x - xSign, 0, z, BLACKSTONE);
        placeStairs(structure, x, 0, z - zSign, zSign === -1 ? 3 : 2, "minecraft:polished_blackstone_brick_stairs");
      }
    }
  };
}

function decorateLavaPit(structure, center) {
  const edge = structure.size[0] - 1;
  const stair = "minecraft:polished_blackstone_brick_stairs";
  // The parent supplies the solid blackstone floor beneath the lava. A raised
  // perimeter contains it, with stair bridges to the suspended platform.
  structure.fill(0, 0, 0, edge, 0, edge, BLACKSTONE);
  structure.fill(1, 0, 1, edge - 1, 0, edge - 1, "minecraft:lava", { liquid_depth: 0 });
  structure.fill(center - 2, 2, center - 2, center + 2, 2, center + 2, BLACKSTONE);
  for (const side of [-1, 1]) {
    for (const cross of [-1, 1]) {
      const x = center + side * 2;
      const z = center + cross * 2;
      structure.set(x, 2, z, CHISELED_BLACKSTONE);
      hangChain(structure, x, z, 3);
    }
    for (let y = 0; y <= 2; y++) {
      const position = center + side * (center - y);
      for (let lane = center - 1; lane <= center + 1; lane++) {
        placeStairs(structure, position, y, lane, side < 0 ? 0 : 1, stair);
        placeStairs(structure, lane, y, position, side < 0 ? 2 : 3, stair);
      }
    }
  }
  structure.set(center, 2, center, CHISELED_BLACKSTONE);
  structure.setSpawner(center, 3, center, "minere:soul_stomp");
}

function decorateCorruptedGolem(structure, center) {
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const x = center + xSign * 3;
      const z = center + zSign * 3;
      for (let y = 0; y <= 4; y++) {
        structure.set(x, y, z, y % 3 === 0 ? CHISELED_BLACKSTONE : BLACKSTONE);
      }
      if (xSign === zSign) {
        placeLantern(structure, x, 5, z);
      }
      placeStairs(structure, x - xSign, 0, z, xSign === -1 ? 1 : 0, "minecraft:polished_blackstone_brick_stairs");
    }
  }

  structure.addEntity("minere:corrupted_indigon_golem", center + 0.5, 0, center + 0.5);
}

function decorateCagedGolem(structure, center) {
  // A five-wide cage leaves two walking lanes on each side in the 9x9 room.
  buildFenceCage(structure, center - 2, center + 2, center - 2, center + 2, 4, POLISHED_BLACKSTONE);

  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const x = center + xSign * 4;
      const z = center + zSign * 4;
      for (let y = 0; y <= 4; y++) {
        structure.set(x, y, z, y % 3 === 0 ? CHISELED_BLACKSTONE : BLACKSTONE);
      }
      if (xSign === zSign) {
        placeLantern(structure, x, 5, z);
      }
    }
  }

  structure.addEntity("minere:indigon_golem", center + 0.5, 0, center + 0.5);
}

function decorateSideCagedGolem(structure, center) {
  // A side cell leaves the middle three-block-wide route through the room open.
  buildFenceCage(structure, 0, 2, center - 3, center + 3, 4);
  hangChain(structure, 1, center, 5);
  structure.addEntity("minere:indigon_golem", 1.5, 0, center + 0.5);

  placeLampPlinth(structure, center + 3, center - 2, CHISELED_BLACKSTONE);
  placeLampPlinth(structure, center + 3, center + 2, CHISELED_BLACKSTONE);
  structure.set(center + 3, 0, center, POLISHED_BLACKSTONE);
  placeCandles(structure, center + 3, 1, center);
}

function decorateBottomArchitecture(structure, center, red = false) {
  const brick = red ? RED_BRICK : BLACKSTONE;
  const trim = red ? CHISELED_BRICK : CHISELED_BLACKSTONE;
  const stair = red ? "minecraft:red_nether_brick_stairs" : "minecraft:polished_blackstone_brick_stairs";
  if (red) {
    // Face the basalt chamber with red masonry, leaving all five blocks of
    // each north/south entrance clear up to the lintel.
    const end = center * 2;
    const top = structure.size[1] - 1;
    for (const wall of [0, end]) {
      structure.fill(wall, 0, 0, wall, top, end, RED_BRICK);
      structure.fill(0, 0, wall, center - 3, top, wall, RED_BRICK);
      structure.fill(center + 3, 0, wall, end, top, wall, RED_BRICK);
      structure.fill(center - 2, 6, wall, center + 2, top, wall, RED_BRICK);
      structure.fill(center - 3, 6, wall, center + 3, 6, wall, CHISELED_BRICK);
      structure.fill(wall, 6, 0, wall, 6, end, CHISELED_BRICK);
    }
  }
  for (const xSign of [-1, 1]) {
    for (const zSign of [-1, 1]) {
      const x = center + xSign * 6;
      const z = center + zSign * 7;
      for (let y = 0; y <= 4; y++) {
        structure.set(x, y, z, y % 3 === 0 ? trim : brick);
      }
      if (xSign === zSign) {
        placeLantern(structure, x, 5, z);
      }
      placeStairs(structure, x - xSign, 0, z, xSign === -1 ? 1 : 0, stair);
    }
  }
}

function decorateVampireCrypt(structure, center) {
  const spawnerX = center - 4;
  structure.fill(spawnerX - 1, 0, center - 1, spawnerX + 1, 0, center + 1, NETHER_BRICK);
  structure.set(spawnerX, 0, center, CHISELED_BRICK);
  structure.set(spawnerX - 1, 0, center - 1, POLISHED_BLACKSTONE);
  structure.set(spawnerX - 1, 0, center + 1, POLISHED_BLACKSTONE);
  placeStairs(structure, spawnerX + 2, 0, center, 1);
  structure.setSpawner(spawnerX, 1, center, "minere:vampire");
  for (const z of [center - 4, center + 4]) {
    structure.fill(center - 5, 0, z, center - 3, 0, z, "minecraft:polished_basalt", { pillar_axis: "x" });
    placeSkull(structure, center - 2, z);
    structure.set(center - 6, 0, z, CHISELED_BRICK);
    placeStairs(structure, center - 4, 0, z + (z < center ? -1 : 1), 3);
    structure.set(center + 5, 0, z, CHISELED_BRICK);
    placeLantern(structure, center + 5, 1, z);
    structure.set(center + 6, 0, z, CRACKED_BRICK);
    hangChain(structure, center - 4, z, 3);
    hangChain(structure, center + 5, z, 4);
  }
  // The coffin room's rewards sit in framed wall niches beside the crypt.
  placeWallChest(structure, 1, center - 3, TREASURE_LOOT_TABLE);
  placeWallChest(structure, 1, center + 3, COMMON_LOOT_TABLE);
}

function decorateVampireSanctum(structure, center) {
  // Four raised sarcophagi face the central aisle, with candles and skulls
  // at opposite ends of each cover.
  for (const xSign of [-1, 1]) {
    const x = center + xSign * 4;
    for (const zSign of [-1, 1]) {
      const z = center + zSign * 4;
      structure.fill(x - 2, 0, z - 1, x + 2, 0, z + 1, RED_BRICK);
      structure.fill(x - 1, 1, z, x + 1, 1, z, "minecraft:polished_basalt", { pillar_axis: "x" });
      structure.set(x + xSign * 2, 0, z, CHISELED_BRICK);
      structure.set(x + xSign * 2, 1, z, "minecraft:skeleton_skull", { facing_direction: 1 });
      placeCandles(structure, x - xSign * 2, 1, z, "red_candle");
      hangChain(structure, x, z, 5);
    }
  }

  structure.fill(center - 5, 0, center - 1, center - 3, 0, center + 1, RED_BRICK);
  structure.set(center - 4, 0, center, CHISELED_BRICK);
  structure.setSpawner(center - 4, 1, center, "minere:vampire");
  for (const side of [-1, 1]) {
    const z = center + side * 2;
    structure.fill(center + 4, 0, z, center + 4, 3, z, RED_BRICK);
    structure.set(center + 4, 3, z, CHISELED_BRICK);
    placeCandles(structure, center + 4, 4, z, "red_candle");
  }
  structure.set(center * 2, 1, center, undefined);
  placeWallChest(structure, 1, center, TREASURE_LOOT_TABLE);
}

function decorateNetherzordForge(structure, center) {
  const stair = "minecraft:polished_blackstone_brick_stairs";
  const basalt = "minecraft:basalt";
  const gilded = "minecraft:gilded_blackstone";

  // Keep the floor connector under the dais and the two entrances level.
  structure.fill(center - 2, 0, center - 2, center + 2, 1, center + 2, BLACKSTONE);
  for (const side of [-1, 1]) {
    for (let offset = -2; offset <= 2; offset++) {
      placeStairs(structure, center + offset, 0, center + side * 3, side < 0 ? 2 : 3, stair);
      placeStairs(structure, center + side * 3, 0, center + offset, side < 0 ? 0 : 1, stair);
    }
    for (const end of [-1, 1]) {
      const x = center + side * 5;
      const z = center + end * 4;
      structure.fill(x - 1, 0, z - 1, x + 1, 9, z + 1, basalt, { pillar_axis: "y" });
      for (const y of [0, 3, 7, 9]) {
        structure.fill(x - 1, y, z - 1, x + 1, y, z + 1, y === 3 ? "minecraft:magma" : BLACKSTONE);
      }
      structure.set(x - side, 1, z, "minecraft:gold_block");
      structure.set(x, 1, z - end, gilded);
      structure.set(center + side * 2, 1, center + end * 2, gilded);
      // Keep the magma strips outside the main aisle.
      structure.fill(x - 2, 0, z + end * 2, x + 2, 0, z + end * 2, "minecraft:magma");
      structure.fill(x - 1, 0, z + end * 3, x + 1, 0, z + end * 3, BLACKSTONE);
    }
    structure.fill(center + side * 4, 0, center - 1, center + side * 7, 0, center + 1, BLACKSTONE);
    hangChain(structure, center + side * 6, center, 5);
    structure.set(center + side * 6, 4, center, "minecraft:soul_lantern", { hanging: true });
  }
  placeWallChest(structure, 1, center, TREASURE_LOOT_TABLE, 1);
  structure.addEntity("minere:netherzord", center + 0.5, 2, center + 0.5);
}

function decorateDemonHall(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 4;
    // Each demon needs at least 1.5 Ãƒâ€” 2.9 blocks of space. Keep low chains
    // and braziers outside the four spawn footprints.
    for (const zSide of [-1, 1]) {
      const z = center + zSide * 4;
      structure.addEntity("minere:demon", x + 0.5, 0, z + 0.5, { yaw: zSide < 0 ? 0 : 180 });
      hangChain(structure, x, z, 5);
      hangChain(structure, x + side * 2, z, 3);
      hangChain(structure, x - side * 2, z, 6);
      if (side === zSide) {
        structure.set(x - side * 2, 5, z, "minecraft:soul_lantern", { hanging: true });
      }
      placeSoulFire(structure, x, center + zSide * 2);
    }
    structure.fill(x - 1, 0, center - 1, x + 1, 0, center + 1, RED_BRICK);
    structure.set(x, 0, center, CHISELED_BRICK);
    placeCandles(structure, x, 1, center, "red_candle");
    hangChain(structure, x + side * 2, center, 4);
    placeWallChest(structure, side, center, side < 0 ? TREASURE_LOOT_TABLE : COMMON_LOOT_TABLE);
    for (const offset of [-1, 1]) {
      structure.set(x + side * 2, 0, center + offset, "minecraft:nether_gold_ore");
    }
    structure.set(x + side, 0, center, "minecraft:raw_gold_block");
    structure.set(x - side, 0, center, "minecraft:gold_block");
  }
}

function decoratePortalRoom(structure, center) {
  // Interior two-block-wide by three-block-high active portal with full obsidian frame.
  const left = center + 2;
  const right = left + 3;
  const z = center;
  structure.fill(left, 0, z, right, 4, z, "minecraft:obsidian");
  structure.fill(left + 1, 1, z, right - 1, 3, z, "minecraft:portal", { portal_axis: "x" });

  for (const zOffset of [-3, 3]) {
    structure.set(center + 4, 0, center + zOffset, CHISELED_BRICK);
    placeLantern(structure, center + 4, 1, center + zOffset);
    structure.set(center + 6, 0, center + zOffset, POLISHED_BLACKSTONE);
    placeFencePost(structure, center + 6, 1, center + zOffset);
    structure.set(center + 6, 2, center + zOffset, CHISELED_BRICK);
  }
  for (const x of [left, right]) {
    hangChain(structure, x, z, 5);
  }
  for (const x of [left + 1, right - 1]) {
    placeStairs(structure, x, 0, z - 1, 2);
    placeStairs(structure, x, 0, z + 1, 3);
  }
  structure.fill(center - 5, 0, center - 1, center - 3, 0, center + 1, "minecraft:crying_obsidian");
  structure.addEntity("minere:corrupted_indigon_golem", center - 3.5, 1, center + 0.5, { yaw: -90 });
  for (const zOffset of [-2, 2]) {
    structure.fill(center - 5, 0, center + zOffset, center - 3, 0, center + zOffset, NETHER_BRICK);
    structure.set(center - 4, 0, center + zOffset, CHISELED_BRICK);
    placeLantern(structure, center - 4, 1, center + zOffset);
  }
}

function decorateGhostRoom(structure, center) {
  for (const side of [-1, 1]) {
    const x = center + side * 4;
    structure.fill(x - 1, 0, center - 5, x + 1, 0, center + 5, "minecraft:soul_sand");
    for (const zOffset of [-2, 3]) {
      structure.set(x, 0, center + zOffset, "minecraft:soul_soil");
      placeCandles(structure, x, 1, center + zOffset, zOffset === -2 ? "white_candle" : "black_candle");
    }
    for (const zOffset of [-4, 4]) {
      hangChain(structure, x, center + zOffset, 4);
    }
  }
  structure.fill(center - 5, 0, center - 1, center - 3, 0, center + 1, NETHER_BRICK);
  structure.set(center - 4, 0, center, POLISHED_BLACKSTONE);
  structure.setSpawner(center - 4, 1, center, "minere:ghost");

  const pots = [
    [-5, -4, "south"], [-4, 4, "north"],
    [4, -4, "south"], [5, -1, "west"],
    [5, 2, "west"], [4, 5, "north"],
  ];
  for (const [dx, dz, direction] of pots) {
    placeGhostPot(structure, center + dx, 1, center + dz, direction);
  }

  for (const z of [center - 5, center + 5]) {
    structure.set(center + 3, 0, z, CHISELED_BRICK);
    placeLantern(structure, center + 3, 1, z);
    structure.set(center - 6, 0, z, POLISHED_BLACKSTONE);
    placeFencePost(structure, center - 6, 1, z);
    structure.set(center - 6, 2, z, CHISELED_BRICK);
    placeLantern(structure, center - 6, 3, z);
  }
  decorateSoulFloor(structure, center);
}

export function buildRoomVariants() {
  const variants = [];

  // The entry room variants use the same interior decorations, which leave
  // the center three-block-wide north/south passage clear.
  const roomPools = [
    ["upper_room", 13, 7, [...STANDARD_VARIANTS, ...UPPER_VARIANTS]],
    ["upper_entry", 13, 7, ENTRANCE_VARIANTS],
    ["upper_side_room", 9, 7, UPPER_SIDE_VARIANTS],
    ["middle_room", 9, 8, [...STANDARD_VARIANTS, CORRUPTED_GOLEM_VARIANT, CAGED_GOLEM_VARIANT,
      { name: "vampire_vault", weight: 2, decorate: decorateVampireVault }]],
    ["middle_side_room", 9, 8, MIDDLE_SIDE_VARIANTS],
  ];
  // Scale the middle pools to allow fractional increases without rounding
  // a previously rare cage directly up to a standard room's full weight.
  function selectionWeight(pool, variant) {
    if (!pool.startsWith("middle_")) {
      return variant.weight;
    }
    if (pool === "middle_side_room" && variant === CAGED_GOLEM_VARIANT) {
      return 5;
    }
    const bonus = variant === CAGED_GOLEM_VARIANT || variant === CORRUPTED_GOLEM_VARIANT ? 1 : 0;
    return variant.weight * 3 + bonus;
  }

  for (const [pool, size, height, poolVariants] of roomPools) {
    for (const variant of poolVariants) {
      variants.push(createVariant(pool, variant.name, size, height, selectionWeight(pool, variant), (structure, center) => {
        decorateStandardArchitecture(structure, center, pool);
        variant.decorate(structure, center, pool);
        if (pool === "middle_side_room" && SIDE_VAMPIRE_POSITIONS.has(variant.name)) {
          const [x, y, z] = SIDE_VAMPIRE_POSITIONS.get(variant.name);
          structure.addEntity("minere:vampire", x + 0.5, y, z + 0.5, { yaw: x < center ? -90 : 90 });
        }
        if (pool === "upper_entry") {
          decorateEntranceGuards(structure, center);
        }
      }));
    }
  }

  variants.push(
    createVariant("middle_encounter", "soul_stomp", 9, 9, 6, decorateEncounterSpawner("minere:soul_stomp")),
    createVariant("middle_encounter", "demon_skull", 9, 9, 6, decorateEncounterSpawner("minere:demon_skull")),
    createVariant("middle_encounter", "corrupted_golem", 9, 9, 6, decorateCorruptedGolem),
    createVariant("middle_encounter", "caged_golem", 9, 9, 4, decorateCagedGolem),
    createVariant("middle_encounter", "lava_pit", 9, 9, 6, decorateLavaPit),
  );

  for (const [name, decorate] of [
    ["vampire_crypt", decorateVampireCrypt],
    ["nether_portal", decoratePortalRoom],
    ["ghost_room", decorateGhostRoom],
    ["vampire_sanctum", decorateVampireSanctum],
    ["demon_hall", decorateDemonHall],
    ["netherzord_forge", decorateNetherzordForge],
  ]) {
    variants.push(createVariant("bottom_chamber", name, 17, 10, 2, (structure, center) => {
      decorateBottomArchitecture(structure, center, RED_CHAMBERS.has(name));
      decorate(structure, center);
    }));
  }

  return variants;
}
