import { Block, Vector3 } from "@minecraft/server";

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
  block.dimension.spawnParticle(particleId, particleLocation);
  return true;
}
