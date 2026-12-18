import { Dimension, EquipmentSlot, Vector3 } from "@minecraft/server";

// Preview builds expose these APIs. Keep existing world state intact on
// stable builds where the engine does not expose them.
export const bodyEquipmentSlot = (
  EquipmentSlot as typeof EquipmentSlot & { Body?: EquipmentSlot }
).Body;

export function isInGeneratedStructure(
  dimension: Dimension,
  location: Vector3,
  structureId: string,
): boolean {
  const extended = dimension as Dimension & {
    getGeneratedStructures?(location: Vector3): string[];
  };
  try {
    return extended.getGeneratedStructures?.(location)?.includes(structureId) ?? false;
  } catch {
    return false;
  }
}
