import assert from "node:assert/strict";

const steps = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };

function checkClear(part, x, y, z, label) {
  const block = part.get(x, y, z);
  // Connectors in an aisle disappear only if their final state is air.
  const finalBlock =
    block?.name === "minecraft:jigsaw"
      ? block.blockEntity?.final_state
      : block?.name;
  assert(
    !block || finalBlock === "minecraft:air",
    label + " blocked by " + finalBlock,
  );
}

// Run after all decorations, connectors and trapped chest conversions.
export function validateChests(name, part, { checkFront = true } = {}) {
  for (const { id, x, y, z } of part.blockEntities.values()) {
    if (id !== "Chest" && id !== "TrappedChest") {
      continue;
    }
    const at = name + " chest at " + [x, y, z];
    checkClear(part, x, y + 1, z, at + " lid");
    if (!checkFront) {
      continue;
    }
    const facing = part.get(x, y, z).states["minecraft:cardinal_direction"];
    assert(
      Object.hasOwn(steps, facing),
      at + " has invalid direction " + facing,
    );
    const [dx, dz] = steps[facing];
    checkClear(part, x + dx, y, z + dz, at + " front (" + facing + ")");
  }
}
