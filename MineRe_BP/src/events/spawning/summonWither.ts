import {
  Block,
  Dimension,
  Entity,
  EntityComponentTypes,
  EntityItemComponent,
  GameMode,
  ItemStack,
  Player,
  PlayerBreakBlockAfterEvent,
  PlayerBreakBlockBeforeEvent,
  Vector3,
  system,
  world,
} from "@minecraft/server";
import { RegisterableEvent } from "events/CustomEvent";
import { spawnParticleIfInBounds } from "particles/spawnParticleIfInBounds";
import {
  getBlockIfAvailable,
  isUnavailableLocation,
  isWithinBuildHeight,
} from "util/worldBounds";

const WITHER_SKULL = "minecraft:wither_skeleton_skull";
const SOUL_SAND = "minecraft:soul_sand";
const CRYING_OBSIDIAN = "minecraft:crying_obsidian";
const ARENA_FLOOR = "minecraft:obsidian";
const ARENA_DOOR_TRIM = "minecraft:chiseled_nether_bricks";
const PARTICLE = "minere:dark_charge_particles";
const RITUAL_WITHER_TAG = "minere:ritual_wither";
const WITHER_SOUND = "mob.wither.ambient";
const WITHER_SOUND_VOLUME = 5;
const SEARCH_RADIUS = 16;
const SOUND_RADIUS = 24;
const FIRST_DELAY = 60;
const SOUND_INTERVAL = 10;
const SOUND_DURATION = 60;
const RING_RADIUS = 4;
const RING_PARTICLES = 16;

type WitherRitual = {
  skulls: Vector3[];
  midpoint: Vector3;
};

type DropSnapshot = {
  dimension: Dimension;
  location: Vector3;
  existingAmounts: Map<string, number>;
};

const pendingBreaks = new Map<string, DropSnapshot>();

export class SummonWitherEvent implements RegisterableEvent {
  register(): void {
    world.beforeEvents.playerBreakBlock.subscribe(rememberExistingDrops);
    world.afterEvents.playerBreakBlock.subscribe(onSkullBroken);
    world.afterEvents.entityDie.subscribe(({ deadEntity }) => {
      if (!deadEntity.hasTag(RITUAL_WITHER_TAG)) {
        return;
      }
      const { x, y, z } = deadEntity.location;
      deadEntity.dimension.runCommand(
        `loot spawn ${x} ${y} ${z} loot "entities/ritual_wither"`,
      );
    }, { entityTypes: ["minecraft:wither"] });
  }
}

// Helper0 can initiate the same ritual without producing a mining drop.
export function testWitherRitual(skull: Block, player: Player): void {
  if (skull.typeId !== WITHER_SKULL || !canTriggerRitual(skull.dimension, player)) {
    return;
  }
  const ritual = findWitherRitual(skull.dimension, skull.location);
  if (ritual) {
    startRitual(skull.dimension, ritual, skull.location, false);
  }
}

function rememberExistingDrops(data: PlayerBreakBlockBeforeEvent): void {
  const { block, dimension, player } = data;
  if (block.typeId !== WITHER_SKULL || !canTriggerRitual(dimension, player)) {
    return;
  }
  const location = block.location;
  const playerId = player.id;
  const snapshot: DropSnapshot = {
    dimension,
    location,
    existingAmounts: new Map(
      getSkullDrops(dimension, location).map(({ entity, stack }) => [
        entity.id,
        stack.amount,
      ]),
    ),
  };
  pendingBreaks.set(playerId, snapshot);
  system.runTimeout(() => {
    if (pendingBreaks.get(playerId) === snapshot) {
      pendingBreaks.delete(playerId);
    }
  }, 2);
}

function onSkullBroken(data: PlayerBreakBlockAfterEvent): void {
  const { block, dimension, player } = data;
  if (
    data.brokenBlockPermutation.type.id !== WITHER_SKULL ||
    !canTriggerRitual(dimension, player)
  ) {
    return;
  }
  const snapshot = pendingBreaks.get(player.id);
  pendingBreaks.delete(player.id);
  const location = block.location;
  const ritual = findWitherRitual(dimension, location);
  if (!ritual) {
    return;
  }
  const matchingSnapshot =
    snapshot &&
    snapshot.dimension.id === dimension.id &&
    distanceSquared(snapshot.location, location) === 0
      ? snapshot
      : undefined;
  startRitual(dimension, ritual, location, true, matchingSnapshot);
}

function findWitherRitual(
  dimension: Dimension,
  origin: Vector3,
): WitherRitual | undefined {
  if (!isOnSoulSand(dimension, origin)) {
    return undefined;
  }

  const candidates: Vector3[] = [];
  for (let y = origin.y - 1; y <= origin.y + 1; y++) {
    for (let x = origin.x - SEARCH_RADIUS; x <= origin.x + SEARCH_RADIUS; x++) {
      for (
        let z = origin.z - SEARCH_RADIUS;
        z <= origin.z + SEARCH_RADIUS;
        z++
      ) {
        const location = { x, y, z };
        const distance = distanceSquared(origin, location);
        if (distance === 0 || distance > SEARCH_RADIUS ** 2) {
          continue;
        }
        if (
          getBlockIfAvailable(dimension, location)?.typeId === WITHER_SKULL &&
          isOnSoulSand(dimension, location)
        ) {
          candidates.push(location);
        }
      }
    }
  }
  candidates.sort(
    (a, b) => distanceSquared(origin, a) - distanceSquared(origin, b),
  );

  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      const a = candidates[i];
      const b = candidates[j];
      if (
        Math.abs(a.y - b.y) > 1 ||
        distanceSquared(a, b) > SEARCH_RADIUS ** 2
      ) {
        continue;
      }
      const midpoint = {
        x: (origin.x + a.x + b.x) / 3 + 0.5,
        y: (origin.y + a.y + b.y) / 3 + 0.5,
        z: (origin.z + a.z + b.z) / 3 + 0.5,
      };
      const midpointBlock = {
        x: Math.floor(midpoint.x),
        y: Math.floor(midpoint.y),
        z: Math.floor(midpoint.z),
      };
      if (getBlockIfAvailable(dimension, midpointBlock)?.typeId === SOUL_SAND) {
        return { skulls: [origin, a, b], midpoint };
      }
    }
  }
  return undefined;
}

function startRitual(
  dimension: Dimension,
  ritual: WitherRitual,
  origin: Vector3,
  alreadyBroken: boolean,
  dropSnapshot?: DropSnapshot,
): void {
  const blocks = ritual.skulls.map((location) =>
    getBlockIfAvailable(dimension, location),
  );
  if (
    blocks.some((block, index) =>
      index === 0 && alreadyBroken
        ? !block?.isAir
        : block?.typeId !== WITHER_SKULL,
    ) ||
    !isWithinBuildHeight(dimension, ritual.midpoint.y + 3)
  ) {
    return;
  }
  if (dropSnapshot && !removeNewSkullDrop(dropSnapshot)) {
    system.run(() => {
      removeNewSkullDrop(dropSnapshot);
    });
  }
  for (const block of blocks) {
    if (block.typeId === WITHER_SKULL) {
      block.setType("minecraft:air");
    }
  }

  for (const skull of ritual.skulls) {
    spawnParticleIfInBounds(dimension, PARTICLE, blockCenter(skull));
  }
  const { midpoint } = ritual;
  sealArenaEntrances(dimension, midpoint);
  const spawnLocation = { ...midpoint, y: midpoint.y + 3 };
  spawnParticleRing(dimension, midpoint);
  dimension.playSound(WITHER_SOUND, blockCenter(origin), {
    volume: WITHER_SOUND_VOLUME,
  });

  for (let delay = 0; delay < SOUND_DURATION; delay += SOUND_INTERVAL) {
    system.runTimeout(() => {
      dimension.playSound(
        WITHER_SOUND,
        randomSoundLocation(dimension, midpoint),
        { volume: WITHER_SOUND_VOLUME },
      );
      spawnParticleIfInBounds(dimension, PARTICLE, spawnLocation);
    }, FIRST_DELAY + delay);
  }
  system.runTimeout(() => {
    summonWither(dimension, spawnLocation);
  }, FIRST_DELAY + SOUND_DURATION);
}

function sealArenaEntrances(dimension: Dimension, midpoint: Vector3): void {
  const floor = {
    x: Math.floor(midpoint.x),
    y: Math.floor(midpoint.y) - 2,
    z: Math.floor(midpoint.z),
  };
  if (getBlockIfAvailable(dimension, floor)?.typeId !== ARENA_FLOOR) {
    return;
  }

  for (const axis of ["x", "z"] as const) {
    const first = findArenaDoor(dimension, floor, axis, -1);
    const second = findArenaDoor(dimension, floor, axis, 1);
    if (!first || !second) {
      continue;
    }

    for (const door of [first, second]) {
      for (const block of door.blocks) {
        if (block.typeId === CRYING_OBSIDIAN) {
          continue;
        }
        block.setType(CRYING_OBSIDIAN);
        spawnParticleIfInBounds(
          dimension,
          PARTICLE,
          blockCenter(block.location),
        );
      }
      dimension.playSound(WITHER_SOUND, blockCenter(door.center), {
        volume: WITHER_SOUND_VOLUME,
      });
    }
  }
}

function findArenaDoor(
  dimension: Dimension,
  floor: Vector3,
  axis: "x" | "z",
  side: -1 | 1,
): { blocks: Block[]; center: Vector3 } | undefined {
  const at = (depth: number, offset: number, height: number): Vector3 => ({
    x: floor.x + (axis === "x" ? depth * side : offset),
    y: floor.y + height,
    z: floor.z + (axis === "z" ? depth * side : offset),
  });
  const blocks: Block[] = [];

  // Seal only the lava core of the three-block wall.
  // Its obsidian threshold and chiseled lintel and jambs survive weathering.
  const depth = 16;

  for (const edge of [-3, 3]) {
    for (const height of [1, 4]) {
      if (
        getBlockIfAvailable(dimension, at(depth, edge, height))?.typeId !==
        ARENA_DOOR_TRIM
      ) {
        return undefined;
      }
    }
  }
  for (let offset = -2; offset <= 2; offset++) {
    if (
      getBlockIfAvailable(dimension, at(depth, offset, 0))?.typeId !==
        ARENA_FLOOR ||
      getBlockIfAvailable(dimension, at(depth, offset, 6))?.typeId !==
        ARENA_DOOR_TRIM
    ) {
      return undefined;
    }
    for (let height = 1; height <= 5; height++) {
      const block = getBlockIfAvailable(dimension, at(depth, offset, height));
      if (!block) {
        return undefined;
      }
      blocks.push(block);
    }
  }

  return { blocks, center: at(depth, 0, 3) };
}

function summonWither(dimension: Dimension, location: Vector3): void {
  try {
    dimension.spawnEntity("minecraft:wither", location).addTag(RITUAL_WITHER_TAG);
  } catch (error) {
    if (!isUnavailableLocation(error)) {
      throw error;
    }
    return;
  }
  spawnParticleRing(dimension, { ...location, y: location.y + 0.5 });
}

function spawnParticleRing(dimension: Dimension, center: Vector3): void {
  for (let i = 0; i < RING_PARTICLES; i++) {
    const angle = (i * 2 * Math.PI) / RING_PARTICLES;
    spawnParticleIfInBounds(dimension, PARTICLE, {
      x: center.x + Math.cos(angle) * RING_RADIUS,
      y: center.y,
      z: center.z + Math.sin(angle) * RING_RADIUS,
    });
  }
}

function randomSoundLocation(dimension: Dimension, midpoint: Vector3): Vector3 {
  const azimuth = Math.random() * 2 * Math.PI;
  const vertical = Math.random() * 2 - 1;
  const radius = Math.cbrt(Math.random()) * SOUND_RADIUS;
  const horizontal = radius * Math.sqrt(1 - vertical ** 2);
  const { min, max } = dimension.heightRange;
  return {
    x: midpoint.x + Math.cos(azimuth) * horizontal,
    y: Math.max(min, Math.min(max - 1, midpoint.y + vertical * radius)),
    z: midpoint.z + Math.sin(azimuth) * horizontal,
  };
}

function getSkullDrops(
  dimension: Dimension,
  location: Vector3,
): { entity: Entity; stack: ItemStack }[] {
  const drops: { entity: Entity; stack: ItemStack }[] = [];
  for (const entity of dimension.getEntities({
    type: "minecraft:item",
    location: blockCenter(location),
    maxDistance: 1.5,
  })) {
    const item = entity.getComponent(EntityComponentTypes.Item) as
      | EntityItemComponent
      | undefined;
    if (item?.itemStack.typeId === WITHER_SKULL) {
      drops.push({ entity, stack: item.itemStack });
    }
  }
  return drops;
}

function removeNewSkullDrop(snapshot: DropSnapshot): boolean {
  const drop = getSkullDrops(snapshot.dimension, snapshot.location).find(
    ({ entity, stack }) =>
      stack.amount > (snapshot.existingAmounts.get(entity.id) ?? 0),
  );
  if (!drop) {
    return false;
  }
  if (drop.stack.amount > 1) {
    const remaining = drop.stack.clone();
    remaining.amount--;
    snapshot.dimension.spawnItem(remaining, drop.entity.location);
  }
  drop.entity.remove();
  return true;
}

function isOnSoulSand(dimension: Dimension, location: Vector3): boolean {
  return (
    getBlockIfAvailable(dimension, { ...location, y: location.y - 1 })
      ?.typeId === SOUL_SAND
  );
}

function isNether(dimension: Dimension): boolean {
  return (
    dimension.id === "minecraft:nether" ||
    dimension.id === "minecraft:the_nether"
  );
}

function canTriggerRitual(dimension: Dimension, player: Player): boolean {
  return isNether(dimension) || player.getGameMode() !== GameMode.Survival;
}

function blockCenter(location: Vector3): Vector3 {
  return { x: location.x + 0.5, y: location.y + 0.5, z: location.z + 0.5 };
}

function distanceSquared(a: Vector3, b: Vector3): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
}
