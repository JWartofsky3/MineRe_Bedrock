import {
  Block,
  Dimension,
  LocationInUnloadedChunkError,
  LocationOutOfWorldBoundariesError,
  Vector3,
} from "@minecraft/server";

export function isWithinBuildHeight(dimension: Dimension, y: number): boolean {
  const { min, max } = dimension.heightRange;
  return y >= min && y < max;
}

export function isUnavailableLocation(error: unknown): boolean {
  return (
    error instanceof LocationOutOfWorldBoundariesError ||
    error instanceof LocationInUnloadedChunkError
  );
}

export function getBlockIfAvailable(
  dimension: Dimension,
  location: Vector3,
): Block | undefined {
  if (!isWithinBuildHeight(dimension, location.y)) {
    return undefined;
  }
  try {
    return dimension.getBlock(location);
  } catch (error) {
    if (!isUnavailableLocation(error)) {
      throw error;
    }
    return undefined;
  }
}
