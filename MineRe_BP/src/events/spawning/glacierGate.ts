import { Block, Entity, world } from "@minecraft/server";

const BOSS = "minere:gate_boss";
const EXPIRES = "minere:gate_expires";
const SEALED = "minere:gate_sealed";
const FRAME = "minecraft:chiseled_packed_ice";
const ICE = "minecraft:blue_ice";
const TIMEOUT = 20 * 60 * 5;

// The gate marker stays at the arena center even when Glacier teleports.
// Retain the encounter across chunk unloads so no ice wall is left stranded.
export function pulseGlacierGate(marker: Entity, boss: Entity): void {
  marker.setDynamicProperty(BOSS, boss.id);
  marker.setDynamicProperty(EXPIRES, world.getAbsoluteTime() + TIMEOUT);
  updateGlacierGate(marker);
}

// Return true when this marker has already spawned its boss. Only the
// proximity event calls this, so distant arenas need no timers or scans.
export function updateGlacierGate(marker: Entity): boolean {
  const id = marker.getDynamicProperty(BOSS);
  if (typeof id !== "string") {
    return false;
  }
  const expiry = marker.getDynamicProperty(EXPIRES);
  const alive =
    typeof expiry === "number" &&
    world.getAbsoluteTime() < expiry &&
    world.getEntity(id)?.getComponent("minecraft:health")?.currentValue > 0;
  const { dimension, location } = marker;
  let sealed = Number(marker.getDynamicProperty(SEALED) ?? 0);
  let loaded = true;

  // Test both axes for rotated jigsaw placements. A pair of carved jambs
  // identifies a gate; the other two walls have no matching frame.
  for (const [dx, dz, bit] of [
    [0, 1, 1],
    [1, 0, 2],
    [0, -1, 4],
    [-1, 0, 8],
  ]) {
    if (Boolean(sealed & bit) === alive) {
      continue;
    }
    const center = {
      x: Math.floor(location.x) + 13 * dx,
      y: Math.floor(location.y),
      z: Math.floor(location.z) + 13 * dz,
    };
    const at = (side: number, y: number) => ({
      x: center.x + side * dz,
      y: center.y + y,
      z: center.z - side * dx,
    });
    if (
      !dimension.isChunkLoaded(at(-2, 0)) ||
      !dimension.isChunkLoaded(at(2, 0))
    ) {
      loaded = false;
      continue;
    }
    if (alive) {
      if (
        dimension.getBlock(at(-2, 0))?.typeId !== FRAME ||
        dimension.getBlock(at(2, 0))?.typeId !== FRAME
      ) {
        continue;
      }
      // Give teammates in the doorway time to clear the closing ice.
      const occupied = dimension
        .getPlayers({ location: center, maxDistance: 5 })
        .some((player) => {
          const { x, y, z } = player.location;
          return (
            Math.abs(x - center.x - 0.5) < 1.85 &&
            Math.abs(z - center.z - 0.5) < 1.85 &&
            y < center.y + 4 &&
            y + 2 > center.y
          );
        });
      if (occupied) {
        continue;
      }
    }

    const blocks: Block[] = [];
    for (let side = -1; side <= 1; side++) {
      for (let y = 0; y < 4; y++) {
        const block = dimension.getBlock(at(side, y));
        if (block && (alive ? block.isAir : block.typeId === ICE)) {
          blocks.push(block);
        }
      }
    }
    if (alive && blocks.length !== 12) {
      continue;
    }
    sealed = alive ? sealed | bit : sealed & ~bit;
    marker.setDynamicProperty(SEALED, sealed);
    for (const block of blocks) {
      block.setType(alive ? ICE : "minecraft:air");
    }
    for (const side of [-0.8, 0.8]) {
      dimension.spawnParticle("minere:glacier_ice_charge_particles", {
        x: center.x + 0.5 + side * dx,
        y: center.y + 1.5,
        z: center.z + 0.5 + side * dz,
      });
    }
  }
  if (!alive && loaded) {
    marker.remove();
  }
  return true;
}
