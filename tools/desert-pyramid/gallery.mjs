import { placeGhostPot } from "../structure-helpers/ghost-pot.mjs";
import { Structure } from "../wither-pyramid/structure.mjs";
import assert from "node:assert/strict";

const cut = "cut_sandstone",
  seal = "chiseled_sandstone",
  red = "cut_red_sandstone";
const blue = "minere:lapis_bricks",
  gold = "gold_block",
  basalt = "polished_blackstone";
export const sockets = [
  [12, 12, 33],
  [-33, 12, 12],
  [-14, 4, 36],
  [14, 4, 32],
];

// All three inserts fit the same 3x4x3 volume. The center connector becomes stone.
export function centerpieces(id) {
  return ["room", "scarab", "offering"].map((name, i) => {
    const part = new Structure(3, 4, 3);
    part.fill(0, 0, 0, 2, 0, 2, i === 1 ? basalt : red);
    part.setJigsaw(1, 0, 1, {
      facing: "down",
      name: id + "/room",
      finalBlock: cut,
    });
    if (i === 0) {
      part.fill(1, 1, 0, 1, 1, 2, blue);
      part.set(1, 2, 0, seal);
      part.set(1, 2, 1, "chiseled_red_sandstone");
      part.set(1, 2, 2, cut);
    } else if (i === 1) {
      part.fill(0, 1, 1, 2, 1, 1, blue);
      part.fill(1, 1, 0, 1, 1, 2, "oxidized_cut_copper");
      part.set(1, 2, 1, blue);
      for (const x of [0, 2]) {
        part.set(x, 2, 0, seal);
      }
    } else {
      part.set(1, 1, 1, seal);
      part.setChest(
        1,
        2,
        1,
        "loot_tables/chests/desert_pyramid/offering.json",
        {
          "minecraft:cardinal_direction": "south",
        },
      );
      for (const x of [0, 2]) {
        part.set(x, 1, 1, blue);
      }
    }
    return { name, part };
  });
}

export function addGallery({ world, set, box, get, area }) {
  // Cut back the shoulder of the hill to expose a stepped sandstone arch.
  // No masonry extends beyond the original profile, even above the keystone.
  for (let y = 38; y <= 43; y++) {
    const r = 60 - y;
    for (let z = 17; z <= r; z++) {
      for (let x = -5; x <= 5; x++) {
        const a = Math.abs(x);
        if (z > 17 && a <= 4) {
          set(x, y, z, "air");
        }
        if (a === 5) {
          set(x, y, z, cut);
        }
      }
    }
    for (const side of [-1, 1]) {
      set(side * 4, y, 17, cut);
      set(side * 3, y, 17, [38, 42].includes(y) ? seal : y === 40 ? blue : red);
      if (y === 41) {
        set(side * 2, y, 17, cut);
      }
    }
  }
  box(0, 42, 17, 7, 1, 1, cut);
  box(0, 43, 17, 9, 1, 1, red);
  box(0, 42, 17, 3, 1, 1, blue);
  set(0, 42, 17, seal);
  for (const x of [-4, 4]) {
    box(x, 38, 12, 1, 5, 1, cut);
    set(x, 39, 12, blue);
    set(x, 41, 12, seal);
  }
  for (let z = 10; z <= 22; z++) {
    for (const x of [-2, 2]) {
      set(x, 37, z, z % 4 === 0 ? blue : red);
    }
  }
  // A parapet flanks the open well, away from the ladder's top step.
  for (const x of [-5, 5]) {
    box(x, 30, 0, 1, 1, 5, red);
    for (const z of [-2, 2]) {
      set(x, 31, z, seal);
    }
  }

  function column(x, y, z, color = blue) {
    box(x, y, z, 1, 5, 1, cut);
    set(x, y, z, basalt);
    set(x, y + 1, z, color);
    set(x, y + 3, z, seal);
    set(x, y + 4, z, color);
  }
  // Gaol. Leave the lava basin and the southern passage open.
  for (const z of [-35, -22]) {
    for (const x of [-35, -30, -25]) {
      box(x, 12, z, 3, 3, 1, "iron_bars");
      set(x, 12, z, "air");
      set(x, 13, z, "air");
      box(x, 15, z, 3, 1, 1, basalt);
      column(x + 2, 12, z, red);
    }
  }
  for (const x of [-36, -22]) {
    box(x, 12, -29, 1, 1, 5, red);
    set(x, 13, -30, "bone_block", { pillar_axis: "z" });
    placeGhostPot({ set }, x, 13, -28, x < -29 ? "east" : "west");
  }
  // A snapped obelisk lies on two sides of the shaft, clear of the falling path.
  for (const x of [-36, -26]) {
    box(x, 12, 31, 3, 1, 3, red);
    box(x, 13, 31, 1, x === -36 ? 4 : 2, 1, cut);
    set(x, 13, 31, blue);
  }
  box(-31, 12, 36, 5, 1, 1, cut);
  set(-29, 12, 36, seal);
  for (const z of [26, 36]) {
    column(-35, 12, z);
    column(-26, 12, z);
  }
  // Foundry. Hooded flues, iron billets and anvils flank the lava.
  for (const z of [24, 30, 36]) {
    box(37, 12, z, 3, 3, 3, "brick_block");
    box(37, 15, z, 1, 2, 1, basalt);
    box(36, 12, z, 1, 2, 1, "air");
    box(37, 12, z, 1, 2, 1, "coal_block");
  }
  for (const z of [27, 34]) {
    box(23, 12, z, 1, 1, 3, basalt);
    set(23, 13, z, "iron_block");
    set(25, 12, z, "anvil", { "minecraft:cardinal_direction": "north" });
  }
  // A loading platform on the far side of the lava, with steps at both ends.
  box(30, 13, 38, 7, 1, 1, basalt);
  box(30, 13, 37, 5, 1, 1, "cut_copper");
  for (const x of [27, 33]) {
    set(x, 12, 38, "brick_block");
    set(x, 12, 37, basalt);
  }
  world.setChest(
    30 + 60,
    14,
    38 + 60,
    "loot_tables/chests/desert_pyramid/toll_booth.json",
  );
  // Long gallery of paired pillars, with a stone sun on the north wall.
  for (const x of [-14, -10, -5, 1, 6, 11, 15]) {
    for (const z of [-35, -27]) {
      column(x, 12, z, x < 0 ? red : blue);
    }
  }
  for (let x = -4; x <= 4; x++) {
    for (let h = 0; h < 5; h++) {
      const r = Math.abs(x) + Math.abs(h - 2);
      set(
        x,
        12 + h,
        -37,
        r === 0 ? gold : r <= 2 ? "yellow_terracotta" : r === 3 ? red : blue,
      );
    }
  }
  for (const x of [5, 9, 13]) {
    box(x, 12, -31, 1, 1, 3, cut);
    set(x, 13, -31, seal);
  }
  // The two side chapels and paired reliquaries use interchangeable altars.
  for (const [cx, y, cz] of sockets) {
    for (const dx of [-4, 4]) {
      for (const dz of [-4, 4]) {
        column(cx + dx, y, cz + dz, dx === dz ? blue : red);
      }
    }
    area(cx, cz, 7, 7, (x, z) => {
      const radius = Math.abs(x - cx) + Math.abs(z - cz);
      if (radius === 3) {
        set(x, y - 1, z, blue);
      }
      if (radius === 4) {
        set(x, y - 1, z, red);
      }
    });
    area(cx, cz, 3, 3, (x, z) => {
      for (let h = 0; h < 4; h++) {
        assert.equal(get(x, y + h, z), "air");
      }
    });
  }
  // Scales to the west and votive niches to the east.
  box(-38, 12, 12, 1, 4, 1, basalt);
  box(-38, 15, 12, 1, 1, 7, red);
  for (const z of [9, 15]) {
    set(-38, 14, z, "iron_chain", { pillar_axis: "y" });
    set(-38, 13, z, "chiseled_red_sandstone");
  }
  for (const x of [9, 12, 15]) {
    box(x, 12, 38, 1, 2, 1, cut);
    set(x, 14, 38, blue);
  }
  // Bridge two votive niches with a high shelf above a pair of red steps.
  box(12, 14, 38, 5, 1, 1, blue);
  for (const x of [10, 14]) {
    set(x, 12, 36, red);
    box(x, 12, 37, 1, 2, 1, red);
    set(x, 13, 37, seal);
  }
  world.setChest(
    12 + 60,
    15,
    38 + 60,
    "loot_tables/chests/desert_pyramid/offering.json",
  );
  // A bale store and a relief of a jackal-headed sentinel.
  for (const [x, z, h] of [
    [-47, 11, 3],
    [-46, 11, 2],
    [-47, 12, 1],
    [-41, 18, 2],
    [-41, 19, 3],
    [-42, 19, 1],
  ]) {
    box(x, 4, z, 1, h, 1, "white_wool");
    set(x, 3 + h, z, "cyan_wool");
  }
  box(-47, 4, 17, 1, 1, 3, "birch_planks");
  set(-47, 4, 17, "crafting_table");
  for (const z of [-25, -21]) {
    column(47, 4, z);
  }
  box(47, 4, -23, 1, 4, 3, basalt);
  box(46, 6, -23, 1, 1, 1, basalt);
  for (const z of [-24, -22]) {
    set(47, 8, z, basalt);
    set(47, 6, z, "yellow_terracotta");
  }
  // Ring the arena threshold without touching the sand or reducing headroom.
  for (const x of [-4, 4]) {
    column(x, 4, 23);
    column(x, 4, 26);
    set(x, 5, 23, "chiseled_red_sandstone");
  }
  for (let z = 21; z <= 27; z++) {
    for (const x of [-2, 2]) {
      set(x, 3, z, blue);
    }
  }
}
