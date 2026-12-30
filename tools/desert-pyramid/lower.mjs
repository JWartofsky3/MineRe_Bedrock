import assert from "node:assert/strict";

const cut = "cut_sandstone";
const red = "cut_red_sandstone";
const seal = "chiseled_red_sandstone";
const blue = "blue_terracotta";
const orange = "orange_terracotta";

// Local coordinates are measured from the pyramid's vertical axis.
export function addLower(context) {
  sunWell(context);
  kilnCourt(context);
  counterweightTower(context);
  processionalMaze(context);
  prison(context);
}

function sunWell({ floors, set, get, box, area }) {
  const upper = floors[1].y;
  const lower = floors[2].y;
  // Keep the solar disk flush with the floor over the arena roof.
  area(0, 0, 9, 7, (x, z) => {
    const radius = Math.abs(x) + Math.abs(z);
    if (radius <= 3) {
      set(
        x,
        lower - 1,
        z,
        radius === 3 ? blue : radius === 2 ? orange : "yellow_terracotta",
      );
    } else if (x === 0 || z === 0 || Math.abs(x) === Math.abs(z)) {
      set(x, lower - 1, z, seal);
    }
  });
  for (const x of [-5, 5]) {
    for (const z of [-3, 3]) {
      box(x, lower, z, 1, 5, 1, cut);
      set(x, lower + 3, z, blue);
      set(x, lower + 4, z, seal);
    }
  }
  // Extend the two lips of the opening, leaving a ladder notch in the north one.
  for (const z of [-2, 2]) {
    box(0, upper - 1, z, 9, 1, 1, cut);
    set(0, upper - 1, z, seal);
  }
  for (let y = lower; y < upper; y++) {
    set(3, y, -3, y === lower + 4 ? blue : cut);
    set(3, y, -2, "ladder", { facing_direction: 3 });
    assert.equal(get(3, y, -1), "air");
  }
}

function kilnCourt({ floors, set, box }) {
  const y = floors[2].y;
  // A covered arcade beside the exposed three-wide strip at X -19 through -17.
  box(-12, y + 4, 16, 5, 1, 13, cut);
  for (const z of [10, 16, 22]) {
    box(-12, y + 3, z, 5, 1, 1, red);
    for (const x of [-14, -10]) {
      box(x, y, z, 1, 3, 1, cut);
      set(x, y + 2, z, seal);
    }
  }
  // Blackened mouths face the lava lane and the arcade. The first and last
  // kilns have lost opposite corners of their chimney stacks.
  for (const [x, z, face, broken] of [
    [-15, 11, -1, 1],
    [-9, 16, -1, 0],
    [-15, 21, -1, -1],
  ]) {
    box(x, y, z, 3, 3, 3, "brick_block");
    box(x, y, z, 1, 2, 1, "coal_block");
    box(x + face, y, z, 1, 2, 1, "air");
    set(x + face, y + 2, z, seal);
    set(x, y + 3, z, red);
    if (broken) {
      set(x + face, y + 2, z + broken, "air");
      set(x, y + 2, z + broken, "air");
      set(x + face, y + 1, z + broken, "air");
    } else {
      set(x, y + 4, z, "brick_block");
    }
  }
  for (const z of [13, 16, 19]) {
    set(-19, y - 1, z, seal);
    set(-12, y - 1, z, blue);
  }
}

function counterweightTower({ floors, box, set, get }) {
  const upper = floors[3].y;
  const lower = floors[4].y;
  const [cx, cz] = floors[3].rooms[1];
  // Eight steps around a hollow shaft. Every landing touches the next along
  // a full three-block edge, and the last meets the lower floor.
  const ledges = [
    [-3, -3],
    [-3, 0],
    [-3, 3],
    [0, 3],
    [3, 3],
    [3, 0],
    [3, -3],
    [0, -3],
  ];
  assert.equal(upper - lower, ledges.length);
  for (const [step, [dx, dz]] of ledges.entries()) {
    const y = upper - 2 - step;
    const x = cx + dx,
      z = cz + dz;
    box(x, y, z, 3, 1, 3, cut);
    set(x, y, z, step % 2 === 0 ? orange : blue);
    // Brackets anchor each terrace to the outer wall.
    if (y > lower) {
      set(x + Math.sign(dx), y - 1, z + Math.sign(dz), red);
    }
    assert.equal(get(x, y + 1, z), "air");
    assert.equal(get(x, y + 2, z), "air");
  }
  for (const offset of [-4, -3, -2]) {
    box(
      cx,
      upper + offset,
      cz,
      3,
      1,
      3,
      offset === -3 ? "iron_block" : "chiseled_stone_bricks",
    );
  }
  box(cx, upper + 3, cz, 3, 1, 15, "polished_blackstone");
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) {
      for (let y = upper - 1; y < upper + 3; y++) {
        set(cx + dx, y, cz + dz, "iron_chain", { pillar_axis: "y" });
      }
    }
  }
}

function processionalMaze({ floors, box, set }) {
  const y = floors[3].y;
  // Alternate the open end of each rank. Each return lane is three wide.
  for (const [x, start, missing] of [
    [-16, 26, 2],
    [-12, 22, 3],
    [-8, 26, 0],
  ]) {
    for (let tomb = 0; tomb < 4; tomb++) {
      const z = start + tomb * 3 + 1;
      box(x, y, z, 1, 1, 3, red);
      if (tomb === missing) {
        set(x, y, z, "bone_block", { pillar_axis: "z" });
        continue;
      }
      box(x, y + 1, z, 1, 1, 3, "smooth_sandstone");
      set(x, y + 1, z - 1, seal);
      set(x, y + 1, z, blue);
    }
    box(x, y, start + 12, 1, 4, 1, cut);
    set(x, y + 2, start + 12, orange);
  }
}

function prison({ floors, box, world, set }) {
  const y = floors[4].y;
  // Six open cells flank the five-wide lava basin. Both exits stay clear.
  for (const side of [-1, 1]) {
    const front = 31 + side * 4;
    box(-31, y, front, 15, 4, 1, "iron_bars");
    box(-31, y + 4, front, 15, 1, 1, red);
    for (const x of [-34, -29]) {
      box(x, y, front + side, 1, 5, 3, cut);
      set(x, y + 3, front, seal);
    }
    for (const x of [-36, -31, -26]) {
      box(x, y, front, 1, 3, 1, "air");
      set(x, y + 3, front, blue);
      if (x !== -36 || side !== -1) {
        box(x + 1, y, front + side * 2, 1, 1, 3, cut);
        set(x + 1, y, front + side * 3, "white_wool");
      }
    }
  }
  world.setChest(
    -37 + 60,
    y,
    24 + 60,
    "loot_tables/chests/desert_pyramid/prison.json",
    {
      "minecraft:cardinal_direction": "south",
    },
  );
}
