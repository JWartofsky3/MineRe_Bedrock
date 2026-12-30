import {
  Entity,
  EntityTypes,
  GameMode,
  system,
  world,
} from "@minecraft/server";
import { RegisterableEvent } from "events/CustomEvent";
import { pulseGlacierGate, updateGlacierGate } from "./glacierGate";

const PLACEHOLDER = "minere:proximity_placeholder";
const TARGET = "minere:target";
const SPAWN_EVENT = "minere:spawn_event";
const RADIUS = "minere:radius";
const EFFECTS = "minere:effects";
const MAX_RADIUS = 128;

// Structure tags supply initial values. Live dynamic properties take precedence.
function configure(marker: Entity) {
  for (const tag of marker.getTags()) {
    const [key, value] = tag.split("=");
    if (marker.getDynamicProperty(key) !== undefined) {
      continue;
    }
    if ((key === TARGET || key === SPAWN_EVENT) && value) {
      marker.setDynamicProperty(key, value);
    } else if (key === RADIUS && Number.isFinite(Number(value))) {
      marker.setDynamicProperty(key, Number(value));
    } else if (key === EFFECTS) {
      marker.setDynamicProperty(key, value === "true");
    }
  }
}

function hasLineOfSight(player: Entity, marker: Entity): boolean {
  const eyes = player.getHeadLocation();
  const { x, y, z } = marker.location;
  // Aim above the floor because the marker has a zero-height collision box.
  const direction = { x: x - eyes.x, y: y + 0.5 - eyes.y, z: z - eyes.z };
  const distance = Math.hypot(direction.x, direction.y, direction.z);
  if (distance === 0) {
    return true;
  }
  return !player.dimension.getBlockFromRay(
    eyes,
    {
      x: direction.x / distance,
      y: direction.y / distance,
      z: direction.z / distance,
    },
    {
      maxDistance: distance,
      includeLiquidBlocks: false,
      includePassableBlocks: false,
    },
  );
}

function activate(player: Entity, marker: Entity, distanceSquared: number) {
  const triggerGate = marker.hasTag("minere:glacier_gate");
  if (triggerGate && updateGlacierGate(marker)) {
    return;
  }
  if (marker.getDynamicProperty(TARGET) === undefined) {
    configure(marker);
  }
  const radius = marker.getDynamicProperty(RADIUS) ?? 10;
  if (
    typeof radius !== "number" ||
    radius <= 0 ||
    radius > MAX_RADIUS ||
    distanceSquared > radius * radius ||
    !hasLineOfSight(player, marker)
  ) {
    return;
  }
  const target = marker.getDynamicProperty(TARGET);
  if (
    typeof target !== "string" ||
    target === PLACEHOLDER ||
    !EntityTypes.get(target)
  ) {
    return;
  }

  const { dimension, location } = marker;
  const effects = marker.getDynamicProperty(EFFECTS);
  const spawnEvent = marker.getDynamicProperty(SPAWN_EVENT);
  const options =
    typeof spawnEvent === "string" && spawnEvent ? { spawnEvent } : undefined;
  const spawned = dimension.spawnEntity(target, location, options);
  if (triggerGate) {
    pulseGlacierGate(marker, spawned);
  } else {
    marker.remove();
  }

  if (effects === true) {
    dimension.playSound("random.click", location);
    dimension.playSound("wind_charge.burst", location);
    for (let i = 0; i < 18; i++) {
      dimension.spawnParticle("minecraft:basic_smoke_particle", {
        x: location.x + Math.random() * 1.5 - 0.75,
        y: location.y + Math.random() * 1.3,
        z: location.z + Math.random() * 1.5 - 0.75,
      });
    }
  }
}

export class ProximityPlaceholderEvent implements RegisterableEvent {
  register(): void {
    system.runInterval(() => {
      for (const player of world.getAllPlayers()) {
        if (player.getGameMode() === GameMode.Spectator) {
          continue;
        }
        const location = player.location;
        const markers = player.dimension.getEntities({
          type: PLACEHOLDER,
          location,
          maxDistance: MAX_RADIUS,
        });
        for (const marker of markers) {
          if (!marker.isValid) {
            continue;
          }
          const { x, y, z } = marker.location;
          const distanceSquared =
            (x - location.x) ** 2 +
            (y - location.y) ** 2 +
            (z - location.z) ** 2;
          activate(player, marker, distanceSquared);
        }
      }
    }, 10);
  }
}
