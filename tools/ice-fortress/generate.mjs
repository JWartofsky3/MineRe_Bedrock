import { COMMON_LOOT_TABLE, placeTreasureChest } from "./chests.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";
import assert from "node:assert/strict";
import { buildSpiral } from "./spiral.mjs";
import { buildFlood } from "./flood.mjs";
import { buildPassages } from "./passages.mjs";
import { addAccents } from "./accents.mjs";
import { buildEncounters } from "./encounters.mjs";
import { buildTreasureRooms } from "./treasure-rooms.mjs";
import { buildTreasury } from "./treasury.mjs";
import { buildTombs } from "./tombs.mjs";
import { buildStairways, lowerEntry } from "./stairways.mjs";
import { addIcePools } from "./ice-pools.mjs";
import { crown } from "./battlements.mjs";
import { buildHideout } from "./hideout.mjs";
import { buildVertical } from "./vertical.mjs";
import { buildGate } from "./gate.mjs";
import { addLedges } from "./ledges.mjs";
import { shapeRoom, decorate } from "./details.mjs";
import { Structure, nbt } from "../wither-pyramid/structure.mjs";

const pack = fileURLToPath(new URL("../../MineRe_BP/", import.meta.url));
const id = "minere:ice_fortress";
const snow = "snow_bricks";
const ice = "packed_ice_bricks";

const pieces = new Map();

function json(path, type, identifier, data) {
  const file = pack + "worldgen/" + path + ".json";
  mkdirSync(dirname(file), { recursive: true });
  const content = { format_version: "1.26.70", ["minecraft:" + type]: { description: { identifier }, ...data } };
  writeFileSync(file, JSON.stringify(content, null, 2) + "\n");
}

function room(name, width, height, length, wall = snow, floor = "packed_ice") {
  const s = new Structure(width, height, length);
  pieces.set(name, s);
  s.fill(0, 0, 0, width - 1, height - 1, length - 1, wall);
  s.fill(1, 1, 1, width - 2, height - 2, length - 2, "air");
  s.fill(1, 0, 1, width - 2, 0, length - 2, floor);
  shapeRoom(s, wall);
  return s;
}

// Door coordinates are measured along the wall. Connectors sit in the threshold.
function door(s, side, offset, pool, incoming = false, y = 0, floor = "packed_ice") {
  const [w, , d] = s.size;
  const x = side === "east" ? w - 1 : side === "west" ? 0 : offset;
  const z = side === "south" ? d - 1 : side === "north" ? 0 : offset;
  const dx = Number(x !== 0 && x !== w - 1);
  const dz = 1 - dx;
  s.fill(x - dx, y + 1, z - dz, x + dx, y + 4, z + dz, "air");
  const target = id + "/" + pool;
  s.setJigsaw(x, y, z, {
    facing: side,
    finalBlock: floor,
    name: incoming ? target : "minecraft:empty",
    target: incoming ? "minecraft:empty" : target,
    pool: incoming ? "minecraft:empty" : target,
  });
}

function supplyChest(s, x, z, facing) {
  s.setChest(x, 1, z, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": facing });
}

// Structure tags survive placement and seed the marker's dynamic properties.
function encounter(piece, target, x, z, radius, effects, { spawnEvent, gate = false } = {}) {
  piece.addEntity("minere:proximity_placeholder", x, 1, z, { useSpawnDefaults: true });
  piece.entities.at(-1).Tags = nbt.list("string", [
    "minere:target=" + target,
    "minere:radius=" + radius,
    "minere:effects=" + effects,
    ...(spawnEvent ? ["minere:spawn_event=" + spawnEvent] : []),
    ...(gate ? ["minere:glacier_gate"] : []),
  ]);
}

const eastStep = { weirdo_direction: 0, upside_down_bit: false };
for (const variant of ["open", "pillars", "stairs"]) {
  const grand = room("grand_" + variant, 21, 16, 21);
  grand.setJigsaw(10, 0, 10, { facing: "down", name: id + "_start", finalBlock: "packed_ice" });
  door(grand, "north", 10, "palace");
  door(grand, "south", 10, "junction");
  door(grand, "west", 10, "freeze");
  door(grand, "east", 10, "gallery", false, 8);
  // Two flights with a suspended landing leave the south doorway and
  // its entire three-wide approach open underneath the crossing.
  for (let i = 1; i <= 4; i++) {
    grand.fill(3 + i, 1, 15, 3 + i, i, 17, ice);
    grand.fill(11 + i, 4, 15, 11 + i, 4 + i, 17, ice);
    grand.fill(3 + i, i, 15, 3 + i, i, 17, "packed_ice_brick_stairs", eastStep);
    grand.fill(11 + i, 4 + i, 15, 11 + i, 4 + i, 17, "packed_ice_brick_stairs", eastStep);
  }
  grand.fill(8, 4, 15, 11, 4, 17, ice);
  grand.fill(16, 8, 15, 18, 8, 17, ice);
  grand.fill(16, 8, 9, 19, 8, 15, ice);
  // Anchor the high walkway while leaving the three-wide south aisle open.
  for (const [x, z] of [
    [12, 16],
    [17, 16],
    [17, 12],
    [18, 9],
  ]) {
    grand.fill(x, 1, z, x, 7, z, ice);
    grand.set(x, 1, z, "chiseled_packed_ice");
    grand.set(x, 7, z, "blue_ice");
  }
  if (variant === "pillars") {
    for (const x of [4, 15]) {
      for (const z of [4, 12]) {
        grand.fill(x, 1, z, x + 1, 14, z + 1, "blue_ice");
      }
    }
  }
  if (variant === "stairs") {
    for (let i = 1; i <= 8; i++) {
      grand.fill(2 + i, 1, 5, 2 + i, i, 6, ice);
      grand.fill(2 + i, i, 5, 2 + i, i, 6, "packed_ice_brick_stairs", eastStep);
    }
    grand.fill(11, 8, 5, 12, 8, 6, ice);
    grand.fill(13, 8, 5, 18, 8, 9, ice);
  }

  // The entire flooded network rotates with the junction, including its elbows.
  for (const mirrored of [false, true]) {
    const cross = room("junction_" + variant + (mirrored ? "_mirror" : ""), 13, 8, 13);
    door(cross, "north", 6, "junction", true);
    door(cross, "south", 6, "entry");
    door(cross, "west", mirrored ? 6 : 7, mirrored ? "flood_mirror" : "outpost");
    door(cross, "east", mirrored ? 7 : 6, mirrored ? "outpost" : "flood");
    if (variant === "pillars") {
      cross.fill(5, 1, 5, 7, 6, 7, "blue_ice");
    } else if (variant === "stairs") {
      for (const x of [3, 9]) {
        for (const z of [3, 9]) {
          cross.fill(x, 1, z, x, 4, z, "packed_ice");
        }
      }
    }
  }
}

for (const variant of ["open", "pillars", "stairs", "stray", "frostbite", "archers", "barrow"]) {
  // End chambers share one socket; through rooms preserve the vault route.
  const terminal = variant === "stray" || variant === "frostbite";
  const archer = variant === "stray" || variant === "archers";
  const frostbite = variant === "frostbite" || variant === "barrow";
  const freeze = room("freeze_" + variant, 15, terminal ? 11 : 9, 15);
  door(freeze, "east", 7, terminal ? "outpost" : "freeze", true);
  if (!terminal) {
    door(freeze, "west", 7, "west_guard");
  }
  if (variant === "pillars") {
    for (const z of [4, 10]) {
      freeze.fill(1, 1, z, 5, 5, z, ice);
    }
  } else if (variant === "stairs") {
    freeze.fill(4, 1, 4, 8, 1, 10, "packed_ice");
    freeze.fill(5, 2, 5, 7, 2, 9, "packed_ice");
  }
  if (archer) {
    freeze.fill(5, 1, 5, 9, 1, 9, snow);
    freeze.setSpawner(7, 2, 7, "minecraft:stray");
    for (const [x, z, length] of [
      [3, 5, 4],
      [4, 10, 3],
      [6, 3, 2],
      [9, 11, 5],
      [11, 4, 3],
      [12, 9, 4],
    ]) {
      const roof = freeze.size[1] - 1;
      freeze.fill(x, roof - length, z, x, roof - 1, z, "iron_chain", { pillar_axis: "y" });
    }
  } else if (frostbite) {
    for (const z of [4, 10]) {
      freeze.fill(4, 1, z, 10, 1, z + 1, ice);
      freeze.fill(5, 2, z, 9, 2, z, "blue_ice");
    }
    freeze.setSpawner(7, 1, 7, "minecraft:frostbite");
  } else {
    freeze.setSpawner(variant === "pillars" ? 3 : 6, variant === "stairs" ? 3 : 1, 7, "minere:freeze");
  }
  supplyChest(freeze, 3, 2, "east");
}

const entry = room("entry", 9, 14, 13);
lowerEntry(entry, door);

for (const mob of ["minere:dire_wolf", "minere:yeti"]) {
  const den = room(mob.split(":")[1], 15, 11, 15, snow, "snow");
  door(den, "east", 7, "outpost", true);
  for (const x of [1, 11]) {
    for (const z of [1, 9]) {
      den.fill(x, 1, z, x + 2, 1, z + 2, "snow");
      den.fill(x + 1, 2, z + 1, x + 1, 4, z + 1, "packed_ice");
    }
  }
  // Keep a firm route from the door to the cache and both spawn sites.
  den.fill(3, 0, 3, 6, 0, 4, "powder_snow");
  den.fill(7, 0, 8, 11, 0, 9, "powder_snow");
  den.fill(4, 1, 3, 5, 1, 3, "powder_snow");
  den.fill(8, 1, 9, 10, 1, 9, "powder_snow");
  for (const [x, z] of [
    [5.5, 6.5],
    [9.5, 4.5],
  ]) {
    if (mob === "minere:dire_wolf") {
      encounter(den, mob, x, z, 10, true, { spawnEvent: "minere:spawn_snowy" });
    } else {
      den.addEntity(mob, x, 1, z, { useSpawnDefaults: true });
    }
  }
  supplyChest(den, 2, 6, "east");
}

const palace = room("palace", 13, 13, 21, ice);
door(palace, "south", 6, "palace", true);
door(palace, "north", 6, "ascent");
buildStairways(room, door);
door(palace, "east", 10, "east_guard");
buildTombs(room, door);
// The junction, palace, crypt and outer turns roll the same terminal pool.
door(palace, "west", 13, "outpost");
for (const x of [2, 9]) {
  for (const z of x === 2 ? [3, 9, 15] : [3, 7, 16]) {
    palace.fill(x, 1, z, x + 1, 11, z + 1, "blue_ice");
    palace.fill(x, 1, z, x + 1, 1, z + 1, ice);
  }
}
palace.fill(5, 0, 1, 7, 0, 19, "blue_ice");
const arena = room("arena", 31, 18, 31, ice);
door(arena, "south", 15, "arena", true);
door(arena, "north", 15, "tower_turn");
// The two northern wings split beyond the boss gate. Leave enough width
// for the hideout's flanks to clear the arena and the tower's high bridge.
const bend = room("tower_turn", 35, 11, 21, ice);
door(bend, "south", 17, "tower_turn", true);
door(bend, "east", 6, "snow_tower");
door(bend, "west", 6, "hideout");
bend.fill(16, 0, 5, 18, 0, 19, "blue_ice");
bend.fill(1, 0, 5, 33, 0, 7, "blue_ice");
// Ribbed arcades transition from ice to the dark wood of the hideout.
for (const x of [4, 10, 14, 20, 24, 30]) {
  const frame = x < 14 ? "spruce_log" : "chiseled_packed_ice";
  for (const z of [3, 9]) {
    bend.fill(x, 1, z, x, 9, z, frame);
    bend.set(x, 1, z, "blue_ice");
    bend.set(x, 6, z, ice);
  }
  bend.fill(x, 7, 4, x, 9, 8, ice);
  for (const z of [4, 8]) {
    bend.fill(x, 5, z, x, 6, z, ice);
  }
}
for (const x of [6, 25]) {
  bend.fill(x, 1, 14, x + 3, 1, 16, "snow");
  bend.fill(x + 1, 2, 15, x + 2, 4, 15, "blue_ice");
}
const hideoutPools = buildHideout(room, door, encounter);
buildVertical(room, door, encounter);
for (const x of [5, 23]) {
  for (const z of [5, 23]) {
    arena.fill(x, 1, z, x + 2, 16, z + 2, "blue_ice");
  }
}
// The gate is 13 blocks from the marker. Trigger only once the player is inside.
buildGate(arena);
encounter(arena, "minere:glacier", 15.5, 15.5, 11, false, { gate: true });
placeTreasureChest(arena, 9, 1, 2);

const gallery = room("gallery", 21, 15, 11);
door(gallery, "west", 5, "gallery", true, 8);
// Leave a full three-wide approach from the west door. The return stairs
// ascend west and meet a solid landing before the brittle span.
gallery.fill(1, 8, 4, 19, 8, 8, snow);
gallery.fill(9, 8, 4, 14, 8, 8, "brittle_ice", { age: 0 });
// Recess the catch pool so water cannot spread across the return path.
gallery.fill(1, 1, 1, 19, 2, 9, "packed_ice");
gallery.fill(8, 1, 4, 15, 2, 8, "water");
gallery.fill(2, 8, 2, 3, 8, 3, snow);
for (let i = 3; i <= 8; i++) {
  gallery.fill(12 - i, 1, 2, 12 - i, i, 3, ice);
  gallery.fill(12 - i, i, 2, 12 - i, i, 3, "packed_ice_brick_stairs", { weirdo_direction: 1, upside_down_bit: false });
}
gallery.setChest(18, 3, 5, COMMON_LOOT_TABLE, { "minecraft:cardinal_direction": "west" });

const reefPools = buildFlood(room, door);
const passagePools = buildPassages(room, door, entry, encounter);
buildEncounters(room, door, encounter, gallery);
buildTreasury(room, door);
buildTreasureRooms(room, door, pieces);
buildSpiral(room, door, pieces.get("grotto"));
for (const [name, piece] of pieces) {
  // Broken ends preserve the cave's own ceiling and walls.
  if (!name.startsWith("breach_")) {
    if (name !== "snow_tower" && !name.startsWith("hideout")) {
      decorate(name, piece);
    }
    addAccents(name, piece);
    addLedges(name, piece);
  }
}

addIcePools(pieces);

const pools = {
  ...passagePools,
  ...hideoutPools,
  grand: ["grand_open", "grand_pillars", "grand_stairs"],
  junction: [
    "junction_open",
    "junction_pillars",
    "junction_stairs",
    "junction_open_mirror",
    "junction_pillars_mirror",
    "junction_stairs_mirror",
  ],
  freeze: ["freeze_open", "freeze_pillars", "freeze_stairs", "freeze_archers", "freeze_barrow"],
  outpost: ["freeze_stray", "freeze_frostbite", "dire_wolf", "yeti"],
  snow_trap: ["snow_trap"],
  crypt: ["crypt", "crypt_reverse"],

  grotto: ["grotto"],
  treasury: ["treasury"],
  mint: ["mint"],
  chain_vault: ["chain_vault"],
  reliquary: ["reliquary"],
  entry: ["entry"],
  palace: ["palace"],
  ascent: ["ascent"],
  east_guard: ["tombs", "skull_hall"],
  west_guard: ["skull_vault", "ghost_hall"],
  tower_turn: ["tower_turn"],
  snow_tower: ["snow_tower"],
  high_den: ["high_den"],
  arena: ["arena"],
  gallery: ["gallery"],
  flood: ["flood"],
  flood_mirror: ["flood_mirror"],
  ...reefPools,
  spiral: ["spiral"],
  landing: ["lookout", "ice_cache", "chain_roost", "frostbite_roost"],
};
for (const [pool, names] of Object.entries(pools)) {
  const elements = names.map((name) => {
    const piece = pieces.get(name);
    // Side corridors vary in length while retaining the same entrance profile.
    if (pool === "side_hall") {
      assert.deepEqual(piece.size.slice(0, 2), [9, 9]);
    } else {
      assert.deepEqual(piece.size, pieces.get(names[0]).size);
    }
    assert(
      [...piece.blockEntities.values()].some(
        (block) => block.name === (pool === "grand" ? id + "_start" : id + "/" + pool),
      ),
    );
    return {
      element: {
        element_type: "minecraft:single_pool_element",
        location: "minere/ice_fortress/" + name,
        projection: "rigid",
        processors: id + "_floor",
      },
      weight: 1,
    };
  });
  json("template_pools/ice_fortress/" + pool, "template_pool", id + "/" + pool, { elements });
}
// Bedrock evaluates these matches at placement time. Restrict substitutions
// to full solids so water, connectors and hanging blocks retain their states.
const variation = [
  ["snow_bricks", "snow", 0.11],
  ["packed_ice_bricks", "packed_ice", 0.09],
  ["packed_ice", "blue_ice", 0.13],
  ["prismarine", "prismarine_bricks", 0.22],
  ["dark_prismarine", "prismarine", 0.08],
];
const rules = variation.map(([input, output, probability]) => ({
  input_predicate: { predicate_type: "minecraft:random_block_match", block: "minecraft:" + input, probability },
  output_state: { name: "minecraft:" + output },
}));
json("processors/ice_fortress_floor", "processor_list", id + "_floor", {
  processors: [{ processor_type: "minecraft:rule", rules }],
});
json("structures/ice_fortress", "jigsaw", id, {
  biome_filters: [{ test: "has_biome_tag", value: "ice_caves" }],
  step: "underground_structures",
  terrain_adaptation: "none",
  start_pool: id + "/grand",
  start_jigsaw_name: id + "_start",
  start_height: { type: "constant", value: { absolute: 16 } },
  max_depth: 8,
  max_distance_from_center: { horizontal: 120, vertical: 52 },
});
json("structure_sets/ice_fortress", "structure_set", id, {
  // Keep starts 1,024 blocks apart. Bedrock requires spacing > 2 * separation.
  placement: { type: "minecraft:random_spread", salt: 39407122, separation: 64, spacing: 129, spread_type: "linear" },
  structures: [{ structure: id, weight: 1 }],
});
mkdirSync(pack + "structures/minere/ice_fortress", { recursive: true });
for (const [name, piece] of pieces) {
  crown(name, piece).write(pack + "structures/minere/ice_fortress/" + name + ".mcstructure");
}
