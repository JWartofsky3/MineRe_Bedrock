import {
  system,
  world,
  ItemUseBeforeEvent,
  EntityDamageCause,
  ItemComponentTypes,
  ItemCooldownComponent,
  EntityComponentTypes,
  EntityHealthComponent,
  Block,
  Dimension,
  Vector3,
} from "@minecraft/server";
import { consumeXp } from "entities/functions/consumeXp";
import {
  addVector3,
  distVector3,
  multiplyVector3Number,
} from "util/vector3Functions";
import { isAlive, isFamily } from "mob/mob_utils";
import { reduceDurability } from "../components/reduce_durability";
import { spawnParticleCloud } from "particles/particleCloud";
import { showHint } from "./staffHints";
import { getEnchantmentLevel } from "items/components/item_utils";
import { throwEntity } from "entities/functions/throw";
import { replaceBlockWithParticle } from "blocks/blockConversion";

const MONSTER_DAMAGE = 8;
const UNDEAD_DAMAGE = 12;
const XP_COST = 6;
const MAX_RANGE = 40;
const GROWTH_CHANCE = 0.1;
const DAMAGE_RANGE = 1.75;
const CORRUPTED_INDIGON_GOLEM_TYPE_ID = "minere:corrupted_indigon_golem";
const RESTORATION_STARTED_PROPERTY =
  "minere:corrupted_indigon_golem_restoration_started";
const RESTORATION_CHANCE = 0.1;

export type WeightedGrowable = {
  block: string;
  weight: number;
};

export const GrowableBlocks: Record<string, WeightedGrowable[]> = {
  "minecraft:grass_block": [
    { block: "minecraft:short_grass", weight: 11 },
    { block: "minecraft:tall_grass", weight: 4 },
    { block: "minecraft:dandelion", weight: 3 },
    { block: "minecraft:poppy", weight: 2 },
  ],

  "minecraft:crimson_nylium": [
    { block: "minecraft:crimson_roots", weight: 4 },
    { block: "minecraft:crimson_fungus", weight: 1 },
  ],

  "minecraft:warped_nylium": [
    { block: "minecraft:warped_roots", weight: 4 },
    { block: "minecraft:warped_fungus", weight: 1 },
  ],
};

export const useEmeraldStaff = (data: ItemUseBeforeEvent) => {
  if (!data.source) {
    return;
  }
  const itemStack = data.itemStack;
  const source = data.source;
  const dimension = world.getDimension(source.dimension.id);
  const cooldownComponent = data?.itemStack.getComponent(
    ItemComponentTypes.Cooldown,
  ) as ItemCooldownComponent;
  if (itemStack.typeId == "minere:emerald_staff") {
    system.run(() => {
      if (cooldownComponent?.getCooldownTicksRemaining(source)) {
        return;
      }
      if (!consumeXp(source, XP_COST)) {
        source.playSound("item.amethyst_staff.error");
        showHint(source, "hint.minere:staff.emerald.xp");
        return;
      }
      cooldownComponent.startCooldown(source);
      const flameLevel = getEnchantmentLevel(source, "flame");
      const infinityLevel = getEnchantmentLevel(source, "infinity");
      const powerLevel = getEnchantmentLevel(source, "power");
      const punchLevel = getEnchantmentLevel(source, "punch");
      const maxRange = MAX_RANGE * (infinityLevel > 0 ? 2 : 1);
      const sourceDir = source.getViewDirection();
      const targetLocation =
        source.getBlockFromViewDirection({
          maxDistance: maxRange,
          includeLiquidBlocks: false,
          includePassableBlocks: false,
        })?.block?.location ??
        addVector3(
          source.getHeadLocation(),
          multiplyVector3Number(source.getViewDirection(), maxRange),
        );
      const sourcePos = source.getHeadLocation();
      const dist = distVector3(source.location, targetLocation);
      reduceDurability(source, itemStack, 1);
      const entitiesHit = new Set<string>();
      for (let i = 1; i <= dist; i++) {
        system.runTimeout(() => {
          const pos = addVector3(
            sourcePos,
            multiplyVector3Number(sourceDir, i),
          );
          dimension.spawnParticle("minere:emerald_wave", pos);
          system.runTimeout(() => {
            // apply effects to entities
            const entitiesByRange = dimension.getEntities({
              location: pos,
              maxDistance: DAMAGE_RANGE,
            });
            dimension.playSound("item.emerald_staff.wave", pos);

            const entitiesAtBlock = dimension.getEntitiesAtBlockLocation(pos);

            // Combine + dedupe by entity.id, but filter out the staff user
            const entities = [
              ...new Map(
                [...entitiesByRange, ...entitiesAtBlock]
                  .filter((e) => e.id !== data.source.id) // <-- exclude the source
                  .map((e) => [e.id, e]),
              ).values(),
            ];
            for (let j = 0; j < entities.length; j++) {
              const entity = entities[j];
              if (!isAlive(entity) || entitiesHit.has(entity.id)) {
                continue;
              }
              entitiesHit.add(entity.id);
              if (isFamily(entity, "monster")) {
                const wasDamaged = entity.applyDamage(
                  (isFamily(entity, "undead")
                    ? UNDEAD_DAMAGE
                    : MONSTER_DAMAGE) + powerLevel,
                  {
                    damagingEntity: data.source,
                    cause: EntityDamageCause.magic,
                  },
                );
                if (
                  wasDamaged &&
                  entity.typeId === CORRUPTED_INDIGON_GOLEM_TYPE_ID &&
                  entity.getDynamicProperty(RESTORATION_STARTED_PROPERTY) !==
                    true &&
                  Math.random() < RESTORATION_CHANCE
                ) {
                  entity.setDynamicProperty(RESTORATION_STARTED_PROPERTY, true);
                  entity.triggerEvent("minere:restore_indigon_golem");
                }
                dimension.spawnParticle(
                  "minecraft:critical_hit_emitter",
                  entity.getHeadLocation(),
                );
                dimension.spawnParticle("minere:emerald_wave", entity.location);
                if (wasDamaged && punchLevel > 0) {
                  throwEntity(
                    source.location,
                    entity,
                    punchLevel * 1.5,
                    punchLevel * 0.5,
                  );
                }
              } else {
                healEntity(entity, powerLevel);
                spawnParticleCloud(
                  "minecraft:heart_particle",
                  entity.getHeadLocation(),
                  2,
                  5,
                  entity.dimension,
                );
                if (flameLevel > 0) {
                  system.runTimeout(() => {
                    if (!entity.isValid) {
                      return;
                    }
                    healEntity(entity, powerLevel);
                    entity.dimension.spawnParticle(
                      "minere:emerald_wave",
                      entity.location,
                    );
                  }, 12);
                }
              }
            }
            // apply effects to blocks
            if (
              pos.y < dimension.heightRange.min ||
              pos.y > dimension.heightRange.max
            ) {
              return;
            }
            for (let k = -1; k <= 1; k++) {
              growBlocks(dimension, {
                x: pos.x,
                y: pos.y + k,
                z: pos.z,
              });
            }
          }, 2);
        }, i);
      }
    });
  }
};

function healEntity(
  entity: import("@minecraft/server").Entity,
  powerLevel: number,
) {
  entity.addEffect("instant_health", 1);
  if (powerLevel <= 0) {
    return;
  }
  const health = entity.getComponent(
    EntityComponentTypes.Health,
  ) as EntityHealthComponent;
  health.setCurrentValue(
    Math.min(health.effectiveMax, health.currentValue + powerLevel),
  );
}

function growBlocks(dimension: Dimension, pos: Vector3) {
  if (pos.y < dimension.heightRange.min || pos.y > dimension.heightRange.max) {
    return;
  }
  const targetBlock = dimension?.getBlock(pos);
  const below = targetBlock?.below(1);
  if (!below) {
    return;
  }
  const blocks: Block[] = [];

  blocks.push(below?.east());
  blocks.push(below?.west());
  blocks.push(below?.north());
  blocks.push(below?.south());

  convertBlock(dimension, targetBlock);
  convertBlock(dimension, below);
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!block?.isValid || block?.isAir || block?.isLiquid) {
      continue;
    }
    convertBlock(dimension, block);
    const growables = GrowableBlocks[block.typeId];
    if (
      growables &&
      block?.above()?.isValid &&
      block?.above().isAir &&
      Math.random() <= GROWTH_CHANCE
    ) {
      block.above().setType(pickWeighted(growables));
      dimension.spawnParticle(
        "minecraft:crop_growth_emitter",
        block.above().location,
      );
    }
  }
}

function convertBlock(dimension: Dimension, block?: Block) {
  if (!block?.isValid || block.isAir || block.isLiquid) {
    return;
  }

  let replacement: string | undefined;
  if (
    block.typeId === "minecraft:fire" ||
    block.typeId === "minecraft:soul_fire"
  ) {
    replacement = "minecraft:air";
  } else if (dimension.id === "minecraft:overworld") {
    switch (block.typeId) {
      case "minecraft:netherrack":
        replacement = "minecraft:grass_block";
        break;
      case "minecraft:soul_sand":
      case "minecraft:soul_soil":
        replacement = "minecraft:sand";
        break;
      case "minecraft:magma":
        replacement = "minecraft:mossy_cobblestone";
        break;
    }
  } else if (dimension.id === "minecraft:nether") {
    if (block.typeId === "minecraft:netherrack") {
      replacement = adjacentNylium(block);
    }
  }

  if (
    !replacement &&
    block.typeId === "minecraft:dirt" &&
    adjacentBlocks(block).some(
      (adjacent) =>
        adjacent?.isValid && adjacent.typeId === "minecraft:grass_block",
    )
  ) {
    replacement = "minecraft:grass_block";
  }

  if (!replacement) {
    return;
  }
  replaceBlockWithParticle(block, replacement, "minecraft:crop_growth_emitter");
}

function adjacentNylium(block: Block): string | undefined {
  const adjacent = adjacentBlocks(block);
  return (
    adjacent.find((other) => other?.typeId === "minecraft:crimson_nylium")
      ?.typeId ??
    adjacent.find((other) => other?.typeId === "minecraft:warped_nylium")
      ?.typeId
  );
}

function adjacentBlocks(block: Block): (Block | undefined)[] {
  return [
    block.above(),
    block.below(),
    block.north(),
    block.south(),
    block.east(),
    block.west(),
  ];
}

function pickWeighted(items: WeightedGrowable[]): string | undefined {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return undefined;

  let random = Math.random() * totalWeight;

  for (const item of items) {
    random -= item.weight;
    if (random <= 0) {
      return item.block;
    }
  }

  return undefined;
}
