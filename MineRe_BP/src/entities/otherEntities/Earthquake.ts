import {
  Block,
  Entity,
  EntityComponentTypes,
  EntityDamageCause,
  EntitySpawnAfterEvent,
  system,
} from "@minecraft/server";
import { BaseCustomEntity } from "entities/BaseCustomEntity";
import { throwEntity } from "entities/functions/throw";
import { getBlock } from "block/blockUtils";
import { isAlive, isFamily, isFamilySet } from "entities/utilities/common";

export class Earthquake extends BaseCustomEntity {
  constructor() {
    super("minere:earthquake");
  }

  onEntitySpawn(data: EntitySpawnAfterEvent): void {
    runEarthquake(data.entity);
  }
}

const EARTHQUAKE_TYPE_ID = "minere:earthquake";
const RANGE = 1.35;
const EARTHQUAKE_DAMAGE = 5;
const REMOVE_DELAY_TICKS = 30;
const DAMAGE_DELAY_TICKS = 8;

const wildMonsterTargets = new Set<string>([
  "player",
  "iron_golem",
  "irongolem",
  "coppergolem",
  "villager",
  "goblin",
  "wolf",
  "demon",
]);

function canHit(target: Entity, caster: Entity, friendly: boolean): boolean {
  if (!isAlive(target) || target.id === caster.id) {
    return false;
  }
  if (friendly) {
    return (
      target.typeId !== "minecraft:player" &&
      !target.hasComponent(EntityComponentTypes.IsTamed) &&
      !isFamily(target, "tamed") &&
      isFamily(target, "monster")
    );
  }
  return (
    !isFamily(target, "monster") || isFamilySet(target, wildMonsterTargets)
  );
}

// Bedrock places each segment on the terrain. The caster supplies the damage
// source and aim, while the summoned entities supply the actual impact points.
export function castEarthquake(caster: Entity, length: number): void {
  const { dimension, location } = caster;
  const direction = caster.getViewDirection();
  const horizontal = Math.hypot(direction.x, direction.z);
  if (horizontal < 0.001) {
    return;
  }
  const friendly = caster.hasComponent(EntityComponentTypes.IsTamed);
  const hitSegments = new Set<string>();
  let distance = 1;
  function advance(): void {
    if (!isAlive(caster) || caster.dimension.id !== dimension.id) {
      return;
    }
    const x = location.x + (direction.x * distance) / horizontal;
    const z = location.z + (direction.z * distance) / horizontal;
    const segments = dimension.getEntities({
      type: EARTHQUAKE_TYPE_ID,
      location: { x, y: location.y, z },
      maxDistance: 5,
    });
    // A native line advances one block every tick. Allow for ground snapping
    // and small offsets between the caster's facing and the attack line.
    let impact: Entity | undefined;
    let offset = 1.1;
    for (const segment of segments) {
      if (!segment.isValid || hitSegments.has(segment.id)) {
        continue;
      }
      const point = segment.location;
      const separation = Math.hypot(point.x - x, point.z - z);
      if (separation < offset) {
        impact = segment;
        offset = separation;
      }
    }
    if (impact) {
      const point = impact.location;
      hitSegments.add(impact.id);
      const protectAllies =
        friendly || caster.hasComponent(EntityComponentTypes.IsTamed);
      for (const target of dimension.getEntities({
        location: point,
        maxDistance: RANGE,
      })) {
        if (!canHit(target, caster, protectAllies)) {
          continue;
        }
        target.applyDamage(EARTHQUAKE_DAMAGE, {
          damagingEntity: caster,
          cause: EntityDamageCause.entityAttack,
        });
        if (target.isValid) {
          throwEntity(point, target, 1, 1);
        }
      }
    }
    if (distance < length) {
      distance++;
      system.runTimeout(advance, 1);
    }
  }
  system.runTimeout(advance, DAMAGE_DELAY_TICKS);
}

export function runEarthquake(earthquake: Entity) {
  if (!earthquake.isValid || earthquake.typeId !== EARTHQUAKE_TYPE_ID) {
    return;
  }
  const dimension = earthquake.dimension;

  const under: Block = getBlock(dimension, {
    x: earthquake.location.x,
    y: earthquake.location.y - 1,
    z: earthquake.location.z,
  });
  const at: Block = getBlock(dimension, {
    x: earthquake.location.x,
    y: earthquake.location.y,
    z: earthquake.location.z,
  });

  const check = (id: string) => {
    return under?.typeId === id || at?.typeId === id;
  };

  let variantToSet = 0;

  // dimension checks
  if (dimension.id === "minecraft:overworld") {
    if (earthquake.location.y < 0) {
      variantToSet = 1;
    }
    if (earthquake.location.y > 62) {
      variantToSet = 2;
    }
  }
  if (dimension.id === "minecraft:the_nether") {
    variantToSet = 8;
  }
  if (dimension.id === "minecraft:the_end") {
    variantToSet = 9;
  }

  // block checks - these will override the dimension checks if a block is found
  if (check("minecraft:stone")) {
    variantToSet = 0;
  }
  if (check("minecraft:deepslate")) {
    variantToSet = 1;
  }
  if (check("minecraft:dirt") || check("minecraft:grass_block")) {
    variantToSet = 2;
  }
  if (check("minecraft:sand")) {
    variantToSet = 3;
  }
  if (check("minecraft:red_sand")) {
    variantToSet = 4;
  }
  if (
    check("minecraft:snow") ||
    check("minecraft:powdered_snow") ||
    check("minecraft:snow_layer")
  ) {
    variantToSet = 5;
  }
  if (
    check("minecraft:ice") ||
    check("minecraft:packed_ice") ||
    check("minecraft:blue_ice") ||
    check("minere:freeze_ice")
  ) {
    variantToSet = 6;
  }
  if (check("minecraft:gravel")) {
    variantToSet = 7;
  }
  if (check("minecraft:netherrack")) {
    variantToSet = 8;
  }
  if (check("minecraft:end_stone")) {
    variantToSet = 9;
  }

  // Finally, trigger the appropriate event based on the determined variant.
  earthquake.triggerEvent(`minere:set_variant_${variantToSet}`);

  system.runTimeout(() => {
    if (earthquake?.isValid) {
      earthquake.remove();
    }
  }, REMOVE_DELAY_TICKS);
}
