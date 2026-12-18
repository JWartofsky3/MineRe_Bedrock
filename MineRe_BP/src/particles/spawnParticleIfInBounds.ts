import { Dimension, Vector3 } from "@minecraft/server";
import {
  isUnavailableLocation,
  isWithinBuildHeight,
} from "util/worldBounds";

export function spawnParticleIfInBounds(
  dimension: Dimension,
  particle: string,
  location: Vector3,
): boolean {
  if (!isWithinBuildHeight(dimension, location.y)) {
    return false;
  }
  try {
    dimension.spawnParticle(particle, location);
    return true;
  } catch (error) {
    if (!isUnavailableLocation(error)) {
      throw error;
    }
    return false;
  }
}
