import assert from "node:assert/strict";
import { nbt } from "../wither-pyramid/structure.mjs";

// Bedrock 1.26.70 saves spawn_data.TypeId but spawn_potentials[].data.entity.id.
// Using the seed format in the pool silently drops the weighted choices.
function trialConfig({ mobs, loot }, ominous) {
  assert(
    mobs.length &&
      mobs.every((id) => typeof id === "string" && id.includes(":")),
  );
  const weights = new Map();
  for (const id of mobs) {
    weights.set(id, (weights.get(id) ?? 0) + 1);
  }
  const keys = ominous
    ? "loot_tables/spawners/ominous/trial_chamber/key.json"
    : "loot_tables/spawners/trial_chamber/key.json";
  return {
    spawn_potentials: Array.from(weights, ([id, weight]) => ({
      data: { entity: { id } },
      weight,
    })),
    // Bedrock supplies the wave size, simultaneous limit, player scaling, range and timing.
    loot_tables_to_eject: [{ data: loot ?? keys, weight: 1 }],
  };
}

export function setTrial(world, x, y, z, { normal, ominous = normal }) {
  const config = trialConfig(normal, false);
  // Seed the first attempt. Subsequent attempts draw independently from the
  // configured weights, and an ominous transition can reset the selection.
  const first = normal.first ?? normal.mobs[0];
  world.set(
    x + 60,
    y,
    z + 60,
    "trial_spawner",
    {
      ominous: false,
      trial_spawner_state: 1,
    },
    {
      id: "TrialSpawner",
      isMovable: false,
      normal_config: config,
      ominous_config: trialConfig(ominous, true),
      spawn_data: { TypeId: first },
    },
  );
}

// Let Bedrock manage the display item, per-player claim list and cooldown.
// https://docs.api.8crafter.com/mcbe-leveldb/stable/types/NBTSchemas.NBTSchemaTypes.Block_Vault.html
export function setVault(
  world,
  x,
  y,
  z,
  { ominous = false, loot, facing = "south" } = {},
) {
  const reward = ominous ? "reward_ominous" : "reward";
  world.set(
    x + 60,
    y,
    z + 60,
    "vault",
    {
      "minecraft:cardinal_direction": facing,
      ominous,
      vault_state: "inactive",
    },
    {
      id: "Vault",
      isMovable: false,
      config: {
        key_item: {
          Name: ominous ? "minecraft:ominous_trial_key" : "minecraft:trial_key",
          Count: nbt.byte(1),
          Damage: nbt.short(0),
          WasPickedUp: nbt.byte(0),
        },
        loot_table:
          loot ?? "loot_tables/chests/trial_chambers/" + reward + ".json",
      },
    },
  );
}
