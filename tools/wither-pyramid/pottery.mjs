import { nbt } from "./structure.mjs";

const SHERDS = [
  "skull", "burn", "danger", "blade", "mourner", "demon", "prize", "heartbreak",
  "brewer", "archer", "arms_up", "explorer",
];

const OFFERINGS = [
  ["minecraft:emerald", 1],
  ["minecraft:gold_nugget", 6],
  ["minere:emerald_shard", 3],
  ["minecraft:gold_ingot", 2],
  ["minecraft:diamond", 1],
];

// Keep the same decoration when regenerating assets, and let each jigsaw
// room selection determine which combination appears in a particular pyramid.
function patternSeed(id) {
  let seed = 0;
  for (const letter of id) {
    seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  }
  return seed;
}

function placePot(structure, x, z, seed, offering, motif) {
  const sherds = motif ? Array(4).fill(motif) : [0, 3, 5, 8].map((offset) => {
    const motif = SHERDS[(seed + offset) % SHERDS.length];
    const namespace = motif === "demon" ? "minere" : "minecraft";
    return `${namespace}:${motif}_pottery_sherd`;
  });
  const data = { id: "DecoratedPot", animation: nbt.byte(0), sherds };
  if (offering) {
    const [Name, count] = offering;
    data.item = { Name, Count: nbt.byte(count), Damage: nbt.short(0), WasPickedUp: nbt.byte(0) };
  }
  structure.set(x, 0, z, "minecraft:decorated_pot", { direction: seed % 4 }, data);
}

// Find a free position against the side walls. Leave the center lane, chest
// approaches and the interior of any iron/fence cells untouched.
function freePosition(structure, side, seed, reserved) {
  const [width, , depth] = structure.size;
  const x = side < 0 ? 0 : width - 1;
  for (let i = 0; i < depth - 2; i++) {
    const z = 1 + (seed + i) % (depth - 2);
    if (reserved.some(([px, pz]) => Math.abs(px - x) + Math.abs(pz - z) < 3)) {
      continue;
    }
    const approach = x - side;
    if (structure.get(x, 0, z) || structure.get(x, 1, z) ||
        structure.get(approach, 0, z) || structure.get(approach, 1, z)) {
      continue;
    }
    return [x, z];
  }
  return undefined;
}

export function addPottery(rooms) {
  let potIndex = 0;
  for (const { id, pool, structure } of rooms) {
    if (pool === "upper_entry" || pool === "middle_encounter" ||
        /_(ghost|ghost_room|caged_golem|corrupted_golem|prison|lava_well)$/.test(id)) {
      continue;
    }
    const reserved = [];
    const seed = patternSeed(id);
    const bottom = pool === "bottom_chamber";
    if (id.endsWith("_demon_hall") || id.endsWith("_vampire_sanctum")) {
      // Leave the approach to the demon hall treasure chest open.
      const z = Math.floor(structure.size[2] / 2) + (id.endsWith("_demon_hall") ? 3 : 0);
      if (structure.get(1, 0, z) || structure.get(1, 1, z)) {
        throw new Error(`Demon pot is obstructed in ${id}`);
      }
      placePot(structure, 1, z, seed, undefined, "minere:demon_pottery_sherd");
      reserved.push([1, z]);
    }
    for (const side of bottom ? [-1, 1, -1, 1] : [-1, 1]) {
      const position = freePosition(structure, side, seed + reserved.length * 3, reserved);
      if (!position) {
        continue;
      }
      const offering = potIndex % 5 === 4 ? OFFERINGS[Math.floor(potIndex / 5) % OFFERINGS.length] : undefined;
      placePot(structure, ...position, seed + reserved.length * 7, offering);
      reserved.push(position);
      potIndex++;
    }
  }
}
