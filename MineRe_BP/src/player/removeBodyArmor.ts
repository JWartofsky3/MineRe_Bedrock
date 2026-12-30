import {
  EntityComponentTypes,
  EntityEquippableComponent,
  EntityInventoryComponent,
  ItemUseBeforeEvent,
  world,
} from "@minecraft/server";
import { bodyEquipmentSlot } from "functions/optionalEngineApis";

const ANIMAL_ARMOR_IDS = new Set<string>([
  "minere:copper_bear_armor",
  "minere:gold_bear_armor",
  "minere:iron_bear_armor",
  "minere:diamond_bear_armor",
  "minere:netherite_bear_armor",
  "minere:enderon_bear_armor",
  "minere:indigon_bear_armor",
  "minere:copper_elephant_armor",
  "minere:gold_elephant_armor",
  "minere:iron_elephant_armor",
  "minere:diamond_elephant_armor",
  "minere:netherite_elephant_armor",
  "minere:enderon_elephant_armor",
  "minere:indigon_elephant_armor",
  "minere:copper_lizord_armor",
  "minere:gold_lizord_armor",
  "minere:iron_lizord_armor",
  "minere:diamond_lizord_armor",
  "minere:netherite_lizord_armor",
  "minere:enderon_lizord_armor",
  "minere:indigon_lizord_armor",
  "minere:enderon_horse_armor",
  "minere:indigon_horse_armor",
]);

/** Block self-equipping even on builds without EquipmentSlot.Body. */
export function preventAnimalArmorUse(event: ItemUseBeforeEvent): void {
  if (ANIMAL_ARMOR_IDS.has(event.itemStack.typeId)) {
    event.cancel = true;
  }
}

/** Moves equipped MineRe animal armor into inventory, or drops it when full. */
export function removePlayerBodyArmor(): void {
  if (bodyEquipmentSlot === undefined) {
    return;
  }
  for (const player of world.getAllPlayers()) {
    const equippable = player.getComponent(
      EntityComponentTypes.Equippable,
    ) as EntityEquippableComponent | undefined;
    const bodyItem = equippable?.getEquipment(bodyEquipmentSlot);
    if (!bodyItem || !ANIMAL_ARMOR_IDS.has(bodyItem.typeId)) {
      continue;
    }
    if (!equippable.setEquipment(bodyEquipmentSlot, undefined)) {
      continue;
    }

    const inventory = player.getComponent(
      EntityComponentTypes.Inventory,
    ) as EntityInventoryComponent | undefined;
    const container = inventory?.container;
    const remaining = container ? container.addItem(bodyItem) : bodyItem;
    if (remaining) {
      player.dimension.spawnItem(remaining, player.location);
    }
  }
}
