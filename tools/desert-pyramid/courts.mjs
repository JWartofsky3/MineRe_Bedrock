import { placeGhostPot } from "../structure-helpers/ghost-pot.mjs";
import { nbt } from "../wither-pyramid/structure.mjs";

const lapis = "minere:lapis_bricks";
const cut = "cut_sandstone";
const seal = "chiseled_sandstone";
const red = "cut_red_sandstone";
const dark = "polished_blackstone";

// Repeat the motif on every face so it reads from either approach.
export function pot(world, x, y, z, motif) {
  world.set(
    x + 60,
    y,
    z + 60,
    "decorated_pot",
    { direction: 0 },
    {
      id: "DecoratedPot",
      animation: nbt.byte(0),
      sherds: Array(4).fill(`minecraft:${motif}_pottery_sherd`),
    },
  );
}

// Keep the lower stone plinth when a column is broken.
function column({ set, box }, x, y, z, height = 5) {
  box(x, y, z, 1, height, 1, cut);
  set(x, y, z, seal);
  if (height >= 3) {
    set(x, y + 1, z, red);
  }
  if (height === 5) {
    set(x, y + 3, z, lapis);
    set(x, y + 4, z, seal);
  }
}

function crown(ctx, y) {
  const { set, box, world } = ctx;
  // 04. Recessed blue shrine opposite the south doorway. Two lapis stripes
  // follow the corner from the surveyor's hall to the staircase.
  box(12, y, -15, 9, 4, 1, lapis);
  box(16, y, -11, 1, 2, 9, lapis);
  for (const x of [9, 15]) {
    column(ctx, x, y, -14);
    column(ctx, x, y, -8);
  }
  box(12, y, -14, 5, 1, 1, cut);
  box(12, y + 1, -14, 3, 1, 1, seal);
  set(12, y + 2, -14, "lapis_block");
  for (const d of [-1, 1]) {
    pot(world, 12 + d * 2, y + 1, -14, "arms_up");
    box(12 + d, y - 1, -9, 1, 1, 5, lapis);
    box(10, y - 1, -11 + d, 5, 1, 1, lapis);
  }

  // 05. Record shelves, map desk and a supply chest tucked into the end bay.
  for (const x of [-15, -12, -9]) {
    box(x, y, -15, 3, 3, 1, "bookshelf");
    for (let h = 0; h < 3; h++) {
      set(x, y + h, -14, "stripped_birch_log", { pillar_axis: "y" });
    }
    set(x, y + 3, -14, seal);
  }
  box(-15, y, -10, 3, 1, 1, "birch_planks");
  set(-15, y, -10, "cartography_table");
  world.setChest(
    -7 + 60,
    y,
    -14 + 60,
    "loot_tables/chests/desert_pyramid/archive.json",
    {
      "minecraft:cardinal_direction": "south",
    },
  );
}

function offerings(ctx, y) {
  const { set, box } = ctx;
  // 01. A broken processional avenue with a missing section over H1.
  for (const x of [-21, -12]) {
    for (const z of [-20, -15, -10, -5, 0]) {
      const fractured = (x === -21 && z === -10) || (x === -12 && z === -15);
      column(ctx, x, y, z, fractured ? 2 : 5);
    }
  }
  for (const z of [-20, -5, 0]) {
    box(-17, y + 4, z, 7, 1, 1, red);
    set(-13, y + 4, z, red);
    set(-17, y + 4, z, seal);
  }
  for (const z of [-18, -16, -8, -6, -4, -2]) {
    box(-17, y - 1, z, 3, 1, 1, lapis);
  }

  // 05. Blackstone jaws and copper bands around the lava crucible.
  for (const z of [10, 18]) {
    box(-15, y, z, 7, 1, 1, dark);
    for (const x of [-18, -12]) {
      box(x, y, z, 1, 4, 1, dark);
      set(x, y + 2, z, "cut_copper");
      set(x, y + 3, z, "chiseled_tuff_bricks");
    }
    box(-15, y + 3, z, 5, 1, 1, "cut_copper");
  }
  for (const z of [12, 14, 16]) {
    box(-6, y, z, 3, 1, 1, "mud_bricks");
    set(-5, y + 1, z, dark);
    pot(ctx.world, -7, y + 1, z, z === 14 ? "burn" : "brewer");
  }
}

function fallen(ctx, y) {
  const { set, box } = ctx;
  // 02. Barred bone niches flank the lava basin without sealing either exit.
  for (const x of [-22, -10]) {
    for (const z of [-18, -14, -10]) {
      box(x, y, z, 1, 4, 3, dark);
      for (const h of [1, 2]) {
        set(x, y + h, z, "bone_block", { pillar_axis: "x" });
      }
      box(x === -22 ? -21 : -11, y, z, 1, 3, 1, "iron_bars");
    }
  }
  for (const x of [-20, -13]) {
    set(x, y, -18, seal);
    placeGhostPot(ctx, x, y + 1, -18, "south");
  }
  // 03. A causeway fractured above H2. The eastern landing remains intact.
  for (const z of [-30, -22]) {
    for (const x of [-30, -24, -20]) {
      column(ctx, x, y, z, x === -24 ? 2 : 5);
    }
    box(-27, y, z, 5, 1, 1, red);
    box(-22, y, z, 3, 1, 1, cut);
  }
  for (const z of [-27, -25]) {
    box(-20, y - 1, z, 9, 1, 1, red);
  }
}

function monoliths(ctx, y) {
  const { set, box, area } = ctx;
  // 04. Massive stepped obelisks flank a three-wide east-west route.
  for (const x of [0, 8, 22]) {
    for (const z of [-27, -22]) {
      box(x, y, z, 3, 1, 3, dark);
      box(x, y + 1, z, 3, 2, 3, red);
      box(x, y + 3, z, 3, 1, 3, cut);
      set(x, y + 4, z, seal);
      for (const side of [-1, 1]) {
        set(x + side, y + 2, z, lapis);
        set(x, y + 2, z + side, lapis);
      }
    }
  }
  area(9, -18, 25, 3, (x, z) => {
    set(x, y - 1, z, z === -18 ? cut : x % 4 === 0 ? lapis : red);
  });
  for (const x of [4, 12, 20]) {
    column(ctx, x, y, -15);
    column(ctx, x, y, -29);
  }
}

// Blue pips mark the top faces. Dark dots at eye level mark the sides.
function die({ box, set }, x, y, z, top) {
  const pips = {
    3: [
      [-1, -1],
      [0, 0],
      [1, 1],
    ],
    4: [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ],
    5: [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [0, 0],
    ],
  };
  box(x, y, z, 3, 3, 3, "smooth_sandstone");
  for (const [a, b] of pips[top]) {
    set(x + a, y + 2, z + b, lapis);
  }
  for (const side of [-1, 1]) {
    set(x + side, y + 1, z, dark);
    set(x, y + 1, z + side, dark);
  }
}

function east(ctx, y) {
  const { set, box, world } = ctx;
  // 05. A coin counter on the west side of the toll booth.
  box(23, y, -8, 1, 4, 5, lapis);
  box(25, y, -8, 1, 1, 5, cut);
  for (const z of [-10, -6]) {
    column(ctx, 25, y, z);
    box(29, y, z, 3, 1, 1, "birch_planks");
    pot(world, 30, y + 1, z, "prize");
  }
  pot(world, 29, y + 1, -10, "explorer");
  world.setChest(
    25 + 60,
    y + 1,
    -8 + 60,
    "loot_tables/chests/desert_pyramid/toll_booth.json",
    {
      "minecraft:cardinal_direction": "east",
    },
  );
  // 07. Three oversized dice scattered around the crocman patrol.
  die(ctx, 10, y, 16, 5);
  die(ctx, 16, y, 10, 3);
  die(ctx, 23, y, 17, 4);
  for (const x of [8, 24]) {
    column(ctx, x, y, 8);
    column(ctx, x, y, 18);
  }
  for (const x of [9, 13, 17, 21]) {
    set(x, y - 1, 13, lapis);
    set(x, y - 1, 12, red);
  }
  // 09. Lapis brick passage, running down the central axis to the well.
  for (const z of [-11, -7]) {
    box(-4, y, z, 5, 3, 1, lapis);
    for (const x of [-2, 2]) {
      column(ctx, x, y, z);
    }
  }
  box(-6, y, -9, 1, 3, 3, lapis);
  box(-4, y, -9, 3, 1, 1, cut);
  set(-4, y + 1, -9, "lapis_block");
  for (const x of [-1, 1]) {
    box(x, y - 1, -9, 1, 1, 5, lapis);
  }
}

export function addCourts(ctx) {
  const [first, second, third] = ctx.floors;
  crown(ctx, first.y);
  offerings(ctx, second.y);
  fallen(ctx, third.y);
  monoliths(ctx, third.y);
  east(ctx, third.y);
}
