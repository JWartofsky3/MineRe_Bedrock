import { Block, Vector3 } from "@minecraft/server";
import { spawnParticleIfInBounds } from "particles/spawnParticleIfInBounds";

/** Replaces a valid block and emits its conversion particle. */
export function replaceBlockWithParticle(
  block: Block,
  replacement: string,
  particleId: string,
  particleLocation: Vector3 = block.location,
): boolean {
  if (!block.isValid) {
    return false;
  }

  block.setType(replacement);
  spawnParticleIfInBounds(block.dimension, particleId, particleLocation);
  return true;
}
