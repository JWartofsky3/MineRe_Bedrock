import assert from "node:assert/strict";

const lapis = "minere:lapis_bricks";
const seal = "chiseled_red_sandstone";
const cut = "cut_sandstone";
const band = "orange_terracotta";
const dark = "polished_blackstone";

// Facing directions point away from the solid support behind each ladder.
const sides = [
  [1, 0, 5],
  [-1, 0, 4],
  [0, 1, 3],
  [0, -1, 2],
];

export function buildArena({ box, area, set, get }) {
  box(0, 4, 0, 37, 17, 37, "air");
  box(0, 3, 0, 37, 1, 37, "sand");
  for (const side of [-1, 1]) {
    box(0, 4, 19 * side, 5, 5, 3, "air");
    box(20 * side, 13, 0, 3, 3, 7, "tinted_glass");
    box(0, 13, 20 * side, 7, 3, 3, "tinted_glass");
  }
  const access = [];
  for (const x of [-12, 0, 12]) {
    for (const z of [-12, 0, 12]) {
      const center = x === 0 && z === 0;
      const corner = x !== 0 && z !== 0;
      // Walking heights 10, 11 and 12 put the highest deck eight above the sand.
      const deck = center ? 11 : corner ? 10 : 9;
      const width = center ? 7 : 5;
      box(x, 3, z, width, center ? 9 : 18, width, cut);
      for (const y of [4, 5, deck - 1, deck]) {
        box(x, y, z, 7, 1, 7, y === 5 ? lapis : y === deck - 1 ? band : cut);
      }
      // Step the corners back so the lower decks read as octagons.
      area(x, z, 9, 9, (a, b) => {
        const r = Math.abs(a - x) + Math.abs(b - z);
        if (r <= 7) {
          set(
            a,
            deck,
            b,
            r === 7
              ? seal
              : Math.max(Math.abs(a - x), Math.abs(b - z)) === 4
                ? lapis
                : cut,
          );
        }
      });
      if (center) {
        area(0, 0, 7, 7, (a, b) => {
          const r = Math.abs(a) + Math.abs(b);
          set(
            a,
            deck,
            b,
            r === 0
              ? seal
              : r === 1
                ? dark
                : r === 2
                  ? band
                  : r === 3
                    ? lapis
                    : cut,
          );
        });
      } else {
        for (const y of [deck + 1, 17, 18, 19, 20]) {
          const capital = y >= 19;
          box(
            x,
            y,
            z,
            capital ? 7 : 5,
            1,
            capital ? 7 : 5,
            y === 18 ? lapis : y === 17 ? band : cut,
          );
        }
        for (const [dx, dz] of sides) {
          for (const y of [deck + 2, deck + 3, 16]) {
            set(x + 2 * dx, y, z + 2 * dz, y === 16 ? seal : lapis);
          }
        }
        if (corner) {
          // All four altars lie at (+/-9, 11, +/-9), even after rotation.
          const a = x - Math.sign(x) * 3,
            b = z - Math.sign(z) * 3;
          set(a, deck, b, dark);
          set(a, deck + 1, b, "minere:shadow_altar", {
            "minere:activated": false,
          });
        }
      }
      for (const [dx, dz, face] of sides) {
        // Corner access faces the two neighboring pillars. Cardinal access
        // faces sideways so both arena doors retain an open landing.
        if (
          !center &&
          (corner ? x * dx + z * dz >= 0 : x * dx + z * dz !== 0)
        ) {
          continue;
        }
        for (let y = 4; y <= deck; y++) {
          set(x + 4 * dx, y, z + 4 * dz, y === 4 ? seal : cut);
          set(x + 5 * dx, y, z + 5 * dz, "ladder", { facing_direction: face });
        }
        access.push({ x: x + 5 * dx, z: z + 5 * dz, dx, dz, deck });
      }
    }
  }
  assert.equal(access.length, 20);
  for (const { x, z, dx, dz, deck } of access) {
    for (let y = 4; y <= deck; y++) {
      assert.equal(get(x, y, z), "ladder");
      assert.equal(get(x - dx, y, z - dz), cutIfAboveBase(y));
    }
    for (let y = deck + 1; y <= deck + 2; y++) {
      assert.equal(get(x, y, z), "air");
      assert.equal(get(x - dx, y, z - dz), "air");
    }
  }
  return access;
}
function cutIfAboveBase(y) {
  return y === 4 ? seal : cut;
}
