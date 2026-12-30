import assert from "node:assert/strict";
import { nbt } from "../wither-pyramid/structure.mjs";

// Illager Hideout's two opposing banks of extended sticky pistons, with a
// single chest so there is no paired chest position to rotate or rebase.
export function addTraps({ world, get, set, floors }) {
  const gallery = floors[3].y;
  const lava = floors[4].y - 2;
  const deck = gallery - 1;
  const stone = "cut_sandstone";

  for (const [x, z] of [
    [32, -11],
    [-32, -9],
  ]) {
    // A two-wide dead end approached from the south. Seal the wiring between
    // the double side walls, leaving the surrounding hall as a bypass.
    for (let dx = -3; dx <= 4; dx++) {
      for (let dz = -2; dz <= 6; dz++) {
        const aisle = (dx === 0 && dz >= 0) || (dx === 1 && dz > 0);
        set(x + dx, deck, z + dz, stone);
        for (let h = 0; h <= 3; h++) {
          set(x + dx, gallery + h, z + dz, aisle && h < 3 ? "air" : stone);
        }
      }
    }
    // Reach the west hall straight ahead and the east stair landing via a
    // westward turn. Otherwise the east aisle ends inside solid sandstone.
    for (let dx = x > 0 ? -5 : 0; dx <= 1; dx++) {
      for (let h = 0; h < 3; h++) {
        set(x + dx, gallery + h, z + 7, "air");
      }
    }

    world.set(
      x + 60,
      gallery,
      z + 60,
      "trapped_chest",
      {
        "minecraft:cardinal_direction": "south",
      },
      {
        id: "Chest",
        LootTable: "loot_tables/chests/desert_pyramid/lava_trap.json",
      },
    );

    // The chest powers the block beneath it, turning off the torch attached
    // to its north face. Its output block powers both dust branches at rest.
    set(x, deck, z - 1, "redstone_torch", { torch_facing_direction: "south" });
    for (const side of [-1, 1]) {
      const length = side < 0 ? 2 : 3;
      const base = x + side * length;
      for (let i = 1; i <= length; i++) {
        set(x + side * i, gallery, z - 1, "redstone_wire", {
          redstone_signal: 16 - i,
        });
      }
      for (let dz = 0; dz <= 5; dz++) {
        set(base, gallery, z + dz, "redstone_wire", {
          redstone_signal: 15 - length - dz,
        });
        if (!dz) {
          continue;
        }
        // Bedrock encodes the direction of the base opposite the moving head.
        const facing = { facing_direction: side < 0 ? 4 : 5 };
        world.set(base + 60, deck, z + dz + 60, "sticky_piston", facing, {
          id: "PistonArm",
          AttachedBlocks: nbt.list("end", []),
          BreakBlocks: nbt.list("end", []),
          LastProgress: nbt.float(1),
          Progress: nbt.float(1),
          NewState: nbt.byte(2),
          State: nbt.byte(2),
          Sticky: nbt.byte(1),
          isMovable: false,
        });
        set(base - side, deck, z + dz, "sticky_piston_arm_collision", facing);
        const floorX = base - 2 * side;
        assert.equal(
          get(floorX, lava, z + dz),
          "lava",
          "Trap must land inside the pit",
        );
        for (let y = lava + 1; y < deck; y++) {
          set(floorX, y, z + dz, "air");
        }
      }
    }
  }
}
