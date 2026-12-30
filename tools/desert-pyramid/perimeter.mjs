import assert from "node:assert/strict";
import { pot } from "./courts.mjs";

const cut = "cut_sandstone";
const seal = "chiseled_sandstone";
const red = "cut_red_sandstone";
const blue = "minere:lapis_bricks";
const dark = "polished_blackstone";
const timber = "dark_oak_planks";

// The rooms occupy solid wedges behind the lower galleries. Carve only the
// interior here so the original stepped shell stays closed above every room.
export function addPerimeter({ world, set, get, box, area, floors }) {
  const y = floors[4].y;
  const stops = [];
  function room(x, z, w, d, accent) {
    area(x, z, w, d, (a, b) => {
      for (let h = -1; h <= 5; h++) {
        assert.equal(
          get(a, y + h, b),
          "sandstone",
          "Occupied perimeter at " + [a, y + h, b],
        );
      }
      const edge = Math.abs(a - x) === w >> 1 || Math.abs(b - z) === d >> 1;
      set(a, y - 1, b, edge ? accent : cut);
    });
    box(x, y, z, w, 5, d, "air");
    for (const i of [-1, 1]) {
      for (const j of [-1, 1]) {
        const a = x + i * (w >> 1),
          b = z + j * (d >> 1);
        box(a, y, b, 1, 5, 1, cut);
        set(a, y + 2, b, accent);
        set(a, y + 4, b, seal);
      }
    }
    stops.push([x, y, z]);
  }

  // Three-wide passages run from the existing gallery to the new threshold.
  function passage(x, z, dx, dz, length, accent) {
    for (let i = 0; i < length; i++) {
      const a = x + i * dx,
        b = z + i * dz;
      for (const side of [-1, 0, 1]) {
        const u = a + side * dz,
          v = b + side * dx;
        box(u, y, v, 1, 3, 1, "air");
        set(u, y - 1, v, side === 0 ? accent : cut);
        set(u, y + 3, v, i === 0 && side === 0 ? seal : cut);
      }
    }
  }

  // North of the counterweight tower, a replacement weight hangs from a gantry.
  room(31, -46, 9, 7, dark);
  passage(31, -39, 0, -1, 4, dark);
  for (const x of [28, 34]) {
    box(x, y, -47, 1, 4, 1, timber);
    set(x, y, -47, dark);
  }
  box(31, y + 4, -47, 7, 1, 1, timber);
  for (const x of [30, 32]) {
    for (const h of [2, 3]) {
      set(x, y + h, -47, "iron_chain", { pillar_axis: "y" });
    }
  }
  box(31, y + 1, -47, 3, 1, 1, "chiseled_stone_bricks");
  set(31, y + 1, -47, "oxidized_cut_copper");
  box(34, y, -44, 3, 1, 1, timber);
  set(34, y + 1, -44, "anvil", { "minecraft:cardinal_direction": "west" });

  // West of Pillar Court, unfinished column drums face a mason's bench.
  room(-47, -10, 7, 11, red);
  passage(-41, -10, -1, 0, 3, red);
  for (const [z, height] of [
    [-13, 4],
    [-10, 2],
    [-7, 3],
  ]) {
    box(-49, y, z, 3, 1, 3, red);
    box(-49, y + 1, z, 1, height - 1, 1, cut);
    set(-49, y + height - 1, z, seal);
  }
  box(-46, y, -14, 3, 1, 1, timber);
  set(-47, y, -14, "crafting_table");
  set(-45, y + 1, -14, seal);
  world.setChest(
    -46 + 60,
    y + 1,
    -14 + 60,
    "loot_tables/chests/desert_pyramid/toll_booth.json",
    { "minecraft:cardinal_direction": "south" },
  );
  stops.push([-46, y, -13]);

  // East of Lapis Arcade, two dry basins flank a mosaic crossing.
  room(47, 3, 7, 11, blue);
  passage(40, 3, 1, 0, 4, blue);
  for (const z of [0, 6]) {
    box(47, y, z, 5, 1, 3, blue);
    box(47, y, z, 3, 1, 1, "tinted_glass");
    box(47, y - 1, z, 3, 1, 1, "cyan_terracotta");
    for (const x of [45, 49]) {
      pot(world, x, y + 1, z, x === 45 ? "brewer" : "flow");
    }
  }
  for (const x of [45, 47, 49]) {
    set(x, y - 1, 3, blue);
    set(x, y - 1, 2, "cyan_terracotta");
    set(x, y - 1, 4, "cyan_terracotta");
  }

  // The prison road continues south into a ribbed bone cache.
  room(-23, 47, 7, 7, dark);
  passage(-23, 42, 0, 1, 2, dark);
  for (const z of [45, 47, 49]) {
    for (const side of [-1, 1]) {
      const x = -23 + side * 2;
      box(x, y, z, 1, 3, 1, "bone_block");
      set(x - side, y + 3, z, "bone_block", { pillar_axis: "x" });
    }
    set(-23, y + 4, z, dark);
  }
  box(-23, y, 50, 3, 1, 1, dark);
  world.setChest(
    -23 + 60,
    y + 1,
    50 + 60,
    "loot_tables/chests/desert_pyramid/prison.json",
    { "minecraft:cardinal_direction": "north" },
  );
  stops.push([-23, y, 49]);

  // South of the east reliquary, a dark disc eclipses the ochre sun.
  room(14, 46, 11, 7, red);
  passage(14, 39, 0, 1, 4, red);
  for (let dx = -2; dx <= 2; dx++) {
    for (let h = 0; h < 5; h++) {
      const r = dx * dx + (h - 2) ** 2;
      if (r <= 5) {
        set(14 + dx, y + h, 49, r <= 2 ? dark : "yellow_terracotta");
      }
    }
  }
  for (const x of [10, 18]) {
    box(x, y, 47, 1, 2, 3, red);
    set(x, y + 1, 47, seal);
    pot(world, x, y + 2, 47, "mourner");
  }
  box(14, y, 48, 5, 1, 1, cut);
  set(14, y, 48, blue);
  return stops;
}
