import test from "node:test";
import assert from "node:assert/strict";
import { Structure } from "../wither-pyramid/structure.mjs";
import { validateChests } from "./chests.mjs";

function room(facing, trapped = false) {
  const part = new Structure(3, 2, 3);
  part.set(
    1,
    0,
    1,
    trapped ? "trapped_chest" : "chest",
    { "minecraft:cardinal_direction": facing },
    { id: trapped ? "TrappedChest" : "Chest" },
  );
  return part;
}

test("check only the front neighbor for each facing", () => {
  for (const [facing, x, z] of [
    ["north", 1, 0],
    ["south", 1, 2],
    ["west", 0, 1],
    ["east", 2, 1],
  ]) {
    const part = room(facing);
    part.set(2 - x, 0, 2 - z, "stone");
    validateChests("test", part);
    part.set(x, 0, z, "stone");
    assert.throws(() => validateChests("test", part), /front .*blocked/);
    validateChests("test", part, { checkFront: false });
  }
});

test("never allow a blocked lid, including on trapped chests", () => {
  for (const trapped of [false, true]) {
    const part = room("east", trapped);
    part.set(1, 1, 1, "stone");
    for (const checkFront of [false, true]) {
      assert.throws(
        () => validateChests("test", part, { checkFront }),
        /lid blocked/,
      );
    }
  }
});

test("use the connector's final block and reject unknown directions", () => {
  const part = room("south");
  part.setJigsaw(1, 0, 2, { facing: "down", finalBlock: "air" });
  validateChests("test", part);
  part.setJigsaw(1, 0, 2, { facing: "down", finalBlock: "stone" });
  assert.throws(
    () => validateChests("test", part),
    /blocked by minecraft:stone/,
  );
  assert.throws(() => validateChests("test", room("up")), /invalid direction/);
});
