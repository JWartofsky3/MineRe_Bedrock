import { validateChests } from "../structure-helpers/chests.mjs";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildMainPieces } from "./geometry.mjs";
import { buildRoomVariants } from "./rooms.mjs";
import { buildSecretVariants } from "./secret.mjs";
import { addPottery } from "./pottery.mjs";

const packDirectory = fileURLToPath(new URL("../../MineRe_BP/", import.meta.url));
const structureName = "wither_pyramid_v2";
const structureId = `minere:${structureName}`;
const weatheringId = `${structureId}_weathering`;
const structureDirectory = join(packDirectory, "structures", "minere", structureName);
const poolDirectory = join(packDirectory, "worldgen", "template_pools", structureName);
const formatVersion = "1.26.70";

const pieces = buildMainPieces();
const rooms = [...buildRoomVariants(), ...buildSecretVariants()];
addPottery(rooms);
const pools = new Map();
const tileWidth = pieces[0].structure.size[0];
const halfTile = Math.floor(tileWidth / 2);

function pieceAt(tileX, tileZ) {
  const piece = pieces.find((piece) => piece.tileX === tileX && piece.tileZ === tileZ);
  assert(piece, `Missing main piece at ${tileX}, ${tileZ}`);
  return piece;
}

function pieceContaining(x, z) {
  return pieceAt(Math.floor((x + halfTile) / tileWidth), Math.floor((z + halfTile) / tileWidth));
}

function blockStateString(block) {
  const states = Object.entries(block.states ?? {});
  if (states.length === 0) {
    return block.name;
  }
  const stateList = states.map(([key, value]) => `${JSON.stringify(key)}=${JSON.stringify(value)}`).join(",");
  return `${block.name}[${stateList}]`;
}

function placeConnector(piece, x, y, z, configuration) {
  const block = piece.structure.get(x, y, z);
  assert(block && block.name !== "minecraft:air" && block.name !== "minecraft:jigsaw", `Connector must replace a solid block in ${piece.id} at ${x}, ${y}, ${z}`);
  piece.structure.setJigsaw(x, y, z, {
    name: "minecraft:empty",
    target: "minecraft:empty",
    pool: "minecraft:empty",
    finalBlock: blockStateString(block),
    ...configuration,
  });
}

function connectMainPieces(parent, child) {
  const dx = child.tileX - parent.tileX;
  const dz = child.tileZ - parent.tileZ;
  assert(Math.abs(dx) + Math.abs(dz) === 1, "Main pieces must share an edge");

  const facing = dx === 1 ? "east" : dx === -1 ? "west" : dz === 1 ? "south" : "north";
  const opposite = { east: "west", west: "east", south: "north", north: "south" }[facing];
  const target = `${structureId}/${child.id}_connector`;
  const parentX = halfTile + halfTile * dx;
  const parentZ = halfTile + halfTile * dz;
  const childX = halfTile - halfTile * dx;
  const childZ = halfTile - halfTile * dz;

  placeConnector(parent, parentX, 54, parentZ, {
    facing,
    name: `${structureId}/${parent.id}_to_${child.id}`,
    pool: `${structureId}/${child.id}`,
    target,
  });
  placeConnector(child, childX, 54, childZ, { facing: opposite, name: target });
}

function addRoomSocket(pool, x, y, z, width, height) {
  const piece = pieceContaining(x, z);
  const localX = x - (piece.tileX * tileWidth - halfTile);
  const localZ = z - (piece.tileZ * tileWidth - halfTile);
  const radius = (width - 1) / 2;
  assert(localX >= radius && localX <= tileWidth - 1 - radius && localZ >= radius && localZ <= tileWidth - 1 - radius,
    `The ${pool} room at ${x}, ${z} crosses its parent piece boundary`);

  // The connector's neighbor is inside the parent bounding box. The room
  // template adds furnishings to this reserved volume without replacing walls.
  for (let roomY = y + 1; roomY <= y + height; roomY++) {
    for (let roomX = localX - radius; roomX <= localX + radius; roomX++) {
      for (let roomZ = localZ - radius; roomZ <= localZ + radius; roomZ++) {
        const block = piece.structure.get(roomX, roomY, roomZ);
        assert(block?.name === "minecraft:air", `${pool} has an obstructed interior at ${x + roomX - localX}, ${roomY}, ${z + roomZ - localZ}: ${block?.name ?? "structure void"}`);
      }
    }
  }

  placeConnector(piece, localX, y, localZ, {
    facing: "up",
    name: `${structureId}/socket_${x}_${y}_${z}`,
    pool: `${structureId}/${pool}`,
    target: `${structureId}/${pool}`,
  });
}

function addToPool(pool, id, weight) {
  if (!pools.has(pool)) {
    pools.set(pool, []);
  }
  pools.get(pool).push({
    element: {
      element_type: "minecraft:single_pool_element",
      location: `minere/${structureName}/${id}`,
      projection: "rigid",
      processors: weatheringId,
    },
    weight,
  });
}

function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

assert.equal(pieces.length, 9, "The pyramid requires nine fixed pieces");
const core = pieceAt(0, 0);
const startName = `${structureId}_start`;
// Keep the Nether placement height relative to the top course.
const roofY = 110;
const startY = 43;
const startHeight = roofY - (core.structure.size[1] - 1 - startY);
placeConnector(core, halfTile, startY, halfTile, { facing: "up", name: startName });

// The fixed pieces form a tree. Each outward pool has exactly one possible
// template; the surrounding physical hallways can still form a loop.
for (const [tileX, tileZ] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
  connectMainPieces(core, pieceAt(tileX, tileZ));
}
for (const tileZ of [-1, 1]) {
  for (const tileX of [-1, 1]) {
    connectMainPieces(pieceAt(0, tileZ), pieceAt(tileX, tileZ));
  }
}

for (const z of [-31, 31]) {
  for (const x of [-31, 0, 31]) {
    addRoomSocket(x === 0 ? "upper_entry" : "upper_room", x, 43, z, 13, 7);
  }
}
for (const x of [-31, 31]) {
  for (const z of [-11, 11]) {
    addRoomSocket("upper_side_room", x, 43, z, 9, 7);
  }
}
for (const x of [-24, -12, 12, 24]) {
  for (const z of [-24, 24]) {
    addRoomSocket(Math.abs(x) === 12 ? "middle_side_room" : "middle_room", x, 31, z, 9, 8);
  }
}
for (const x of [-13, 13]) {
  for (const z of [-31, 31]) {
    addRoomSocket("upper_side_room", x, 43, z, 9, 7);
  }
}
addRoomSocket("secret_room", 0, 8, 0, 11, 8);
addRoomSocket("middle_encounter", 0, 31, 0, 9, 9);
addRoomSocket("bottom_chamber", 0, 19, 0, 17, 10);

const roomPoolSizes = new Map([
  ["upper_room", [13, 7, 13]],
  ["upper_entry", [13, 7, 13]],
  ["upper_side_room", [9, 7, 9]],
  ["middle_room", [9, 8, 9]],
  ["middle_side_room", [9, 8, 9]],
  ["middle_encounter", [9, 9, 9]],
  ["bottom_chamber", [17, 10, 17]],
  ["secret_room", [11, 8, 11]],
]);
const writtenIds = new Set();
for (const piece of pieces) {
  assert.deepEqual(piece.structure.size, [37, 56, 37], `Invalid dimensions for ${piece.id}`);
  addToPool(piece.id, piece.id, 1);
  assert(!writtenIds.has(piece.id), `Duplicate structure ${piece.id}`);
  writtenIds.add(piece.id);
}

for (const room of rooms) {
  assert(!writtenIds.has(room.id), `Duplicate structure ${room.id}`);
  writtenIds.add(room.id);
  const size = roomPoolSizes.get(room.pool);
  assert(size, `Unknown room pool ${room.pool}`);
  assert.deepEqual(room.structure.size, size, `Invalid dimensions for ${room.id}`);
  assert(Number.isInteger(room.weight) && room.weight > 0, `Invalid room weight in ${room.id}`);
  const connector = room.structure.get((size[0] - 1) / 2, 0, (size[2] - 1) / 2);
  assert.equal(connector?.name, "minecraft:jigsaw", `Room ${room.id} is missing its connector`);
  assert.equal(connector.blockEntity?.name, `${structureId}/${room.pool}`, `Room ${room.id} has the wrong connector name`);
  assert.equal(connector.states.facing_direction, 0, `Room ${room.id} has an incorrectly oriented connector`);
  assert.equal(connector.states.rotation, 0, `Room ${room.id} has an incorrectly rotated connector`);
  // Preserve lid-only validation for legacy rooms with recessed chests.
  validateChests(room.id, room.structure, { checkFront: false });
  addToPool(room.pool, room.id, room.weight);
}
for (const pool of roomPoolSizes.keys()) {
  assert(pools.has(pool), `Missing room variants for ${pool}`);
}

// Write only after the complete geometry and every room connector have passed
// validation.
for (const { id, structure } of [...pieces, ...rooms]) {
  structure.write(join(structureDirectory, `${id}.mcstructure`));
}

for (const [pool, elements] of pools) {
  writeJson(join(poolDirectory, `${pool}.json`), {
    format_version: formatVersion,
    "minecraft:template_pool": {
      description: { identifier: `${structureId}/${pool}` },
      elements,
    },
  });
}

// Match solid masonry only. Randomization is handled by Bedrock on placement,
// leaving the ritual, spawners, air spaces and lava containment intact.
const weatheringRules = [
  ["minecraft:nether_brick", "minecraft:cracked_nether_bricks", 0.16],
  ["minecraft:blackstone", "minecraft:gilded_blackstone", 0.025],
  ["minecraft:blackstone", "minecraft:chiseled_polished_blackstone", 0.035],
  ["minecraft:blackstone", "minecraft:polished_blackstone", 0.16],
  ["minecraft:blackstone", "minecraft:polished_blackstone_bricks", 0.2],
  ["minecraft:polished_blackstone_bricks", "minere:runic_blackstone_bricks", 0.15],
  ["minecraft:polished_blackstone_bricks", "minecraft:chiseled_polished_blackstone", 0.035],
  ["minecraft:polished_blackstone_bricks", "minecraft:cracked_polished_blackstone_bricks", 0.2],
  ["minecraft:polished_blackstone", "minere:runic_blackstone", 0.18],
  ["minecraft:polished_blackstone", "minecraft:cracked_polished_blackstone_bricks", 0.12],
  ["minecraft:polished_blackstone", "minecraft:polished_blackstone_bricks", 0.16],
  // Apply last so new blackstone stays intact. Conditional rolls use the remaining share.
  ["minecraft:stone", "minecraft:lava", 0.05],
  ["minecraft:stone", "minecraft:magma", 0.10 / 0.95],
  ["minecraft:stone", "minecraft:blackstone", 0.10 / 0.85],
  ["minecraft:stone", "minecraft:obsidian", 1],
];

writeJson(join(packDirectory, "worldgen", "processors", `${structureName}_weathering.json`), {
  format_version: formatVersion,
  "minecraft:processor_list": {
    description: { identifier: weatheringId },
    processors: [{
      processor_type: "minecraft:rule",
      rules: weatheringRules.map(([block, name, probability]) => ({
        input_predicate: {
          predicate_type: "minecraft:random_block_match",
          block,
          probability,
        },
        output_state: { name },
      })),
    }],
  },
});

writeJson(join(packDirectory, "worldgen", "structures", `${structureName}.json`), {
  format_version: formatVersion,
  "minecraft:jigsaw": {
    description: { identifier: structureId },
    biome_filters: [{
      any_of: [
        { test: "has_biome_tag", value: "nether_wastes" },
        { test: "has_biome_tag", value: "soulsand_valley" },
      ],
    }],
    step: "underground_structures",
    terrain_adaptation: "none",
    start_pool: `${structureId}/${core.id}`,
    start_jigsaw_name: startName,
    start_height: { type: "constant", value: { absolute: startHeight } },
    max_depth: 6,
    max_distance_from_center: { horizontal: 96, vertical: 64 },
  },
});

// Bedrock fortresses average one per three 30-by-30-chunk regions, or
// roughly one per 52-by-52-chunk region.
writeJson(join(packDirectory, "worldgen", "structure_sets", `${structureName}.json`), {
  format_version: formatVersion,
  "minecraft:structure_set": {
    description: { identifier: structureId },
    placement: {
      type: "minecraft:random_spread",
      salt: 78419362,
      separation: 16,
      spacing: 52,
      spread_type: "linear",
    },
    structures: [{ structure: structureId, weight: 1 }],
  },
});

console.log(`Generated ${pieces.length} main pieces, ${rooms.length} room templates and ${pools.size} template pools for ${structureId}.`);
