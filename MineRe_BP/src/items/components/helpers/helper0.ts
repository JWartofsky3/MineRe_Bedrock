import { ItemCustomComponent, Player } from "@minecraft/server";
import { testWitherRitual } from "events/spawning/summonWither";

export const Helper0: ItemCustomComponent = {
  onUse(arg) {
    if (!(arg.source instanceof Player)) {
      return;
    }

    const skull = arg.source.getBlockFromViewDirection({
      maxDistance: 16,
    })?.block;
    if (skull) {
      testWitherRitual(skull);
    }
  },
  onUseOn(arg) {
    if (arg.source instanceof Player) {
      testWitherRitual(arg.block);
    }
  },
};
