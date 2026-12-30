import { validateChests } from "../structure-helpers/chests.mjs";
import { addSummit, createSummitPool } from "./summit.mjs";
import { addPerimeter } from "./perimeter.mjs";
import { createRoomPools } from "./variants.mjs";
import { buildArena } from "./arena.mjs";
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Structure } from "../wither-pyramid/structure.mjs";
import { addTraps } from "./traps.mjs";
import { addMobs } from "./mobs.mjs";
import { addUpper } from "./upper.mjs";
import { addLower } from "./lower.mjs";
import { addTrials } from "./trials.mjs";
import { addCourts } from "./courts.mjs";
import { addRoyal } from "./royal.mjs";
import { addGallery, centerpieces, sockets } from "./gallery.mjs";

const pack = fileURLToPath(new URL("../../MineRe_BP/", import.meta.url));
const floors = JSON.parse(
  readFileSync(new URL("layout.json", import.meta.url), "utf8").replace(
    /^\uFEFF/,
    "",
  ),
);

const id = "minere:desert_pyramid";
const out = join(pack, "structures/minere/desert_pyramid");
const stone = "sandstone",
  cut = "cut_sandstone",
  trim = "orange_terracotta",
  lapis = "blue_terracotta",
  air = "air";
const world = new Structure(121, 61, 121);
function set(x, y, z, b, s) {
  world.set(x + 60, y, z + 60, b, s);
}
function get(x, y, z) {
  return world.get(x + 60, y, z + 60)?.name.replace(/^minecraft:/, "");
}
function box(x, y, z, w, h, d, b) {
  world.fill(
    x + 60 - (w >> 1),
    y,
    z + 60 - (d >> 1),
    x + 60 + (w >> 1),
    y + h - 1,
    z + 60 + (d >> 1),
    b,
  );
}
function area(x, z, w, d, callback) {
  for (let a = x - (w >> 1); a <= x + (w >> 1); a++) {
    for (let b = z - (d >> 1); b <= z + (d >> 1); b++) {
      callback(a, b);
    }
  }
}
// Leave the terrain outside the stepped shell untouched.
for (let y = 0; y <= 60; y++) {
  const r = 60 - y;
  box(0, y, 0, 2 * r + 1, 1, 2 * r + 1, stone);
}
const passageways = new Set();
for (const { y, rooms, stairs, paths } of floors) {
  for (const points of paths) {
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [a, b] = points[j];
      assert(x === a || z === b);
      for (let u = Math.min(x, a); u <= Math.max(x, a); u++) {
        for (let v = Math.min(z, b); v <= Math.max(z, b); v++) {
          area(u, v, 3, 3, (x, z) => {
            passageways.add(world.index(x + 60, y, z + 60));
          });
          box(u, y, v, 3, 4, 3, air);
          box(u, y - 1, v, 3, 1, 3, cut);
        }
      }
    }
  }
  for (const [x, z, w, d] of rooms) {
    box(x, y, z, w, 5, d, air);
    area(x, z, w, d, (a, b) => {
      const dx = (w >> 1) - Math.abs(x - a),
        dz = (d >> 1) - Math.abs(z - b);
      const border = Math.min(dx, dz);
      set(a, y - 1, b, border === 1 ? trim : border === 0 ? cut : stone);
    });
  }
  for (const [x, z] of stairs) {
    box(x, y, z, 7, 5, 7, air);
  }
}
// Switchbacks rise from the south rim; the back landing joins both flights.
for (const floor of floors) {
  for (const [x, z, name] of floor.stairs) {
    if (!name.endsWith("↓")) {
      continue;
    }
    const below = floors[floors.indexOf(floor) + 1];
    assert(
      below.stairs.some(
        ([a, b, n]) => a === x && b === z && n === name.replace("↓", "↑"),
      ),
    );
    const y = below.y,
      half = (floor.y - y) / 2;
    if (half === 5) {
      box(x, y, z - 4, 7, 4, 1, air);
    }
    box(x, y, z, 7, 2 * half + 4, 7, air);
    box(x, y + 2 * half - 1, z, 7, 1, 7, cut);
    box(x, y, z + (half === 5 ? -1 : 0), 5, 2 * half, 5, air);
    box(x, y, z + 2, 5, 2 * half, 1, air);
    box(x, y, z + 2 - half, 5, half, 1, cut);
    for (let i = 0; i < half; i++) {
      for (let k = 1; k <= 2; k++) {
        box(x - k, y, z + 2 - i, 1, i + 1, 1, cut);
        box(x + k, y, z + 3 - half + i, 1, half + i + 1, 1, cut);
        const stair = { "minecraft:corner": "none", upside_down_bit: false };
        set(x - k, y + i, z + 2 - i, "sandstone_stairs", {
          ...stair,
          weirdo_direction: 3,
        });
        set(x + k, y + half + i, z + 3 - half + i, "sandstone_stairs", {
          ...stair,
          weirdo_direction: 2,
        });
      }
      box(x, y, z + 2 - i, 1, 2 * half, 1, i === 0 ? trim : stone);
    }
  }
}
// Open well and two-level tower with a walkable perimeter.
box(0, 22, 0, 9, 12, 5, air);
box(31, 4, -31, 9, 13, 9, air);
for (const [x, z] of [
  [0, 0],
  [31, -31],
]) {
  const y = x === 0 ? 22 : 4;
  box(x, y - 1, z, 7, 1, 3, lapis);
}
// The prison cells border the shaft, so keep their doorways at floor level.
function basinY(y, name) {
  return name === "R3" ? y - 1 : y;
}
for (const { y, hazards } of floors) {
  for (const [x, z, w, d, k] of hazards) {
    if (k === "L") {
      area(x, z, w, d, (a, b) => {
        set(a, y - 2, b, "lava", { liquid_depth: 0 });
        set(a, y - 1, b, air);
      });
    } else if (k.startsWith("H")) {
      const target = floors[floors.findIndex((f) => f.y === y) + 1];
      assert(
        target.hazards.some(
          ([a, b, , , n]) => a === x && b === z && n === "R" + k[1],
        ),
      );
      box(x, target.y, z, w, y - target.y, d, air);
      const level = basinY(target.y, "R" + k[1]);
      box(x, level, z, w + 2, 1, d + 2, cut);
      area(x, z, w, d, (a, b) => {
        set(a, level, b, "lava", { liquid_depth: 0 });
      });
    }
  }
}
const ladders = buildArena({ box, area, set, get });
// Cut the doorway directly into the slope. The last floor block is at Z 23.
box(0, 37, 23, 5, 1, 1, stone);
box(0, 38, 23, 5, 5, 15, air);
const context = { world, set, get, box, floors, area };
addTraps(context);
addUpper(context);
addLower(context);
addTrials({
  ...context,
  box(x, y, z, w, h, d, block) {
    area(x, z, w, d, (a, b) => {
      assert(
        !passageways.has(world.index(a + 60, y, b + 60)),
        "Trial platform obstructs a passage at " + [a, y, b],
      );
    });
    box(x, y, z, w, h, d, block);
  },
});
addCourts(context);
addRoyal(context);
addGallery(context);
const summitEntrance = addSummit(context);
const perimeterRooms = addPerimeter(context);

// Walk the built blocks with two blocks of headroom and at most a one-block jump.
const key = (x, y, z) => world.index(x + 60, y, z + 60);
const blocks = world.blocks;
const empty = world.palette.findIndex((p) => p.name === "minecraft:air");
const hot = world.palette.findIndex((p) => p.name === "minecraft:lava");
// Verify the most restrictive footprint, regardless of which altar is picked.
const reserved = new Set();
for (const [cx, y, cz] of sockets) {
  area(cx, cz, 3, 3, (x, z) => {
    for (let h = 0; h < 4; h++) {
      reserved.add(key(x, y + h, z));
    }
  });
}
function standing(x, y, z) {
  if (reserved.has(key(x, y, z))) {
    return false;
  }
  const i = key(x, y, z),
    base = blocks[i - 121];
  return (
    base >= 0 &&
    base !== hot &&
    base !== empty &&
    blocks[i] === empty &&
    blocks[i + 121] === empty
  );
}
const queue = [[0, 38, 23]],
  seen = new Set([key(...queue[0])]);
for (const [x, y, z] of queue) {
  for (const [a, b] of [
    [x + 1, z],
    [x - 1, z],
    [x, z - 1],
    [x, z + 1],
  ]) {
    for (const v of [y, y + 1, y - 1]) {
      if (!standing(a, v, b) || seen.has(key(a, v, b))) {
        continue;
      }
      if (
        (v > y && get(x, y + 2, z) !== air) ||
        (v < y && get(a, y + 2, b) !== air)
      ) {
        continue;
      }
      seen.add(key(a, v, b));
      queue.push([a, v, b]);
    }
  }
}
for (const { y, rooms, hazards } of floors) {
  for (const [x, z, w, d] of rooms) {
    let reachable = false;
    area(x, z, w, d, (a, b) => {
      reachable ||= seen.has(key(a, y, b));
      if (get(a, y - 1, b) === air) {
        assert(
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dx, dz]) => get(a + dx, y - 1, b + dz) === air),
          "Isolated floor hole at " + [a, y - 1, b],
        );
      }
    });
    assert(reachable, "Unreachable room " + [x, y, z]);
  }
  for (const [x, z, w, d, k] of hazards) {
    if (k.startsWith("R")) {
      const level = basinY(y, k);
      let accessible = false;
      area(x, z, w + 2, d + 2, (a, b) => {
        const rim = Math.abs(a - x) > w >> 1 || Math.abs(b - z) > d >> 1;
        assert.equal(get(a, level, b), rim ? cut : "lava", k);
        if (rim) {
          accessible ||= seen.has(key(a, level + 1, b));
        } else {
          assert.equal(get(a, level - 1, b), stone, k);
        }
      });
      assert(accessible, k);
    }
    if (k === "L") {
      area(x, z, w, d, (a, b) => {
        for (const [u, v, t] of [
          [a, y - 3, b],
          [a + 1, y - 2, b],
          [a - 1, y - 2, b],
          [a, y - 2, b + 1],
          [a, y - 2, b - 1],
        ]) {
          assert(
            get(u, v, t) && get(u, v, t) !== air,
            "Lava leak " + [u, v, t],
          );
        }
      });
    }
  }
}
assert(seen.has(key(5, 4, 5)));
for (const { x, z, dx, dz } of ladders) {
  assert(seen.has(key(x + dx, 4, z + dz)), "Inaccessible ladder " + [x, z]);
}
for (const { id, x, y, z } of world.blockEntities.values()) {
  if (
    id === "Chest" &&
    y === 12 &&
    get(x - 60, y, z - 60) === "trapped_chest"
  ) {
    assert(seen.has(key(x - 60, y, z - 59)), "Blocked approach to trap chest");
  }
  if (id === "Chest" && y === 5 && z < 40) {
    assert(seen.has(key(x - 60, y, z - 59)), "Inaccessible treasury chest");
  }
  if (id === "TrialSpawner") {
    // Platforms stand one block above the room floor. Leave an extra block
    // beyond Bedrock's four-block spawn radius for wide mobs such as stomps.
    const floor = y - 1;
    const cx = x - 60,
      cz = z - 60;
    area(cx, cz, 11, 11, (a, b) => {
      for (let h = floor; h >= floor - 2; h--) {
        assert.notEqual(get(a, h, b), "lava", "Lava near trial " + [cx, y, cz]);
      }
      assert.notEqual(
        get(a, floor - 1, b),
        air,
        "Drop near trial " + [cx, y, cz],
      );
    });
  }
  if (id === "TrialSpawner" || id === "Vault") {
    const reachable = [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ].some(([dx, dz]) => seen.has(key(x - 60 + dx, y, z - 60 + dz)));
    assert(reachable, "Inaccessible " + id + " at " + [x, y, z]);
  }
}
// Interactive faces, the two ladder ends and each step of the tower.
for (const [x, y, z] of [
  summitEntrance,
  ...perimeterRooms,
  [14, 30, 1],
  [12, 30, 22],
  [-37, 4, 25],
  [3, 22, -1],
  [3, 30, -3],
  [28, 11, -34],
  [28, 10, -31],
  [28, 9, -28],
  [31, 8, -28],
  [34, 7, -28],
  [34, 6, -31],
  [34, 5, -34],
  [31, 4, -34],
]) {
  assert(seen.has(key(x, y, z)), "Blocked room feature at " + [x, y, z]);
}
console.log(seen.size, "reachable standing positions");

// Split at ±20. The cross-shaped tree keeps the corners two links from the start.
const tiles = [];
for (const x of [-1, 0, 1]) {
  for (const z of [-1, 0, 1]) {
    const ox = x === -1 ? -60 : x === 0 ? -20 : 21,
      oz = z === -1 ? -60 : z === 0 ? -20 : 21;
    const part = new Structure(x ? 40 : 41, 61, z ? 40 : 41);
    part.palette = world.palette.slice();
    part.paletteIndices = new Map(world.paletteIndices);
    for (let a = 0; a < part.size[0]; a++) {
      for (let y = 0; y <= 60; y++) {
        const start = key(ox + a, y, oz);
        part.blocks.set(
          blocks.subarray(start, start + part.size[2]),
          part.index(a, y, 0),
        );
      }
    }
    tiles.push({ x, z, ox, oz, part, name: "main_" + (x + 1) + "_" + (z + 1) });
  }
}
function tile(x, z) {
  return tiles.find(
    (t) =>
      x >= t.ox &&
      x < t.ox + t.part.size[0] &&
      z >= t.oz &&
      z < t.oz + t.part.size[2],
  );
}
// The bulk block copy above omits block entities. Rebase them into their tiles.
for (const data of world.blockEntities.values()) {
  const { part, ox, oz } = tile(data.x - 60, data.z - 60);
  const x = data.x - 60 - ox,
    z = data.z - 60 - oz;
  part.blockEntities.set(part.index(x, data.y, z), { ...data, x, z });
}
const poolContext = { floors, tile, get, id, connector };
const roomPools = [
  ...createRoomPools(poolContext),
  createSummitPool(poolContext),
];
addMobs({
  tiles,
  floors,
  get,
  roomPools,
  reachable: (x, y, z) => seen.has(key(x, y, z)),
});
function connector(x, y, z, config) {
  const { part, ox, oz } = tile(x, z);
  const b = part.get(x - ox, y, z - oz);
  assert(b && !["minecraft:jigsaw", "minecraft:air"].includes(b.name));
  part.setJigsaw(x - ox, y, z - oz, { finalBlock: b.name, ...config });
}
// Project from the base so the height offset accounts for the entrance once.
const entranceFloor = floors[0].y - 1;
connector(0, 0, 0, { facing: "up", name: id + "/origin" });
for (const { x, z, name } of tiles) {
  if (!x && !z) {
    continue;
  }
  const a = x * 21,
    b = x ? z * 40 : z * 21;
  const target = id + "/" + name;
  connector(a - x, 1, b - (x ? 0 : z), {
    facing: x ? (x > 0 ? "east" : "west") : z > 0 ? "south" : "north",
    pool: target,
    target,
  });
  connector(a, 1, b, {
    facing: x ? (x > 0 ? "west" : "east") : z > 0 ? "north" : "south",
    name: target,
  });
}
// Only the altars vary. Each room also has permanent furnishings.
for (const [i, [x, y, z]] of sockets.entries()) {
  assert(tile(x - 1, z - 1) === tile(x + 1, z + 1));
  connector(x, y - 1, z, {
    facing: "up",
    name: id + "/slot_" + i,
    target: id + "/room",
    pool: id + "/room",
  });
}
function json(path, type, body) {
  const file = join(pack, "worldgen", path + ".json");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    JSON.stringify(
      { format_version: "1.26.70", ["minecraft:" + type]: body },
      null,
      2,
    ) + "\n",
  );
}
function writePool(pool, pieces) {
  const elements = pieces.map(({ name, part }) => {
    validateChests(name, part);
    part.write(join(out, name + ".mcstructure"));
    return {
      weight: 1,
      element: {
        element_type: "minecraft:single_pool_element",
        location: "minere/desert_pyramid/" + name,
        projection: "rigid",
      },
    };
  });
  json("template_pools/desert_pyramid/" + pool, "template_pool", {
    description: { identifier: id + "/" + pool },
    elements,
  });
}
for (const tile of tiles) {
  writePool(tile.name, [tile]);
}
writePool("room", centerpieces(id));
for (const pool of roomPools) {
  writePool(pool.name, pool.pieces);
}
json("structures/desert_pyramid", "jigsaw", {
  description: { identifier: id },
  biome_filters: [
    {
      all_of: [
        { test: "has_biome_tag", value: "desert" },
        {
          none_of: [
            { test: "has_biome_tag", value: "ocean" },
            { test: "has_biome_tag", value: "river" },
          ],
        },
      ],
    },
  ],
  step: "surface_structures",
  terrain_adaptation: "none",
  start_pool: id + "/main_1_1",
  start_jigsaw_name: id + "/origin",
  heightmap_projection: "world_surface",
  start_height: { type: "constant", value: { absolute: -entranceFloor } },
  max_depth: 6,
  max_distance_from_center: { horizontal: 96, vertical: 64 },
});
json("structure_sets/desert_pyramid", "structure_set", {
  description: { identifier: id },
  placement: {
    type: "minecraft:random_spread",
    salt: 32845671,
    separation: 16,
    spacing: 52,
    spread_type: "linear",
  },
  structures: [{ structure: id, weight: 1 }],
});
// Optional offline cutaways, outside the behavior pack.
if (process.argv[2]) {
  // Attach the common floor for cutaways only. In game it stays in the parent.
  for (const { pieces, w, d, ox, oz, y } of roomPools) {
    for (const { name, part } of pieces.slice(1)) {
      const view = new Structure(w, 6, d);
      for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {
          const floor = world.get(60 + ox + x, y - 1, 60 + oz + z);
          view.set(x, 0, z, floor.name, floor.states);
          for (let h = 0; h < 5; h++) {
            const block = part.get(x, h, z);
            if (block.name !== "minecraft:jigsaw") {
              view.set(x, h + 1, z, block.name, block.states);
            }
          }
        }
      }
      view.write(join(process.argv[2], "variants", name + ".mcstructure"));
    }
  }
  world.write(join(process.argv[2], "assembled.mcstructure"));
  // Isolated geometry previews only. Do not register these as jigsaw pieces.
  // Show one possible mix in the previews after saving the actual tiles.
  const variants = centerpieces(id);
  for (const [i, [x, y, z]] of sockets.entries()) {
    const { part } = variants[i % variants.length];
    for (let dx = 0; dx < 3; dx++) {
      for (let dy = 0; dy < 4; dy++) {
        for (let dz = 0; dz < 3; dz++) {
          const b = part.get(dx, dy, dz);
          if (b) {
            set(
              x + dx - 1,
              y + dy,
              z + dz - 1,
              b.blockEntity?.final_state ?? b.name,
              b.blockEntity ? {} : b.states,
            );
          }
        }
      }
    }
  }
  const chamber = new Structure(37, 14, 37);
  area(0, 0, 37, 37, (x, z) => {
    for (let y = 3; y <= 16; y++) {
      const block = world.get(x + 60, y, z + 60);
      chamber.set(x + 18, y - 3, z + 18, block.name, block.states);
    }
  });
  chamber.write(join(process.argv[2], "details", "Anubis arena.mcstructure"));
  const previews = floors.flatMap((f, i) =>
    f.rooms.map((_, j) => [i + 1, j + 1]),
  );
  for (const [floor, room] of previews) {
    const { y, rooms } = floors[floor - 1];
    const [cx, cz, w, d, name] = rooms[room - 1];
    if (name.endsWith(", lower")) {
      continue;
    }
    const tower = name.startsWith("Counterweight");
    const bottom = tower ? 3 : y - 2;
    const top = tower ? y + 3 : y + 4;
    const piece = new Structure(w, top - bottom + 1, d);
    area(cx, cz, w, d, (x, z) => {
      for (let j = bottom; j <= top; j++) {
        const block = world.get(x + 60, j, z + 60);
        if (block) {
          piece.set(
            x - cx + (w >> 1),
            j - bottom,
            z - cz + (d >> 1),
            block.name,
            block.states,
          );
        }
      }
    });
    piece.write(
      join(process.argv[2], "details", name.split(",")[0] + ".mcstructure"),
    );
  }
  for (const { y, name } of floors) {
    const r = 60 - y + 2;
    const slice = new Structure(2 * r + 1, 6, 2 * r + 1);
    area(0, 0, 2 * r + 1, 2 * r + 1, (x, z) => {
      for (let j = 0; j < 6; j++) {
        const b = world.get(x + 60, y - 2 + j, z + 60);
        if (b) {
          slice.set(x + r, j, z + r, b.name, b.states);
        }
      }
    });
    slice.write(join(process.argv[2], name + ".mcstructure"));
  }
}
