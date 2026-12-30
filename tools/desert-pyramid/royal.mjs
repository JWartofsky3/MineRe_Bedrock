import { pot } from "./courts.mjs";

const cut = "cut_sandstone";
const seal = "chiseled_sandstone";
const red = "cut_red_sandstone";
const lapis = "minere:lapis_bricks";
const dark = "polished_blackstone";
const ochre = "yellow_terracotta";

// Three stepped offerings face the arena. The chests stand on separate
// plinths so the jigsaw rotation never needs paired chest coordinates.
function treasury({ world, set, box, area }, y) {
  box(0, y - 1, -31, 5, 1, 17, red);
  box(0, y - 1, -31, 3, 1, 17, lapis);
  area(0, -31, 11, 11, (x, z) => {
    const r = Math.abs(x) + Math.abs(z + 31);
    if (r <= 5) {
      set(x, y - 1, z, [seal, ochre, lapis, cut, ochre, red][r]);
    }
  });
  for (const side of [-1, 1]) {
    for (const z of [-40, -34, -26]) {
      const x = side * 10;
      box(x, y, z, 3, 1, 3, red);
      box(x, y + 1, z, 1, 3, 1, cut);
      set(x, y + 2, z, lapis);
      box(x, y + 4, z, 3, 1, 3, seal);
    }
    // Offset piles of bullion, with yellow clay beneath the exposed gold.
    for (const [x, z] of [
      [7, -40],
      [10, -30],
    ]) {
      box(side * x, y, z, 3, 1, 3, ochre);
      box(side * x, y + 1, z, 3, 1, 1, red);
      set(side * x, y + 1, z, "gold_block");
      set(side * (x - 1), y, z + 1, seal);
    }
  }
  for (const [x, z] of [
    [-6, -35],
    [0, -39],
    [6, -35],
  ]) {
    box(x, y, z, 5, 1, 3, red);
    box(x, y, z, 3, 1, 3, cut);
    set(x, y, z + 1, lapis);
    if (x === 0) {
      for (const side of [-2, 2]) {
        pot(world, side, y + 1, z, "prize");
      }
    } else {
      pot(world, x + Math.sign(x) * 2, y + 1, z, "archer");
    }
    world.setChest(
      x + 60,
      y + 1,
      z + 60,
      x === 0
        ? "loot_tables/chests/desert_pyramid/crown.json"
        : "loot_tables/chests/desert_pyramid/royal.json",
      {
        "minecraft:cardinal_direction": "south",
      },
    );
  }
  // A winged sun in relief above the central chest.
  for (let x = -6; x <= 6; x++) {
    const h = Math.abs(x) <= 1 ? 4 : Math.abs(x) < 5 ? 2 : 3;
    box(x, y, -42, 1, h, 1, cut);
    set(x, y + h - 1, -42, lapis);
    set(x, y + h, -42, ochre);
  }
  set(0, y + 3, -42, "gold_block");
}

// Five-block cubes reproduce a different seal on each monolith. Repeat the
// glyph on every face, since players can enter from either side of the pit.
function colossalSeals({ set, box }, y) {
  const seals = [
    [27, 26, cut, red, ["###", "#.#", "###"]],
    [42, 26, red, lapis, ["#.#", ".#.", "#.#"]],
    [27, 39, dark, ochre, [".#.", "###", ".#."]],
  ];
  for (const [x, z, stone, ink, glyph] of seals) {
    box(x, y, z, 5, 5, 5, stone);
    for (const side of [-2, 2]) {
      for (const end of [-2, 2]) {
        box(x + side, y, z + end, 1, 5, 1, seal);
      }
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          if (glyph[1 - j][1 + i] === "#") {
            set(x + i, y + 2 + j, z + side, ink);
            set(x + side, y + 2 + j, z + i, ink);
          }
        }
      }
    }
  }
  // The fourth seal has fractured around the edge of the lava.
  for (const [x, z, h] of [
    [42, 40, 3],
    [44, 39, 2],
    [41, 42, 1],
    [38, 41, 1],
  ]) {
    box(x, y, z, 1, h, 1, cut);
    set(x, y + h - 1, z, seal);
  }
  box(34, y - 1, 30, 21, 1, 1, red);
  for (const x of [27, 34, 41]) {
    set(x, y - 1, 30, seal);
  }
}

function pillarCourt({ box, set }, y) {
  function column(x, z) {
    box(x, y, z, 1, 5, 1, cut);
    set(x, y, z, red);
    set(x, y + 2, z, seal);
    set(x, y + 3, z, "orange_terracotta");
    box(x, y + 4, z, 3, 1, 3, cut);
    for (const side of [-1, 1]) {
      set(x + side, y + 4, z, lapis);
      set(x, y + 4, z + side, lapis);
    }
  }
  for (const x of [-39, -25]) {
    for (const z of [-13, -7, -1, 8, 14]) {
      column(x, z);
    }
  }
  for (const x of [-34, -30]) {
    for (const z of [-13, 8, 14]) {
      column(x, z);
    }
  }
  // Two clear lanes around the trap landing. Leave the west doorway at Z 5.
  for (const x of [-37, -27]) {
    box(x, y - 1, 0, 1, 1, 29, red);
    for (const z of [-13, -7, -1, 5, 11]) {
      set(x, y - 1, z, seal);
    }
  }
  box(-32, y - 1, 5, 9, 1, 1, red);
}

function lapisArcade({ set, box, area, world }, y) {
  // Recesses sit inside the side walls, leaving the approaches at X 26 and 36.
  for (const side of [-1, 1]) {
    const x = 32 + side * 8;
    box(x, y, 0, 1, 5, 31, lapis);
    for (const z of [-12, -6, 0, 6, 12]) {
      box(x - side, y, z, 1, 5, 1, cut);
      set(x - side, y + 1, z, lapis);
      set(x - side, y + 3, z, seal);
      box(x - side, y + 4, z, 1, 1, 5, lapis);
      for (const end of [-1, 1]) {
        set(x - side, y + 3, z + end, lapis);
      }
      set(x, y + 2, z + 3, ochre);
    }
    box(32 + side * 4, y - 1, -7, 1, 1, 11, lapis);
    // Display urns between the ribs, one block back from the walking lanes.
    for (const z of [-9, 9]) {
      box(x - side, y, z, 1, 1, 3, cut);
      pot(world, x - side, y + 1, z, z < 0 ? "skull" : "mourner");
    }
  }
  // A stepped blue pool pattern continues the northern lava basin in stone.
  area(32, 7, 11, 11, (x, z) => {
    const r = Math.abs(x - 32) + Math.abs(z - 7);
    if (r <= 5) {
      set(x, y - 1, z, [seal, ochre, lapis, lapis, cut, lapis][r]);
    }
  });
  for (const x of [28, 36]) {
    for (const z of [3, 11]) {
      box(x, y, z, 1, 2, 1, lapis);
      set(x, y + 2, z, seal);
    }
  }
}

export function addRoyal(context) {
  const y = context.floors[4].y;
  treasury(context, y);
  colossalSeals(context, y);
  pillarCourt(context, y);
  lapisArcade(context, y);
}
