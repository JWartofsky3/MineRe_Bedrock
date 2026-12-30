import assert from "node:assert/strict";
import { createRoomPools } from "./variants.mjs";

const cut = "cut_sandstone";
const red = "cut_red_sandstone";
const seal = "chiseled_sandstone";
const blue = "minere:lapis_bricks";
const dark = "polished_blackstone";
const copper = "oxidized_cut_copper";
const summit = { y: 48, rooms: [[-1, 0, 11, 11, "Winged Sun"]] };

export function addSummit({ world, floors, set, get, box, area }) {
  const start = floors[0].y;
  const { y } = summit;
  assert.equal(start + 10, y);

  // Leave the outermost block intact, even at the high edge of a flight.
  function carve(x, bottom, z, height) {
    assert(bottom + height + Math.max(Math.abs(x), Math.abs(z)) <= 60);
    for (let h = bottom; h < bottom + height; h++) {
      assert.equal(get(x, h, z), "sandstone", "Summit overlap " + [x, h, z]);
      set(x, h, z, "air");
    }
  }
  function stair(x, h, z, direction) {
    carve(x, h, z, 4);
    set(x, h, z, "sandstone_stairs", {
      "minecraft:corner": "none",
      upside_down_bit: false,
      weirdo_direction: direction,
    });
  }
  function landing(x, h, z, material) {
    carve(x, h, z, 3);
    set(x, h - 1, z, material);
  }

  // Enter from the south and turn right just before the gate's east column.
  box(5, start, 16, 1, 5, 1, cut);
  set(5, start + 2, 16, blue);
  box(5, start + 4, 14, 1, 1, 3, red);
  set(5, start + 4, 14, seal);
  for (let z = 13; z <= 15; z++) {
    for (let i = 0; i < 4; i++) {
      stair(6 + i, start + i, z, 0);
    }
  }
  for (let x = 10; x <= 12; x++) {
    for (let z = 11; z <= 15; z++) {
      landing(x, start + 4, z, x === 11 ? red : cut);
    }
    for (let i = 0; i < 3; i++) {
      stair(x, start + 4 + i, 10 - i, 3);
    }
    // This landing passes over the map loft, with a solid ceiling below it.
    for (let z = -1; z <= 7; z++) {
      landing(x, start + 7, z, x === 11 ? red : cut);
    }
  }
  for (const z of [0, 3, 6]) {
    for (const x of [9, 13]) {
      if (x === 9 && z === 0) {
        continue;
      }
      set(x, start + 7, z, seal);
      set(x, start + 8, z, blue);
    }
  }
  for (let z = -1; z <= 1; z++) {
    for (let i = 0; i < 3; i++) {
      stair(9 - i, start + 7 + i, z, 1);
    }
    for (const x of [5, 6]) {
      landing(x, y, z, z === 0 ? red : cut);
    }
  }

  // Permanent inlaid floor beneath all three room templates.
  const [[cx, cz, w, d]] = summit.rooms;
  area(cx, cz, w, d, (x, z) => {
    carve(x, y, z, 5);
    const r = Math.max(Math.abs(x - cx), Math.abs(z - cz));
    if (r >= 4) {
      set(x, y - 1, z, r === 5 ? cut : "orange_terracotta");
    }
  });

  // Winged Sun. The wings sweep upward from the gold disc over the cache.
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 4; i++) {
      const h = y + 2 + Math.floor(i / 2);
      set(-6, h, side * i, blue);
      set(-6, h - 1, side * i, copper);
    }
    for (const x of [-4, 2]) {
      box(x, y, side * 3, 1, 5, 1, cut);
      set(x, y + 1, side * 3, red);
      set(x, y + 3, side * 3, seal);
    }
  }
  set(-6, y + 3, 0, "gold_block");
  box(-5, y, 0, 3, 1, 5, red);
  box(-5, y + 1, 0, 1, 1, 3, seal);
  world.setChest(
    55,
    y + 2,
    60,
    "loot_tables/chests/desert_pyramid/royal.json",
    {
      "minecraft:cardinal_direction": "east",
    },
  );
  return [4, y, 0];
}

function moonDial({ line, chest }) {
  // A crescent in the west wall overlooks a low ring of hour markers.
  const rows = [
    "....xx.....",
    "...xx......",
    "...xx......",
    "....xx...x.",
    ".....xxxx..",
  ];
  for (const [h, row] of rows.entries()) {
    for (const [z, mark] of [...row].entries()) {
      line(0, 4 - h, z, 1, 1, 1, mark === "x" ? "quartz_block" : blue);
    }
  }
  for (const [x, z] of [
    [2, 3],
    [2, 7],
    [5, 2],
    [5, 8],
    [8, 3],
    [8, 7],
  ]) {
    line(x, 0, z, 1, 1, 1, dark);
    line(x, 1, z, 1, 1, 1, seal);
  }
  line(4, 0, 4, 3, 1, 3, blue);
  line(5, 1, 5, 1, 1, 1, copper);
  chest(5, 2, 5, "archive", "east");
}

function kingsBalance({ line, part, chest }) {
  // A heavy coffer tilts the beam toward the northern pan.
  line(4, 0, 4, 3, 1, 3, dark);
  line(5, 1, 5, 1, 4, 1, seal);
  for (const side of [-1, 1]) {
    const z = 5 + side * 3;
    const height = side === -1 ? 0 : 1;
    line(5, height + 3, Math.min(z, 5), 1, 1, 4, copper);
    line(4, height, z - 1, 3, 1, 3, red);
    for (const edge of [-1, 1]) {
      for (const offset of [1, 2]) {
        part.set(5, height + offset, z + edge, "iron_chain", {
          pillar_axis: "y",
        });
      }
      line(5, height + 3, z + edge, 1, 1, 1, copper);
    }
  }
  line(5, 2, 8, 1, 1, 1, "bone_block");
  chest(5, 1, 2, "toll_booth", "east");
}

export function createSummitPool(context) {
  const designs = [
    [
      1,
      1,
      "summit",
      [
        ["moon_dial", moonDial],
        ["kings_balance", kingsBalance],
      ],
    ],
  ];
  const [pool] = createRoomPools({ ...context, floors: [summit] }, designs);
  return pool;
}
