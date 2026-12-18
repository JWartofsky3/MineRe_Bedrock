import { PhasedEnderPearl } from "./item/phased_ender_pearl.js";
import { EnderStrike } from "./item/ender_strike.js";
import { fireflyLamp } from "./block/firefly_lamp.js";
import { IceDagger } from "./item/ice_dagger.js";
import { VenomShank } from "./item/venom_shank.js";
import { customOre } from "./block/custom_ore.js";
import { teleporter } from "./block/teleporter.js";
import { Treecapitator } from "./item/treecapitator.js";
import {
  CustomAxe,
  CustomSword,
  CustomShovel,
  CustomPickaxe,
  CustomHoe,
} from "./item/custom_tools.js";
import { RoyalJelly } from "./item/royal_jelly.js";
import { Illumina } from "./item/illumina.js";
import { PlatformPath } from "./item/platform_path.js";
import { ghostPot } from "./block/ghost_pot.js";
import { Windforce } from "./item/windforce.js";
import { Firebrand } from "./item/firebrand.js";
import { Darkheart } from "./item/darkheart.js";
import { ElixirOfExperience } from "./item/elixir_of_experience.js";
import { SettingsBook } from "./item/settings_book.js";
import { Helper0 } from "./item/helpers/helper0.js";
import { Helper1 } from "./item/helpers/helper1.js";
import { Helper2 } from "./item/helpers/helper2.js";
import { Ghostwalker } from "./item/ghostwalker.js";
import { despawnBlock } from "./block/despawnBlock.js";
export function registerItems(data) {
  data.itemComponentRegistry.registerCustomComponent(
    "minere:elixir_of_experience",
    ElixirOfExperience,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:ender_strike",
    EnderStrike,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:illumina",
    Illumina,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:ice_dagger",
    IceDagger,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:venom_shank",
    VenomShank,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:windforce",
    Windforce,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:firebrand",
    Firebrand,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:darkheart",
    Darkheart,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:ghostwalker",
    Ghostwalker,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:royal_jelly",
    RoyalJelly,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:custom_sword",
    CustomSword,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:custom_axe",
    CustomAxe,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:custom_hoe",
    CustomHoe,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:custom_shovel",
    CustomShovel,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:custom_pickaxe",
    CustomPickaxe,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:treecapitator",
    Treecapitator,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:path",
    PlatformPath,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:phased_ender_pearl",
    PhasedEnderPearl,
  );
  data.itemComponentRegistry.registerCustomComponent(
    "minere:settings_book",
    SettingsBook,
  );
  data.itemComponentRegistry.registerCustomComponent("minere:helper0", Helper0);
  data.itemComponentRegistry.registerCustomComponent("minere:helper1", Helper1);
  data.itemComponentRegistry.registerCustomComponent("minere:helper2", Helper2);
}
export function registerBlocks(data) {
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
    "minere:ghost_pot",
    ghostPot,
  );
}
