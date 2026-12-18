import {
  Block,
  BlockComponentTickEvent,
  BlockCustomComponent,
  BlockInventoryComponent,
  BlockPermutation,
  Container,
  EntityComponentTypes,
  EntityInventoryComponent,
  Player,
  system,
  Vector3,
} from "@minecraft/server";
import { particleWave } from "particles/particleWave";
import { spawnParticleCloud } from "particles/particleCloud";
import { showHint } from "items/staves/staffHints";
import { getBlockIfAvailable } from "util/worldBounds";

const ENDERON_BLOCK = "minere:enderon_block";
const MAX_STACKS_PER_PULSE = 3;
const BASE_SEARCH_RADIUS = 5;
const ENDERON_RADIUS_BONUS = 2;
const PULSE_TICKS = 16;
const SORTER_PARTICLE = "minere:phased_ender_pearl_particle";
const BEAM_SOUND = "mob.endermen.portal";
const BEAM_SOUND_VOLUME = 0.16;
const BEAM_SOUND_PITCH = 1.25;
const PULSE_SOUND = "machine.teleporter.teleport";
const PULSE_SOUND_VOLUME = 0.8;
const PULSE_PARTICLE = "minecraft:end_chest";
const PULSE_PARTICLE_DISTANCE = 1.25;
const PULSE_PARTICLE_COUNT = 50;
const ENDER_SORTER_HINT_COOLDOWN_TICKS = 20 * 60 * 2;
const ENDER_SORTER_PLACEMENT_HINT = "hint.minere:ender_sorter.placement";

type Destination = { block: Block; container: Container };
type SorterPulse = {
  sorter: Block;
  source: Container | undefined;
  active: boolean;
  runnerId: number;
};

const activePulses = new Map<string, SorterPulse>();

export const enderSorter: BlockCustomComponent = {
  onTick(arg: BlockComponentTickEvent) {
    const powered = isPowered(arg.block);
    setPoweredState(arg.block, powered);

    const key = getBlockKey(arg.block);
    const previousPulse = activePulses.get(key);
    if (!powered) {
      setEnderonActivated(getAdjacentEnderonBlocks(arg.block), false);
      if (previousPulse) {
        finishPulse(previousPulse, arg.dimension);
        activePulses.delete(key);
      }
      return;
    }

    if (previousPulse) {
      finishPulse(previousPulse, arg.dimension);
    }

    const adjacentEnderon = getAdjacentEnderonBlocks(arg.block);
    setEnderonActivated(adjacentEnderon, true);
    const pulse: SorterPulse = {
      sorter: arg.block,
      source: undefined,
      active: true,
      runnerId: 0,
    };
    activePulses.set(key, pulse);

    startPulse(pulse, arg.dimension, key);
  },
};

export function sendEnderSorterPlacementHint(player: Player): void {
  showHint(
    player,
    ENDER_SORTER_PLACEMENT_HINT,
    ENDER_SORTER_HINT_COOLDOWN_TICKS,
  );
}

function scanPulseSource(pulse: SorterPulse): void {
  if (!pulse.active || !isPowered(pulse.sorter)) {
    return;
  }
  if (!pulse.source) {
    pulse.source = getVerticalInventory(pulse.sorter, 1);
  }
}

function startPulse(
  pulse: SorterPulse,
  dimension: BlockComponentTickEvent["dimension"],
  key: string,
): void {
  const sorterLocation = blockCenter(pulse.sorter.location);
  dimension.playSound(PULSE_SOUND, sorterLocation, {
    volume: PULSE_SOUND_VOLUME,
    pitch: BEAM_SOUND_PITCH,
  });
  spawnParticleCloud(
    PULSE_PARTICLE,
    pulse.sorter.location,
    PULSE_PARTICLE_DISTANCE,
    PULSE_PARTICLE_COUNT,
    dimension,
  );
  scanPulseSource(pulse);
  pulse.runnerId = system.runInterval(() => {
    scanPulseSource(pulse);
  }, 1);
  system.runTimeout(() => {
    finishPulse(pulse, dimension);
    if (activePulses.get(key) === pulse) {
      activePulses.delete(key);
    }
  }, PULSE_TICKS);
}

function finishPulse(
  pulse: SorterPulse,
  dimension: BlockComponentTickEvent["dimension"],
): void {
  if (!pulse.active) {
    return;
  }
  pulse.active = false;
  system.clearRun(pulse.runnerId);
  if (!pulse.source?.isValid || !isPowered(pulse.sorter)) {
    return;
  }

  const adjacentEnderon = getAdjacentEnderonBlocks(pulse.sorter);
  const radius =
    BASE_SEARCH_RADIUS +
    (adjacentEnderon.length > 0 ? ENDERON_RADIUS_BONUS : 0);
  const destinations = getNearbyBlockInventories(pulse.sorter, radius);
  const fallback = getVerticalInventory(pulse.sorter, -1);

  let processedStacks = 0;
  for (
    let slot = 0;
    slot < pulse.source.size && processedStacks < MAX_STACKS_PER_PULSE;
    slot++
  ) {
    const stack = pulse.source.getItem(slot);
    if (!stack) {
      continue;
    }
    processedStacks++;

    const target = findMatchingInventory(destinations, stack.typeId);
    if (target) {
      const moved = moveItems(pulse.source, slot, target.container);
      if (moved > 0) {
        emitBeam(dimension, pulse.sorter, target.block);
      }
    }
    if (pulse.source.getItem(slot) && fallback?.isValid) {
      moveItems(pulse.source, slot, fallback);
    }
  }
}

function emitBeam(
  dimension: BlockComponentTickEvent["dimension"],
  sorter: Block,
  target: Block,
): void {
  const sorterLocation = blockCenter(sorter.location);
  const targetLocation = blockCenter(target.location);
  particleWave({
    dimension,
    particle: SORTER_PARTICLE,
    startLocation: sorterLocation,
    endLocation: targetLocation,
    ticksPerStep: 0,
  });
  dimension.playSound(BEAM_SOUND, sorterLocation, {
    volume: BEAM_SOUND_VOLUME,
    pitch: BEAM_SOUND_PITCH,
  });
  dimension.playSound(BEAM_SOUND, targetLocation, {
    volume: BEAM_SOUND_VOLUME,
    pitch: BEAM_SOUND_PITCH,
  });
}

function setPoweredState(block: Block, powered: boolean): void {
  if (block.permutation.getAllStates()["minere:powered"] === powered) {
    return;
  }
  block.setPermutation(
    BlockPermutation.resolve(block.typeId, {
      ...block.permutation.getAllStates(),
      "minere:powered": powered,
    }),
  );
}

function isPowered(block: Block): boolean {
  if (!block.isValid) {
    return false;
  }
  if (block.getRedstonePower() > 0) {
    return true;
  }
  for (const neighbor of getAdjacentBlocks(block)) {
    if (!neighbor.isValid) {
      continue;
    }
    if (neighbor.typeId === "minecraft:redstone_block") {
      return true;
    }
    if (
      neighbor.location.y <= block.location.y &&
      neighbor.typeId === "minecraft:redstone_torch" &&
      neighbor.getRedstonePower() > 0
    ) {
      return true;
    }
  }
  return false;
}

function getVerticalInventory(sorter: Block, offset: number): Container | undefined {
  const { x, y, z } = sorter.location;
  const location = { x, y: y + offset, z };
  const block = getBlockIfAvailable(sorter.dimension, location);
  if (!block?.isValid) {
    return undefined;
  }
  return getBlockInventory(block) ?? getEntityInventoryAt(location, sorter);
}

function getNearbyBlockInventories(
  sorter: Block,
  radius: number,
): Destination[] {
  const found: Destination[] = [];
  const sorterLocation = sorter.location;
  const radiusSquared = radius * radius;

  for (let x = -radius; x <= radius; x++) {
    for (let y = -radius; y <= radius; y++) {
      for (let z = -radius; z <= radius; z++) {
        if (x * x + y * y + z * z > radiusSquared) {
          continue;
        }
        if (
          (x === 0 && y === 0 && z === 0) ||
          (x === 0 && y === -1 && z === 0) ||
          (x === 0 && y === 1 && z === 0)
        ) {
          continue;
        }

        const block = getBlockIfAvailable(sorter.dimension, {
          x: sorterLocation.x + x,
          y: sorterLocation.y + y,
          z: sorterLocation.z + z,
        });
        if (!block || !block.isValid) {
          continue;
        }
        const container = getBlockInventory(block);
        if (container) {
          found.push({ block, container });
        }
      }
    }
  }

  return found;
}

function getBlockInventory(block: Block): Container | undefined {
  const inventory = block.getComponent("minecraft:inventory") as
    | BlockInventoryComponent
    | undefined;
  return inventory?.container;
}

function getEntityInventoryAt(
  location: Vector3,
  sorter: Block,
): Container | undefined {
  const entities = sorter.dimension.getEntitiesAtBlockLocation(location);
  for (const entity of entities) {
    const inventory = entity.getComponent(EntityComponentTypes.Inventory) as
      | EntityInventoryComponent
      | undefined;
    if (inventory?.container) {
      return inventory.container;
    }
  }
  return undefined;
}

function findMatchingInventory(
  destinations: Destination[],
  typeId: string,
): Destination | undefined {
  for (const destination of destinations) {
    if (!destination.container.isValid) {
      continue;
    }
    for (let slot = 0; slot < destination.container.size; slot++) {
      if (destination.container.getItem(slot)?.typeId === typeId) {
        return destination;
      }
    }
  }
  return undefined;
}

function moveItems(source: Container, slot: number, target: Container): number {
  const sourceStack = source.getItem(slot);
  if (!sourceStack || !target.isValid) {
    return 0;
  }
  const transferAmount = sourceStack.amount;
  const remaining = source.transferItem(slot, target);
  const moved = transferAmount - (remaining?.amount ?? 0);
  if (moved === 0) {
    return 0;
  }
  return moved;
}

function getAdjacentEnderonBlocks(sorter: Block): Block[] {
  return getAdjacentBlocks(sorter).filter(
    (block) => block.isValid && block.typeId === ENDERON_BLOCK,
  );
}

function getAdjacentBlocks(block: Block): Block[] {
  const { x, y, z } = block.location;
  const dimension = block.dimension;
  return [
    { x, y: y + 1, z },
    { x, y: y - 1, z },
    { x: x + 1, y, z },
    { x: x - 1, y, z },
    { x, y, z: z - 1 },
    { x, y, z: z + 1 },
  ]
    .map((location) => getBlockIfAvailable(dimension, location))
    .filter((neighbor): neighbor is Block => neighbor !== undefined);
}

function setEnderonActivated(blocks: Block[], activated: boolean): void {
  for (const block of blocks) {
    block.setPermutation(
      BlockPermutation.resolve(ENDERON_BLOCK, {
        ...block.permutation.getAllStates(),
        "minere:activated": activated,
      }),
    );
  }
}

function blockCenter(location: Vector3): Vector3 {
  return {
    x: location.x + 0.5,
    y: location.y + 0.5,
    z: location.z + 0.5,
  };
}

function getBlockKey(block: Block): string {
  const { x, y, z } = block.location;
  return `${block.dimension.id}:${x},${y},${z}`;
}
