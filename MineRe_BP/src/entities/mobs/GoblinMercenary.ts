import {
  DimensionTypes,
  Entity,
  EntityComponentTypes,
  EntityEquippableComponent,
  Container,
  EquipmentSlot,
  GameMode,
  ItemComponentTypes,
  ItemLockMode,
  ItemStack,
  Player,
  PlayerInteractWithEntityBeforeEvent,
  RawMessage,
  system,
  world,
} from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BaseCustomEntity } from "entities/BaseCustomEntity";
import { randomGoblinName } from "entities/goblinNames";
import {
  getTameable,
  isTamed,
  isTamedBy,
} from "entities/helpers/commandableCompanion";
import { payGoblin } from "entities/helpers/payGoblin";
import { isAlive } from "mob/mob_utils";
import {
  COMMAND_RANGE,
  createCompanionMessenger,
  isWithinCommandRange,
} from "entities/helpers/companionMessages";
import {
  addMovementButton,
  isMovement,
  createFollowerMovement,
  Movement,
} from "entities/helpers/followerMovement";

const TYPE = "minere:goblin_mercenary";
const PRICE_KEY = "minere:hire_price";
const GROUP_RADIUS = 16;
const movement = createFollowerMovement("goblin_mercenary");
const { send: say } = createCompanionMessenger({
  commandRange: COMMAND_RANGE,
  nameColor: "§a",
  nameTranslationKey: `entity.${TYPE}.name`,
});
const BAND_COLOR = "minere:band_color";
const DYES = [
  "white",
  "orange",
  "magenta",
  "light_blue",
  "yellow",
  "lime",
  "pink",
  "gray",
  "light_gray",
  "cyan",
  "purple",
  "blue",
  "brown",
  "green",
  "red",
  "black",
].map((color) => `minecraft:${color}_dye`);

const ORDERS = {
  monsters: "minere:enable_attack_monsters",
  defend: "minere:enable_attack_only_owner_target",
  mount: "minere:mount_up",
  dismount: "minere:dismount",
  pickup: "minere:enable_item_pickup",
  stop: "minere:disable_item_pickup",
};
type Order = Movement | keyof typeof ORDERS | "chest" | "swap";
const icons = {
  monsters: "textures/items/iron_sword",
  defend: "textures/ui/shield",
  mount: "textures/items/saddle",
  dismount: "textures/ui/horse_exit",
  chest: "textures/blocks/chest_front",
  pickup: "textures/items/hopper",
  stop: "textures/blocks/barrier",
  swap: "textures/ui/icon_recipe_equipment",
  head: "textures/items/iron_helmet",
  chestplate: "textures/items/iron_chestplate",
  legs: "textures/items/iron_leggings",
  feet: "textures/items/iron_boots",
  armor: "textures/items/armor_stand",
  mainhand: "textures/items/iron_sword",
  offhand: "textures/items/empty_armor_slot_shield",
  all: "textures/ui/icon_multiplayer",
  one: "textures/guide/monsters/goblin",
  leave: "textures/blocks/barrier",
};

const ARMOR = [
  EquipmentSlot.Head,
  EquipmentSlot.Chest,
  EquipmentSlot.Legs,
  EquipmentSlot.Feet,
];
const GEAR = {
  head: [EquipmentSlot.Head],
  chestplate: [EquipmentSlot.Chest],
  legs: [EquipmentSlot.Legs],
  feet: [EquipmentSlot.Feet],
  armor: ARMOR,
  mainhand: [EquipmentSlot.Mainhand],
  offhand: [EquipmentSlot.Offhand],
};

function label(key: string, ...values: (string | number)[]): RawMessage {
  const translate = `ui.minere.goblin_mercenary.${key}`;
  return values.length
    ? { translate, with: values.map(String) }
    : { translate };
}

function hirePrice(mob: Entity): number {
  const existing = mob.getDynamicProperty(PRICE_KEY);
  if (typeof existing === "number") {
    return existing;
  }
  const price = 3 + Math.floor(Math.random() * 6);
  mob.setDynamicProperty(PRICE_KEY, price);
  return price;
}

function company(speaker: Entity): Entity[] {
  const around = speaker.dimension.getEntities({
    type: TYPE,
    location: speaker.location,
    maxDistance: GROUP_RADIUS,
  });
  return [
    speaker,
    ...around.filter(
      (mob) => mob.id !== speaker.id && isAlive(mob) && !isTamed(mob),
    ),
  ];
}

function quote(members: Entity[]) {
  const total = members.reduce((sum, mob) => sum + hirePrice(mob), 0);
  const savings = members.length > 1 ? Math.floor(total / 4) : 0;
  return { cost: total - savings, savings };
}

async function offerService(player: Player, speaker: Entity): Promise<void> {
  const members = company(speaker);
  const price = hirePrice(speaker);
  const { cost: total, savings } = quote(members);
  const form = new ActionFormData()
    .title(speaker.nameTag || { translate: `entity.${TYPE}.name` })
    .body(label("offer", price))
    .button(label("hire", price), "textures/items/emerald");
  if (members.length > 1) {
    form.button(label("hire_all", members.length, total, savings), icons.all);
  }
  form.button(label("leave"), icons.leave);
  const response = await form.show(player);
  const group = members.length > 1 && response.selection === 1;
  if (
    response.canceled ||
    (!group && response.selection !== 0) ||
    !canTalk(player, speaker)
  ) {
    return;
  }
  if (isTamed(speaker)) {
    say(player, speaker, label("busy"));
    return;
  }
  // Never substitute a new arrival for a mercenary in the accepted quote.
  const recruits = group ? members : [speaker];
  if (group) {
    const nearby = new Set(company(speaker).map((mob) => mob.id));
    if (
      nearby.size !== members.length ||
      members.some((mob) => !isAlive(mob) || !nearby.has(mob.id))
    ) {
      say(player, speaker, label("changed"));
      return;
    }
  }
  const cost = group ? total : price;
  const hired: Entity[] = [];
  let attempted = false;
  const paid = payGoblin(player, "minecraft:emerald", cost, () => {
    attempted = true;
    for (const mob of recruits) {
      if (!hireMercenary(player, mob)) {
        break;
      }
      hired.push(mob);
    }
    // Only bill recruits that actually joined if Bedrock rejects a tame.
    return quote(hired).cost;
  });
  if (!paid) {
    say(player, speaker, attempted ? label("changed") : label("poor", cost));
    return;
  }
  say(
    player,
    speaker,
    group ? label("joined", hired.length, quote(hired).cost) : label("hired"),
  );
}

function canTalk(player: Player, entity: Entity): boolean {
  return (
    isAlive(player) && isAlive(entity) && isWithinCommandRange(player, entity)
  );
}

export const MERCENARY_ROLES = [
  "swordsman",
  "crossbowman",
  "gatherer",
  "archer",
  "bombardier",
] as const;
export type MercenaryRole = (typeof MERCENARY_ROLES)[number];

const weapons: Record<MercenaryRole, string | undefined> = {
  swordsman: "minecraft:iron_sword",
  crossbowman: "minecraft:crossbow",
  gatherer: undefined,
  archer: "minecraft:bow",
  bombardier: "minere:bomb",
};

// The held-item controller selects combat behavior, including after gear swaps.
function equipRecruit(entity: Entity, role: MercenaryRole): boolean {
  const gear =
    entity.getComponent(EntityComponentTypes.Equippable) ??
    storedEquipment(entity);
  const weapon = weapons[role];
  if (
    !gear?.setEquipment(
      EquipmentSlot.Mainhand,
      weapon ? new ItemStack(weapon) : undefined,
    )
  ) {
    return false;
  }
  if (role === "gatherer") {
    entity.triggerEvent("minere:prepare_gatherer");
  }
  return true;
}

export function hireMercenary(
  player: Player,
  entity: Entity,
  role?: MercenaryRole,
): boolean {
  if (
    !isAlive(player) ||
    !isAlive(entity) ||
    entity.typeId !== TYPE ||
    isTamed(entity)
  ) {
    return false;
  }
  // Roaming mercenaries keep their original gear when hired directly.
  if (role && !equipRecruit(entity, role)) {
    return false;
  }
  if (!getTameable(entity)?.tame(player)) {
    return false;
  }
  if (!entity.hasComponent(EntityComponentTypes.IsTamed)) {
    entity.triggerEvent("minere:on_take_command");
  }
  entity.nameTag = randomGoblinName();
  return true;
}

export class GoblinMercenary extends BaseCustomEntity {
  private readonly talking = new Set<string>();

  constructor() {
    super(TYPE);
  }

  onBeforePlayerInteractWithEntity(
    event: PlayerInteractWithEntityBeforeEvent,
  ): void {
    if (event.cancel) {
      return;
    }
    const { player, target, itemStack } = event;
    const dye = DYES.indexOf(itemStack?.typeId);
    // Keep stored equipment out of the cargo the owner can withdraw.
    if (
      player.isSneaking &&
      dye < 0 &&
      isTamedBy(target, player) &&
      hasChest(target)
    ) {
      event.cancel = true;
      system.run(() => {
        if (canTalk(player, target) && isTamedBy(target, player)) {
          collectCargo(player, target);
        }
      });
      return;
    }
    event.cancel = true;
    const id = player.id;
    if (this.talking.has(id)) {
      return;
    }
    this.talking.add(id);
    system.run(() => {
      interact(player, target, dye)
        .catch((error) =>
          console.warn(`Goblin mercenary interaction failed: ${error}`),
        )
        .finally(() => this.talking.delete(id));
    });
  }
}

function hasChest(entity: Entity): boolean {
  return entity.hasComponent(EntityComponentTypes.IsChested);
}

function dyeBands(player: Player, entity: Entity, dye: number): void {
  const hand = player
    .getComponent(EntityComponentTypes.Equippable)
    ?.getEquipmentSlot(EquipmentSlot.Mainhand);
  if (
    hand?.getItem()?.typeId !== DYES[dye] ||
    hand.lockMode !== ItemLockMode.none ||
    entity.getProperty(BAND_COLOR) === dye
  ) {
    return;
  }
  if (player.getGameMode() !== GameMode.Creative) {
    if (hand.amount > 1) {
      hand.amount--;
    } else {
      hand.setItem(undefined);
    }
  }
  entity.setProperty(BAND_COLOR, dye);
}

async function interact(
  player: Player,
  entity: Entity,
  dye: number,
): Promise<void> {
  if (!canTalk(player, entity)) {
    return;
  }
  if (!isTamed(entity)) {
    return offerService(player, entity);
  }
  const title = entity.nameTag || { translate: `entity.${TYPE}.name` };
  if (!isTamedBy(entity, player)) {
    say(player, entity, label("busy"));
    return;
  }
  if (dye >= 0) {
    dyeBands(player, entity, dye);
    return;
  }

  const owned = (mob: Entity) => isAlive(mob) && isTamedBy(mob, player);
  let squad = DimensionTypes.getAll()
    .flatMap((dimension) =>
      world.getDimension(dimension.typeId).getEntities({ type: TYPE }),
    )
    .filter(owned);
  if (squad.length > 1) {
    const response = await new ActionFormData()
      .title(title)
      .body(label("orders"))
      .button(label("all", squad.length), icons.all)
      .button(label("one"), icons.one)
      .show(player);
    if (response.canceled || !canTalk(player, entity) || !owned(entity)) {
      return;
    }
    squad = response.selection === 0 ? squad.filter(owned) : [entity];
  } else {
    squad = [entity];
  }

  const orders: Order[] = [
    "follow",
    "hold",
    "patrol",
    "monsters",
    "defend",
    "mount",
    "dismount",
  ];
  const needed = squad.filter((mob) => !hasChest(mob)).length;
  if (needed) {
    orders.push("chest");
  }
  if (needed < squad.length) {
    orders.push("pickup", "stop");
  }
  orders.push("swap");
  const form = new ActionFormData().title(title).body(label("hint"));
  for (const order of orders) {
    if (isMovement(order)) {
      addMovementButton(form, order, label(order));
    } else {
      form.button(
        order === "chest" ? label(order, needed) : label(order),
        icons[order],
      );
    }
  }
  const response = await form.show(player);
  const order = orders[response.selection];
  if (
    !order ||
    response.canceled ||
    !canTalk(player, entity) ||
    !owned(entity)
  ) {
    return;
  }
  squad = squad.filter(owned);
  if (order === "swap") {
    return swapMenu(player, entity, squad);
  }
  if (order === "chest") {
    const recipients = squad.filter((mob) => !hasChest(mob));
    if (
      recipients.length &&
      !payGoblin(player, "minecraft:chest", recipients.length, () => {
        for (const mob of recipients) {
          mob.triggerEvent("minere:equip_chest");
        }
        return true;
      })
    ) {
      say(player, entity, label("need_chests", recipients.length));
      return;
    }
  } else {
    for (const mob of squad) {
      if ((order === "pickup" || order === "stop") && !hasChest(mob)) {
        continue;
      }
      if (isMovement(order)) {
        movement.set(mob, order);
        continue;
      }
      mob.triggerEvent(ORDERS[order]);
      if (order === "dismount") {
        const mount = mob.getComponent(
          EntityComponentTypes.Riding,
        )?.entityRidingOn;
        mount?.getComponent(EntityComponentTypes.Rideable)?.ejectRider(mob);
      }
    }
  }
  say(player, entity, label(`reply.${order}`));
}

async function swapMenu(
  player: Player,
  speaker: Entity,
  squad: Entity[],
): Promise<void> {
  // A player's equipped stack can only be traded with one recipient at a time.
  let target = speaker;
  if (squad.length > 1) {
    const form = new ActionFormData()
      .title(label("swap"))
      .body(label("choose"));
    for (const mob of squad) {
      form.button(
        mob.nameTag || { translate: `entity.${TYPE}.name` },
        icons.one,
      );
    }
    const response = await form.show(player);
    target = squad[response.selection];
    if (
      response.canceled ||
      !canTalk(player, speaker) ||
      !isAlive(target) ||
      !isTamedBy(target, player)
    ) {
      return;
    }
  }
  const form = new ActionFormData().title(label("swap")).body(label("gear"));
  for (const key of Object.keys(GEAR) as (keyof typeof GEAR)[]) {
    form.button(label(key), icons[key]);
  }
  const response = await form.show(player);
  const slots = Object.values(GEAR)[response.selection];
  if (
    !slots ||
    response.canceled ||
    !canTalk(player, speaker) ||
    !isAlive(target) ||
    !isTamedBy(target, player)
  ) {
    return;
  }
  const success = swapGear(player, target, slots);
  say(player, target, label(success ? "done" : "failed"));
}

function swapGear(
  player: Player,
  target: Entity,
  slots: EquipmentSlot[],
): boolean {
  const mine = player.getComponent(EntityComponentTypes.Equippable);
  const theirs =
    target.getComponent(EntityComponentTypes.Equippable) ??
    storedEquipment(target);
  if (!mine || !theirs) {
    return false;
  }
  type Write = [
    gear: GearAccess,
    slot: EquipmentSlot,
    original: ItemStack | undefined,
    next: ItemStack | undefined,
  ];
  const writes: Write[] = [];
  for (const slot of slots) {
    const a = mine.getEquipment(slot);
    const b = theirs.getEquipment(slot);
    if (!a && !b) {
      continue;
    }
    for (const item of [a, b]) {
      if (
        item &&
        (item.lockMode !== ItemLockMode.none ||
          (ARMOR.includes(slot) &&
            item
              .getComponent(ItemComponentTypes.Enchantable)
              ?.hasEnchantment("minecraft:binding")))
      ) {
        return false;
      }
    }
    writes.push([theirs, slot, b, a], [mine, slot, a, b]);
  }

  // Keep All Armor atomic, including when a particular slot rejects the item.
  let applied = 0;
  try {
    for (const [gear, slot, , item] of writes) {
      if (!gear.setEquipment(slot, item)) {
        return false;
      }
      applied++;
    }
    return true;
  } catch (error) {
    console.warn(`Goblin gear rejected: ${error}`);
    return false;
  } finally {
    if (applied < writes.length) {
      while (applied > 0) {
        const [gear, slot, original] = writes[--applied];
        gear.setEquipment(slot, original);
      }
    }
  }
}

type GearAccess = Pick<
  EntityEquippableComponent,
  "getEquipment" | "setEquipment"
>;
const equipmentPaths = {
  [EquipmentSlot.Head]: ["slot.armor.head", "iron_helmet", "chainmail_helmet"],
  [EquipmentSlot.Chest]: [
    "slot.armor.chest",
    "iron_chestplate",
    "chainmail_chestplate",
  ],
  [EquipmentSlot.Legs]: [
    "slot.armor.legs",
    "iron_leggings",
    "chainmail_leggings",
  ],
  [EquipmentSlot.Feet]: ["slot.armor.feet", "iron_boots", "chainmail_boots"],
  [EquipmentSlot.Mainhand]: ["slot.weapon.mainhand", "iron_sword", "bow"],
  [EquipmentSlot.Offhand]: ["slot.weapon.offhand"],
};

function gearKey(slot: string): string {
  return "minere:gear_" + slot.toLowerCase();
}

function collectCargo(player: Player, mob: Entity): void {
  const pack = mob.getComponent(EntityComponentTypes.Inventory)?.container;
  const bag = player.getComponent(EntityComponentTypes.Inventory)?.container;
  if (!pack || !bag) {
    return;
  }
  const reserved = new Set(
    Object.keys(equipmentPaths).map((slot) =>
      mob.getDynamicProperty(gearKey(slot)),
    ),
  );
  for (let i = 0; i < pack.size; i++) {
    if (!reserved.has(i) && pack.getItem(i)) {
      pack.transferItem(i, bag);
    }
  }
  say(player, mob, label("collected"));
}

// Bedrock 1.26.70 exposes player equipment but no Equippable on this mob.
// Keep the original stack (including custom data) in its inventory and use
// replaceitem for the active weapon/armor. Only initial loot needs detection.
function storedEquipment(mob: Entity): GearAccess | undefined {
  const pack = mob.getComponent(EntityComponentTypes.Inventory)?.container;
  if (!pack) {
    return;
  }
  return {
    getEquipment(slot) {
      const index = mob.getDynamicProperty(gearKey(slot));
      if (typeof index === "number") {
        return index < 0 ? undefined : pack.getItem(index);
      }
      const [path, ...defaults] = equipmentPaths[slot];
      for (const id of defaults) {
        if (
          mob.runCommand(
            `testfor @s[hasitem={item=minecraft:${id},location=${path}}]`,
          ).successCount
        ) {
          return new ItemStack("minecraft:" + id);
        }
      }
      return undefined;
    },
    setEquipment(slot, item) {
      const key = gearKey(slot);
      const previous = mob.getDynamicProperty(key);
      let index = typeof previous === "number" ? previous : -1;
      if (item && index < 0) {
        index = emptySlot(pack);
        if (index < 0) {
          return false;
        }
      }
      const path = equipmentPaths[slot][0];
      const id = item?.typeId ?? "minecraft:air";
      if (
        !mob.runCommand(
          `replaceitem entity @s ${path} 0 ${id} ${item?.amount ?? 1}`,
        ).successCount
      ) {
        return false;
      }
      if (index >= 0) {
        pack.setItem(index, item);
      }
      mob.setDynamicProperty(key, item ? index : -1);
      return true;
    },
  };
}

function emptySlot(pack: Container): number {
  for (let i = pack.size - 1; i >= 0; i--) {
    if (!pack.getItem(i)) {
      return i;
    }
  }
  return -1;
}
