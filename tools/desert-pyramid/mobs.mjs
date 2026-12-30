import assert from "node:assert/strict";

const necromancer = "minere:necromancer";
const mummy = "minere:mummy";
const crocman = "minere:zombie_crocman";

// Floor number, world-relative X/Z, guard, initial yaw toward the approach.
// Split the two equally weighted spawn groups across saved guards. Trial
// spawners select live mobs by TypeId and keep their own spawn behavior.
const guards = [
  // Fixed sentries in the Venom Treasury, Ossuary, Sunken Gaol and Royal Treasury.
  [2, 20, 0, necromancer, 35],
  [3, -17, -17, necromancer, 0],
  [4, -25, -32, necromancer, 40],
  [5, 4, -39, necromancer, 15],

  // Crown entrance. Guard both branches beyond the dune gate.
  [1, -14, 0, mummy, -15],
  [1, 10, 1, crocman, 90, "copper"],
  [1, 13, -13, crocman, 10, "golden"],
  [1, -12, -12, mummy, 0],

  // Offering halls. Flank the well and the two treasuries.
  [2, -12, -16, mummy, 75],
  [2, 18, -14, crocman, 105, "copper"],
  [2, -8, 12, crocman, 170, "golden"],
  [2, 18, 10, mummy, 165],
  [2, 8, 18, mummy, -95],
  [2, -19, -4, crocman, -150, "copper"],
  [2, 9, -12, crocman, 70, "golden"],

  // Twin courts. Cover the approaches to Scorpion Run.
  [3, -12, -8, mummy, 130],
  [3, -19, -28, mummy, -25],
  [3, 3, -22, crocman, 75, "copper"],
  [3, 19, -16, mummy, -80],
  [3, 28, -8, crocman, 10, "golden"],
  [3, -14, 17, crocman, -55, "copper"],
  [3, 22, 13, crocman, 15, "golden"],
  [3, -27, 22, crocman, -115, "copper"],
  [3, 6, -27, crocman, 20, "golden"],

  // High gallery. Keep the piston decks and Hall of Echoes clear.
  [4, -34, -32, crocman, -50, "copper"],
  [4, 34, -36, mummy, 50],
  [4, -34, 27, mummy, 145],
  [4, 31, 26, crocman, -65, "golden"],
  [4, 5, -33, mummy, 65],
  [4, -15, 34, mummy, 80],
  [4, 15, 31, mummy, 40],
  [4, -34, 8, crocman, 0, "copper"],
  [4, 12, -31, crocman, 85, "golden"],
  [4, 26, 35, crocman, 160, "copper"],

  // Lower wings and treasury. Leave the arena to Anubis.
  [5, -35, 26, mummy, -40],
  [5, 37, 27, crocman, 70, "golden"],
  [5, -32, 8, crocman, 85, "copper"],
  [5, 35, 3, mummy, 30],
  [5, -6, -31, mummy, -40],
  [5, 6, -31, crocman, 40, "golden"],
  [5, 44, -24, crocman, -15, "copper"],
  [5, 11, 29, crocman, 25, "golden"],
  [5, -44, 14, crocman, 10, "copper"],
  [5, -11, 41, crocman, 130, "golden"],
];

export function addMobs({ tiles, floors, get, roomPools, reachable }) {
  const occupied = new Set();
  for (const [floor, x, z, mob, yaw, gear] of guards) {
    const { y } = floors[floor - 1];
    // Reserve three blocks of clearance, including for the 2.5-block mummy.
    const at = `${mob} at ${x},${y},${z}`;
    const position = [x, y, z].join(",");
    assert(!occupied.has(position) && reachable(x, y, z), at);
    occupied.add(position);
    assert(
      ["sandstone", "cut_sandstone", "orange_terracotta"].includes(
        get(x, y - 1, z),
      ),
      at,
    );
    for (let h = 0; h < 3; h++) {
      assert.equal(get(x, y + h, z), "air", at);
    }

    const room = roomPools.find(
      (r) =>
        r.y === y && x >= r.ox && x < r.ox + r.w && z >= r.oz && z < r.oz + r.d,
    );
    const { part, ox, oz } =
      room ??
      tiles.find(
        (t) =>
          x >= t.ox &&
          x < t.ox + t.part.size[0] &&
          z >= t.oz &&
          z < t.oz + t.part.size[2],
      );
    part.addEntity(mob, x - ox + 0.5, room ? 0 : y, z - oz + 0.5, {
      yaw,
      gear,
    });
  }
}
