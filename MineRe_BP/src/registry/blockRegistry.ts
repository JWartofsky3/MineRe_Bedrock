import { StartupEvent } from "@minecraft/server";
import { shadowAltar } from "block/shadowAltar";
import { fireflyLamp } from "block/firefly_lamp";
import { customOre } from "block/custom_ore";
import { teleporter } from "block/teleporter";
import { ghostPot } from "block/ghost_pot";
import { despawnBlock } from "block/despawnBlock";
import { icicleBreak } from "block/icicleBreak";
import { stairs } from "block/stairs";
import { enderonBlock } from "block/enderonBlock";
import { enderSorter } from "block/enderSorter";
import { lizordEgg, lizordNest } from "block/lizordEgg";

export function registerBlocks(data: StartupEvent) {
  data.blockComponentRegistry.registerCustomComponent(
    "minere:lizord_nest",
    lizordNest,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:lizord_egg",
    lizordEgg,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:shadow_altar",
    shadowAltar,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:firefly_lamp",
    fireflyLamp,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:despawn_block",
    despawnBlock,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:custom_ore",
    customOre,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:teleporter",
    teleporter,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:enderon_block",
    enderonBlock,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:ender_sorter",
    enderSorter,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:ghost_pot",
    ghostPot,
  );
  data.blockComponentRegistry.registerCustomComponent(
    "minere:icicle_break",
    icicleBreak,
  );
  data.blockComponentRegistry.registerCustomComponent("minere:stairs", stairs);
}
