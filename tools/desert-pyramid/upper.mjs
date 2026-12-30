import { nbt } from "../wither-pyramid/structure.mjs";

const cut = "cut_sandstone";
const blue = "blue_terracotta";
const orange = "orange_terracotta";

function stack(Name, count, damage = 0) {
  return {
    Name,
    Count: nbt.byte(count),
    Damage: nbt.short(damage),
    WasPickedUp: nbt.byte(0),
  };
}

// 01 / 02. Leave a three-block lane down the middle. The last wrapping
// table masks the mummy's feet as the player comes in from the south.
function wrappingHouse({ box, set }, y) {
  for (const [x, z] of [
    [-14, 2],
    [-8, -2],
    [-14, -4],
    [-8, 6],
  ]) {
    box(x, y, z, 3, 1, 1, "birch_planks");
    set(x, y, z, "crafting_table");
    set(x, y + 1, z, "white_carpet");
    set(x - 1, y + 1, z, "light_gray_carpet");
  }
  // Rolls of linen stacked at the wall, away from both doorways.
  for (const [x, z, h] of [
    [-16, -5, 3],
    [-16, -4, 2],
    [-16, 6, 2],
    [-15, 6, 1],
    [-6, -5, 2],
  ]) {
    for (let i = 0; i < h; i++) {
      set(x, y + i, z, i === 1 ? "light_gray_wool" : "white_wool");
    }
  }
  for (const [x, z] of [
    [-11, 7],
    [-11, 6],
    [-11, 4],
    [-12, 4],
    [-12, 3],
    [-13, 3],
    [-13, 1],
  ]) {
    set(x, y, z, "white_carpet");
  }
}

// 01 / 03. The blue lanes split at A and converge at B. The two orange
// marks on the west and east arms foreshadow the pair of gallery traps.
function surveyorsHall({ world, box, set }, y) {
  const map = [
    "     A     ",
    " +++++++++ ",
    " .       . ",
    " x  ooo  x ",
    " .       . ",
    " +++++++++ ",
    "     B     ",
  ];
  const tiles = {
    " ": cut,
    "+": blue,
    ".": blue,
    o: "cyan_terracotta",
    x: orange,
    A: orange,
    B: orange,
  };
  for (const [row, cells] of map.entries()) {
    for (const [col, cell] of [...cells].entries()) {
      const x = col + 3,
        z = row - 1;
      set(x, y - 1, z, tiles[cell]);
    }
  }
  for (const x of [1, 15]) {
    box(x, y, -1, 1, 1, 3, "birch_planks");
    set(x, y, -1, "cartography_table");
    box(x, y, -2, 1, 3, 1, "bookshelf");
  }
  // A map loft over the southern border, reached from either bookcase.
  for (const x of [4, 8]) {
    set(x, y, 6, "bookshelf");
    set(x, y + 1, 6, "stripped_birch_log", { pillar_axis: "x" });
    set(x, y, 5, "birch_planks");
  }
  box(6, y + 1, 6, 3, 1, 1, "birch_planks");
  set(6, y + 1, 6, blue);
  world.setChest(
    6 + 60,
    y + 2,
    6 + 60,
    "loot_tables/chests/desert_pyramid/archive.json",
  );
}

// 02 / 02. Two tapered hulls with a split in the southern one. The supply
// barrel opens upward. The crocman starts between the boats at (18,-14).
function dryDocks({ world, set, box }, y) {
  for (const [x, z, broken] of [
    [14, -18, false],
    [16, -10, true],
  ]) {
    box(x, y - 1, z, 7, 1, 1, "birch_planks");
    for (const side of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        if (broken && side === -1 && i <= -1) {
          continue;
        }
        set(x + i, y, z + side, "birch_stairs", {
          "minecraft:corner": "none",
          upside_down_bit: false,
          weirdo_direction: side === -1 ? 3 : 2,
        });
      }
      if (!broken || side === 1) {
        set(x + side * 4, y, z, "birch_planks");
        set(x + side * 3, y, z, "hay_block", { pillar_axis: "x" });
      }
    }
    set(x + 4, y + 1, z, "birch_stairs", {
      "minecraft:corner": "none",
      upside_down_bit: false,
      weirdo_direction: 0,
    });
  }
  world.set(
    76,
    y,
    50,
    "barrel",
    { facing_direction: 1, open_bit: false },
    {
      id: "Barrel",
      Items: [
        { ...stack("minecraft:bread", 3), Slot: nbt.byte(2) },
        { ...stack("minecraft:arrow", 6), Slot: nbt.byte(6) },
        { ...stack("minecraft:lead", 1), Slot: nbt.byte(19) },
      ],
    },
  );
  // Broken mooring posts near the north wall and aft of the wreck.
  for (const [x, z, h] of [
    [8, -20, 2],
    [20, -20, 1],
    [21, -8, 2],
    [7, -10, 2],
  ]) {
    for (let i = 0; i < h; i++) {
      set(x, y + i, z, "stripped_birch_log", { pillar_axis: "y" });
    }
  }
}

// 02 / 04. Like the Illager Hideout arrow crypt, the trapped chest powers
// the dispenser immediately beneath it. Both adjacent faces also fire.
function venomTreasury({ world, set, box }, y) {
  box(13, y, 1, 1, 3, 5, cut);
  for (const z of [-1, 3]) {
    box(13, y, z, 1, 4, 1, orange);
    set(13, y + 1, z, blue);
    box(15, y, z, 1, 3, 1, cut);
  }
  // Offset cover leaves the central firing lane open. The safe angle is
  // diagonal, around either end of the screens, within reach of the lid.
  for (const z of [0, 2]) {
    box(16, y, z, 1, 2, 1, cut);
  }
  set(13, y + 2, 1, "air");
  world.set(
    73,
    y + 1,
    61,
    "trapped_chest",
    { "minecraft:cardinal_direction": "east" },
    { id: "Chest", LootTable: "loot_tables/chests/desert_pyramid/venom.json" },
  );
  for (const [height, z] of [
    [0, 1],
    [1, 0],
    [1, 2],
  ]) {
    world.set(
      73,
      y + height,
      z + 60,
      "dispenser",
      { facing_direction: 5, triggered_bit: false },
      {
        id: "Dispenser",
        Items: [{ ...stack("minecraft:arrow", 6, 26), Slot: nbt.byte(0) }],
      },
    );
  }
  for (const z of [8, 13]) {
    for (const x of [14, 20]) {
      box(x, y, z, 1, 4, 1, cut);
      set(x, y + 2, z, blue);
    }
  }
}

// 02 / 06. The plinth looks empty from the entry, but a pot tucked
// behind it can be reached from the south.
function falseTreasury({ world, set, box }, y) {
  box(12, y, 20, 3, 1, 1, orange);
  box(12, y + 1, 20, 3, 1, 1, cut);
  set(12, y + 1, 20, blue);
  world.set(
    72,
    y,
    81,
    "decorated_pot",
    { direction: 0 },
    {
      id: "DecoratedPot",
      animation: nbt.byte(0),
      sherds: Array(4).fill("minecraft:prize_pottery_sherd"),
      item: stack("minecraft:emerald", 3),
    },
  );
}

export function addUpper(context) {
  const [crown, offerings] = context.floors;
  wrappingHouse(context, crown.y);
  surveyorsHall(context, crown.y);
  dryDocks(context, offerings.y);
  venomTreasury(context, offerings.y);
  falseTreasury(context, offerings.y);
}
