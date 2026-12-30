import {
  Block,
  BlockCustomComponent,
  BlockPermutation,
  EntityComponentTypes,
  EquipmentSlot,
  GameMode,
  Vector3,
} from "@minecraft/server";
import { getBlockIfAvailable } from "util/worldBounds";
import { spawnParticleIfInBounds } from "particles/spawnParticleIfInBounds";

const ALTAR = "minere:shadow_altar";
const ACTIVE = "minere:activated";
const MEDALLION = "minere:shadow_medallion";
const BOSS = "minere:anubis";
const offsets = [-9, 9];

function activated(block: Block) {
  return block.permutation.getAllStates()[ACTIVE] === true;
}

// At any rotation the four altars form an 18-block square, level with the
// red seal in the central platform. Never count activations across pyramids.
function findArena(origin: Block) {
  const { dimension, x, y, z } = origin;
  for (const dx of offsets) {
    for (const dz of offsets) {
      const center = { x: x + dx, y, z: z + dz };
      if (
        getBlockIfAvailable(dimension, center)?.typeId !==
        "minecraft:chiseled_red_sandstone"
      ) {
        continue;
      }
      const altars: Block[] = [];
      for (const a of offsets) {
        for (const b of offsets) {
          const block = getBlockIfAvailable(dimension, {
            x: center.x + a,
            y,
            z: center.z + b,
          });
          if (block?.typeId === ALTAR) {
            altars.push(block);
          }
        }
      }
      if (altars.length === 4) {
        return { center, altars };
      }
    }
  }
}

function clearForBoss(block: Block, center: Vector3) {
  // Anubis is 1.25 blocks wide and 3.375 blocks tall.
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      for (let y = 1; y <= 4; y++) {
        if (
          !getBlockIfAvailable(block.dimension, {
            x: center.x + x,
            y: center.y + y,
            z: center.z + z,
          })?.isAir
        ) {
          return false;
        }
      }
    }
  }
  return true;
}

export const shadowAltar: BlockCustomComponent = {
  onPlayerInteract({ block, player }) {
    if (
      !player ||
      activated(block) ||
      player.getGameMode() === GameMode.Spectator
    ) {
      return;
    }
    const hint = (key: string) =>
      player.onScreenDisplay.setActionBar({
        translate: "ritual.minere." + key,
      });
    const slot = player
      .getComponent(EntityComponentTypes.Equippable)
      ?.getEquipmentSlot(EquipmentSlot.Mainhand);
    const item = slot?.getItem();
    if (!slot || item?.typeId !== MEDALLION) {
      hint("offer");
      return;
    }
    const arena = findArena(block);
    if (!arena) {
      hint("incomplete");
      return;
    }
    const { center, altars } = arena;
    const { dimension } = block;
    const location = { x: center.x + 0.5, y: center.y + 1, z: center.z + 0.5 };
    if (
      dimension.getEntities({ type: BOSS, location, maxDistance: 30 }).length
    ) {
      hint("present");
      return;
    }
    const count = altars.filter(activated).length + 1;
    const complete = count === 4;
    if (complete && !clearForBoss(block, center)) {
      hint("blocked");
      return;
    }

    // Resolve before spending the medallion. The fourth offer synchronously
    // summons and clears the group, so another player cannot finish it twice.
    const state = BlockPermutation.resolve(ALTAR, { [ACTIVE]: !complete });
    if (complete) {
      let boss;
      try {
        boss = dimension.spawnEntity(BOSS, location);
      } catch (error) {
        console.warn("[Desert Pyramid] Anubis summon failed", error);
        hint("incomplete");
        return;
      }
      if (!boss.isValid) {
        return;
      }
      for (const altar of altars) {
        altar.setPermutation(state);
      }
    } else {
      block.setPermutation(state);
    }
    if (player.getGameMode() !== GameMode.Creative) {
      if (item.amount === 1) {
        slot.setItem(undefined);
      } else {
        item.amount--;
        slot.setItem(item);
      }
    }
    player.onScreenDisplay.setActionBar({
      rawtext: [
        { translate: "item.minere:shadow_medallion.name" },
        { text: "  " + count + "/4" },
      ],
    });
    dimension.playSound(
      complete ? "mob.anubis.summon" : "random.orb",
      complete ? location : block.center(),
    );
    for (const altar of complete ? altars : [block]) {
      spawnParticleIfInBounds(dimension, "minere:anubis_spark", {
        x: altar.x + 0.5,
        y: altar.y + 1.15,
        z: altar.z + 0.5,
      });
    }
  },
};
