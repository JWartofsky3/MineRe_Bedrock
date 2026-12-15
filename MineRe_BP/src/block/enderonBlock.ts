import {
  Block,
  BlockComponentTickEvent,
  BlockCustomComponent,
  BlockPermutation,
} from "@minecraft/server";

const ENDERON_BLOCK = "minere:enderon_block";
const ENDER_SORTER = "minere:ender_sorter";
const TELEPORTER = "minere:teleporter";
const MAX_TELEPORTER_SEARCH_DEPTH = 16;

export const enderonBlock: BlockCustomComponent = {
  onTick(arg: BlockComponentTickEvent) {
    if (!hasActiveTeleporter(arg.block)) {
      setActivated(arg.block, false);
    }
  },
};

function hasActiveTeleporter(startBlock: Block): boolean {
  const visited = new Set([getBlockKey(startBlock)]);
  const queue: Array<{ block: Block; depth: number }> = [
    { block: startBlock, depth: 0 },
  ];

  for (let index = 0; index < queue.length; index++) {
    const { block, depth } = queue[index];
    if (depth >= MAX_TELEPORTER_SEARCH_DEPTH) {
      continue;
    }
    for (const neighbor of getAdjacentBlocks(block)) {
      if (!neighbor.isValid) {
        continue;
      }
      if (isActiveTeleporter(neighbor) || isActiveEnderSorter(neighbor)) {
        return true;
      }
      if (!isActivatedEnderon(neighbor)) {
        continue;
      }
      const key = getBlockKey(neighbor);
      if (visited.has(key)) {
        continue;
      }
      visited.add(key);
      queue.push({ block: neighbor, depth: depth + 1 });
    }
  }

  return false;
}

function isActiveTeleporter(block: Block): boolean {
  return (
    block.typeId === TELEPORTER &&
    block.permutation.getAllStates()["minere:powered"] === true
  );
}

function isActiveEnderSorter(block: Block): boolean {
  return (
    block.typeId === ENDER_SORTER &&
    block.permutation.getAllStates()["minere:powered"] === true
  );
}

function isActivatedEnderon(block: Block): boolean {
  return (
    block.typeId === ENDERON_BLOCK &&
    block.permutation.getAllStates()["minere:activated"] === true
  );
}

function setActivated(block: Block, activated: boolean): void {
  block.setPermutation(
    BlockPermutation.resolve(ENDERON_BLOCK, {
      ...block.permutation.getAllStates(),
      "minere:activated": activated,
    }),
  );
}

function getAdjacentBlocks(block: Block): Block[] {
  return [
    block.below(1),
    block.above(1),
    block.east(1),
    block.west(1),
    block.north(1),
    block.south(1),
  ];
}

function getBlockKey(block: Block): string {
  const { x, y, z } = block.location;
  return `${x},${y},${z}`;
}
