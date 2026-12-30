import {
  Block,
  BlockCustomComponent,
  BlockPermutation,
  BlockVolume,
  Player,
} from "@minecraft/server";

// Six 100-second steps. Keep progress in the block so chunk unloads don't reset it.
const STAGE = "minere:incubation";
const HATCHLINGS: Record<string, { typeId: string; spawnEvent: string }> = {
  "minere:lizord_egg": { typeId: "minere:lizord", spawnEvent: "minere:hatch" },
  "minere:white_lizord_egg": {
    typeId: "minere:lizord",
    spawnEvent: "minere:hatch_white",
  },
  "minere:netherzord_egg": {
    typeId: "minere:netherzord",
    spawnEvent: "minere:hatch_nether",
  },
};

export const lizordEgg: BlockCustomComponent = {
  onTick({ block, dimension }) {
    const stage = Number(block.permutation.getAllStates()[STAGE]);
    const next =
      stage + (block.below()?.typeId === "minecraft:moss_block" ? 2 : 1);
    const position = block.bottomCenter();
    if (next < 6) {
      block.setPermutation(
        BlockPermutation.resolve(block.typeId, { [STAGE]: next }),
      );
      if (Math.floor(next / 2) !== Math.floor(stage / 2)) {
        dimension.playSound("block.sniffer_egg.crack", position);
      }
      return;
    }

    const { typeId, spawnEvent } = HATCHLINGS[block.typeId];
    dimension.spawnEntity(typeId, position, {
      spawnEvent,
      initialPersistence: true,
    });
    block.setType("minecraft:air");
    dimension.playSound("block.sniffer_egg.hatch", position);
  },
};

// Worldgen templates omit saved actors. Manual structure loads already have the guard.
function activateNest(block: Block) {
  if (block.typeId !== "minere:lizord_nest") {
    return;
  }
  const dimension = block.dimension;
  const location = block.above().bottomCenter();
  const states = block.permutation.getAllStates();
  const nether = states["minere:nether"];
  const type = nether ? "minere:netherzord" : "minere:lizord";
  const guards = dimension.getEntities({
    type,
    families: [nether ? "netherzord_guard" : "lizord_guard"],
    location,
    maxDistance: 3,
  });
  if (!guards.length) {
    dimension.spawnEntity(type, location, {
      spawnEvent: nether
        ? "minere:guard_nether_nest"
        : states["minere:white"]
          ? "minere:guard_white_nest"
          : "minere:guard_nest",
      initialPersistence: true,
    });
  }
  block.setType(nether ? "minecraft:netherrack" : "minecraft:coarse_dirt");
}

export const lizordNest: BlockCustomComponent = {
  onTick({ block }) {
    activateNest(block);
  },
};

// Structures crossing chunk borders can miss their first scheduled block tick.
// Search only near players within reach of a nest's generation band.
export function checkLizordNests({ dimension, location }: Player) {
  const nether = dimension.id === "minecraft:nether";
  if (!nether && dimension.id !== "minecraft:overworld") {
    return;
  }
  const x = Math.floor(location.x);
  const y = Math.floor(location.y);
  const z = Math.floor(location.z);
  const minY = Math.max(nether ? 32 : -64, y - 12);
  const maxY = Math.min(nether ? 104 : 0, y + 12);
  if (minY > maxY) {
    return;
  }
  const volume = new BlockVolume(
    { x: x - 16, y: minY, z: z - 16 },
    { x: x + 16, y: maxY, z: z + 16 },
  );
  const matches = dimension.getBlocks(
    volume,
    { includeTypes: ["minere:lizord_nest"] },
    true,
  );
  for (const pos of matches.getBlockLocationIterator()) {
    const block = dimension.getBlock(pos);
    if (block) {
      activateNest(block);
    }
  }
}
