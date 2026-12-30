import { world, system } from "@minecraft/server";
// ───────────────────────── Imports: Registry / Settings ─────────────────────────
import { checkLizordNests } from "./block/lizordEgg.js";
import { registerBlocks } from "./registry/blockRegistry.js";
import { onLizordMounted, onWhipMelee, onWhipSwing } from "./items/components/whip.js";
import { registerItems } from "./registry/itemRegistry.js";
import { registerCustomEntities } from "./registry/customEntityRegistry.js";
import { ARMOR_WEIGHT, giveGuideOnInitialSpawn, initializeWorldSettings, } from "./settings.js";
// ───────────────────────── Imports: Player ─────────────────────────
import { healFromItem } from "./player/healFromItem.js";
import { playerHungerHeal } from "./player/playerHungerHeal.js";
import { armorWeight } from "./player/armorWeight.js";
import { preventAnimalArmorUse, removePlayerBodyArmor } from "./player/removeBodyArmor.js";
import { getItemLoreSyncInterval, syncItemLore } from "./items/itemLore.js";
import { checkStaffEquipHint } from "./items/staves/staffHints.js";
// ───────────────────────── Imports: Items ─────────────────────────
import { useAmethystStaff } from "./items/staves/amethyst_staff.js";
import { useEchoStaff } from "./items/staves/echo_staff.js";
import { useFireStaff } from "./items/staves/fire_staff.js";
import { useBlasterStaff } from "./items/staves/blaster_staff.js";
import { useIceStaff } from "./items/staves/ice_staff.js";
import { fireInfintyBowAfter } from "./items/components/infinity_bow.js";
import { offHandTreecapitate } from "./items/components/treecapitator.js";
import { onAxeUse, onShovelUse, onHoeUse } from "./items/components/custom_tools.js";
// ───────────────────────── Imports: Blocks ─────────────────────────
import { blockDropItem } from "./block/blockDropItem.js";
import { sendTeleporterPlacementHint } from "./block/teleporter.js";
import { sendEnderSorterPlacementHint } from "./block/enderSorter.js";
// ───────────────────────── Imports: Mobs / AI ─────────────────────────
import { skeletonStrafe } from "./mob/skeleton_strafe.js";
import { matchParent } from "./events/spawning/babySpawnMatchParent.js";
// ───────────────────────── Imports: World / Weather ─────────────────────────
import { runEndStorms } from "./weather/end_storm.js";
import { useEmeraldStaff } from "./items/staves/emerald_staff.js";
import { useAnubisStaff } from "./items/staves/anubis_staff.js";
import { useDarkStaff } from "./items/staves/dark_staff.js";
import { RegisterCustomEvents } from "./registry/eventRegistry.js";
import { initializeGuideDiscovery } from "./guide/discovery.js";
import { initializeGuideEquipmentDiscovery } from "./guide/equipmentDiscovery.js";
import { initializeGuideAchievements } from "./guide/achievements.js";
// ───────────────────────── Constants ─────────────────────────
export const DEFAULT_TICK = 20;
// ───────────────────────── Startup ─────────────────────────
system.beforeEvents.startup.subscribe((data) => {
    registerItems(data);
    registerBlocks(data);
    registerCustomEntities();
    RegisterCustomEvents();
    initializeWorldSettings();
});
giveGuideOnInitialSpawn();
initializeGuideDiscovery();
initializeGuideEquipmentDiscovery();
initializeGuideAchievements();
// ───────────────────────── Item Events ─────────────────────────
world.afterEvents.playerSwingStart.subscribe(onWhipSwing);
world.beforeEvents.entityHurt.subscribe(onWhipMelee);
world.afterEvents.itemReleaseUse.subscribe(fireInfintyBowAfter);
world.afterEvents.itemCompleteUse.subscribe(healFromItem);
world.beforeEvents.itemUse.subscribe(preventAnimalArmorUse);
world.beforeEvents.itemUse.subscribe((data) => {
    useAmethystStaff(data);
    useEchoStaff(data);
    useFireStaff(data);
    useBlasterStaff(data);
    useEmeraldStaff(data);
    useAnubisStaff(data);
    useDarkStaff(data);
    useIceStaff(data);
});
// ───────────────────────── Player Events ─────────────────────────
world.afterEvents.entityHealthChanged.subscribe(playerHungerHeal);
world.afterEvents.playerBreakBlock.subscribe((data) => {
    offHandTreecapitate(data);
    blockDropItem(data);
});
world.afterEvents.playerPlaceBlock.subscribe((data) => {
    if (data.block.typeId === "minere:teleporter") {
        sendTeleporterPlacementHint(data.player);
    }
    if (data.block.typeId === "minere:ender_sorter") {
        sendEnderSorterPlacementHint(data.player);
    }
});
world.afterEvents.playerInteractWithBlock.subscribe((data) => {
    onHoeUse(data.player, data.itemStack, data.block);
    onShovelUse(data.player, data.itemStack, data.block);
    onAxeUse(data.player, data.itemStack, data.block);
});
// ───────────────────────── Entity Lifecycle ─────────────────────────
world.afterEvents.dataDrivenEntityTrigger.subscribe(onLizordMounted, {
    entityTypes: ["minere:lizord", "minere:netherzord"],
    eventTypes: ["minere:lizord_mounted"],
});
world.afterEvents.entitySpawn.subscribe((data) => {
    const entity = data.entity;
    if (!entity?.isValid)
        return;
    if (entity.typeId === "minecraft:arrow") {
        skeletonStrafe(entity, 0.5);
    }
    matchParent(entity);
});
// ───────────────────────── Ticking Systems ─────────────────────────
system.runInterval(removePlayerBodyArmor, 1);
system.runInterval(() => {
    if (!world.getDynamicProperty(ARMOR_WEIGHT)?.valueOf())
        return;
    world.getAllPlayers().forEach(armorWeight);
}, 1);
system.runInterval(() => {
    world.getAllPlayers().forEach(syncItemLore);
}, getItemLoreSyncInterval());
system.runInterval(() => {
    world.getAllPlayers().forEach(checkStaffEquipHint);
}, 1);
system.runInterval(() => {
    world.getAllPlayers().forEach(checkLizordNests);
}, DEFAULT_TICK);
runEndStorms();
