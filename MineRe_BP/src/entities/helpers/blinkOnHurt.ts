import {
  Entity,
  EntityHurtAfterEvent,
  Vector3,
  world,
} from "@minecraft/server";
import { getBlock, isSolid } from "block/blockUtils";
import { isAlive } from "entities/utilities/common";

const NEXT_BLINK = "minere:next_blink";
const COOLDOWN_TICKS = 60;
const UNSAFE_FLOORS = new Set([
  "minecraft:magma",
  "minecraft:cactus",
  "minecraft:campfire",
  "minecraft:soul_campfire",
  "minecraft:powder_snow",
]);

type DestinationCheck = (destination: Vector3, mob: Entity) => boolean;

export function blinkOnHurt(
  { hurtEntity: mob, damageSource, damage }: EntityHurtAfterEvent,
  ...checks: DestinationCheck[]
) {
  if (
    damage <= 0 ||
    (!damageSource.damagingEntity && !damageSource.damagingProjectile) ||
    !isAlive(mob)
  ) {
    return;
  }

  const now = world.getAbsoluteTime();
  const next = mob.getDynamicProperty(NEXT_BLINK);
  if (typeof next === "number" && now < next) {
    return;
  }

  const start = mob.location;
  if (!blink(mob, start, checks)) {
    return;
  }

  mob.setDynamicProperty(NEXT_BLINK, now + COOLDOWN_TICKS);
  const end = mob.location;
  const dimension = mob.dimension;
  dimension.playSound("wind_charge.burst", start);
  const steps = Math.ceil(Math.hypot(end.x - start.x, end.z - start.z) * 4);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    dimension.spawnParticle("minecraft:basic_smoke_particle", {
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t + 0.7 + Math.random() * 0.6,
      z: start.z + (end.z - start.z) * t,
    });
  }
}

function blink(
  mob: Entity,
  start: Vector3,
  checks: DestinationCheck[],
): boolean {
  const dimension = mob.dimension;
  for (let attempt = 0; attempt < 10; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 4 + Math.random() * 4;
    const x = Math.floor(start.x + Math.cos(angle) * radius) + 0.5;
    const z = Math.floor(start.z + Math.sin(angle) * radius) + 0.5;
    // Check nearby elevations so the blink works on dunes and stairs.
    for (const offset of [0, 1, -1, 2, -2]) {
      const y = Math.floor(start.y) + offset;
      const floor = getBlock(dimension, { x, y: y - 1, z });
      if (
        !isSolid(floor) ||
        UNSAFE_FLOORS.has(floor.typeId) ||
        !getBlock(dimension, { x, y, z })?.isAir ||
        !getBlock(dimension, { x, y: y + 1, z })?.isAir
      ) {
        continue;
      }
      const destination = { x, y, z };
      if (!checks.every((check) => check(destination, mob))) {
        continue;
      }
      if (mob.tryTeleport(destination, { checkForBlocks: true })) {
        return true;
      }
    }
  }
  return false;
}
