import { placeTreasureChest } from "./chests.mjs";
const brick = "packed_ice_bricks";
const carved = "chiseled_packed_ice";

export function buildTreasureRooms(room, door, pieces) {
  // All three chests face their entry aisle. The generator adds a matching
  // blue-ice arch and precious-metal inlay after decoration.
  door(pieces.get("treasury"), "south", 8, "mint");
  const mint = room("mint", 15, 12, 15);
  door(mint, "north", 7, "mint", true);
  mint.fill(6, 0, 1, 8, 0, 10, brick);
  for (const x of [3, 10]) {
    for (const z of [4, 9]) {
      mint.fill(x, 1, z, x + 1, 2, z + 1, brick);
      mint.set(x, 3, z, "raw_gold_block");
      mint.set(x + 1, 3, z + 1, "blue_ice");
      mint.fill(x, 4, z, x, 10, z, "iron_chain", { pillar_axis: "y" });
    }
  }
  mint.fill(5, 1, 9, 9, 1, 12, brick);
  placeTreasureChest(mint, 7, 2, 11, "north");

  const chains = room("chain_vault", 15, 15, 15);
  door(chains, "south", 7, "chain_vault", true);
  // The staircase lands on a hanging platform four blocks above the floor.
  chains.fill(4, 4, 3, 10, 4, 7, brick);
  for (const x of [4, 10]) {
    for (const z of [3, 7]) {
      chains.fill(x, 5, z, x, 13, z, "iron_chain", { pillar_axis: "y" });
      chains.set(x, 4, z, carved);
    }
  }
  for (let step = 1; step <= 4; step++) {
    chains.fill(6, step, 12 - step, 8, step, 12 - step, "packed_ice_brick_stairs", {
      weirdo_direction: 3,
      upside_down_bit: false,
    });
  }
  placeTreasureChest(chains, 7, 5, 5, "south");

  // Keep the far end of the southern branch inside the jigsaw distance limit.
  door(pieces.get("crypt"), "south", 7, "reliquary");
  door(pieces.get("crypt_reverse"), "south", 7, "reliquary");
  const shrine = room("reliquary", 13, 11, 11);
  door(shrine, "north", 6, "reliquary", true);
  shrine.fill(4, 1, 5, 8, 1, 8, brick);
  shrine.fill(5, 2, 6, 7, 2, 8, "blue_ice");
  for (const x of [2, 9]) {
    shrine.fill(x, 1, 3, x + 1, 1, 7, brick);
    shrine.fill(x, 2, 4, x + 1, 2, 6, "bone_block", { pillar_axis: "z" });
    shrine.set(x, 3, 6, "minere:ghost_pot", { "minecraft:cardinal_direction": "north" });
  }
  placeTreasureChest(shrine, 6, 3, 7, "north");
}
