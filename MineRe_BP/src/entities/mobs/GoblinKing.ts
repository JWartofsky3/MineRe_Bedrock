import {
  Entity,
  EntityHurtAfterEvent,
  Player,
  PlayerInteractWithEntityAfterEvent,
  RawMessage,
  world,
} from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { BaseCustomEntity } from "entities/BaseCustomEntity";
import { randomGoblinName } from "entities/goblinNames";
import { blinkOnHurt } from "entities/helpers/blinkOnHurt";
import { payGoblin } from "entities/helpers/payGoblin";
import {
  hireMercenary,
  MERCENARY_ROLES,
  MercenaryRole,
} from "entities/mobs/GoblinMercenary";
import { isAlive } from "entities/utilities/common";
import { findValidLocation } from "functions/area/findValidLocation";
import { distVector3 } from "util/vector3Functions";

const CITIES = [
  "Grubmire",
  "Sloeward",
  "Greasemourne",
  "Ironbarrow",
  "Smoglinger",
  "Gruqazzakh",
  "Rintru Klaendum",
  "Xhusz Krovird",
  "Khonkoqith",
  "Glaad Brava",
  "Ironhaven",
  "Bonebarrow",
  "Cheekrot",
  "Quillfall",
  "Emberrot",
  "Starugh Zakith",
  "Risizzuhk",
  "Theg Qrildaig",
  "Thiunkor",
  "Costrull",
];

const NEXT_GUARDS = "minere:next_royal_guards";
const IN_COMBAT = "minere:king_in_combat";
const BASE_FEE = "minere:royal_base_fee";
const MAX_FEE = 12;
const ROSTER = "minere:royal_roster";
const CAPACITY = 10;
const HOUR_MS = 60 * 60 * 1000;
const roleIcons: Record<MercenaryRole, string> = {
  swordsman: "textures/items/iron_sword",
  crossbowman: "textures/items/crossbow_standby",
  gatherer: "textures/blocks/chest_front",
  archer: "textures/items/bow_standby",
  bombardier: "textures/items/minere/bomb",
};

type Roster = { roles: MercenaryRole[]; lastHour: number };

function recruitFee(king: Entity, stock: number): number {
  let base = king.getDynamicProperty(BASE_FEE);
  if (typeof base !== "number") {
    base = 3 + Math.floor(Math.random() * 6);
    king.setDynamicProperty(BASE_FEE, base);
  }
  // Full ranks cost the base fee. The last recruit costs the maximum.
  const scarcity = (CAPACITY - Math.max(1, stock)) / (CAPACITY - 1);
  return Math.round(base + (MAX_FEE - base) * scarcity);
}

function saveRoster(king: Entity, roster: Roster): void {
  king.setDynamicProperty(ROSTER, JSON.stringify(roster));
}

// Catch up unloaded kings without a polling timer. Discard hours spent at capacity.
function royalRoster(king: Entity): Roster {
  const now = Date.now();
  const saved = king.getDynamicProperty(ROSTER);
  if (typeof saved !== "string") {
    const roster = { roles: [...MERCENARY_ROLES], lastHour: now };
    saveRoster(king, roster);
    return roster;
  }
  const roster: Roster = JSON.parse(saved);
  const hours = Math.floor((now - roster.lastHour) / HOUR_MS);
  if (hours > 0) {
    for (let i = 0; i < hours && roster.roles.length < CAPACITY; i++) {
      const index = Math.floor(Math.random() * MERCENARY_ROLES.length);
      roster.roles.push(MERCENARY_ROLES[index]);
    }
    roster.lastHour += hours * HOUR_MS;
    saveRoster(king, roster);
  }
  return roster;
}

function label(key: string, ...values: number[]): RawMessage {
  const translate = `ui.minere.goblin_king.${key}`;
  return values.length
    ? { translate, with: values.map(String) }
    : { translate };
}

function prepareKing({ entity }: { entity: Entity }): void {
  royalRoster(entity);
  if (!entity.nameTag) {
    const city = CITIES[Math.floor(Math.random() * CITIES.length)];
    entity.nameTag = `${randomGoblinName()} King of ${city}`;
  }
}

function spawnBesideKing(
  king: Entity,
  typeId: string,
  spawnEvent?: string,
): Entity | undefined {
  const dimension = king.dimension;
  const location = findValidLocation({
    dimension,
    origin: king.location,
    attempts: 12,
    minHorizontalDistance: 1.5,
    maxHorizontalDistance: 4,
    centerOnBlock: true,
    groundSearch: { minOffset: -2, maxOffset: 0 },
    clearance: { width: 1, height: 2, requireGround: true },
    isValidCandidate: (spot) =>
      !dimension.getEntities({ location: spot, maxDistance: 0.8 }).length,
  });
  if (!location) {
    return;
  }
  return dimension.spawnEntity(
    typeId,
    location,
    spawnEvent ? { spawnEvent } : undefined,
  );
}

function callGuards(king: Entity): void {
  const now = world.getAbsoluteTime();
  const next = king.getDynamicProperty(NEXT_GUARDS);
  if (typeof next === "number" && now < next) {
    return;
  }
  // Limit reinforcements even if the attacker keeps the king in combat.
  const guards = king.dimension.getEntities({
    location: king.location,
    maxDistance: 32,
    type: "minere:goblin",
    tags: ["minere:royal_guard"],
  });
  for (const spawnEvent of ["spawn_adult_knight", "spawn_adult_melee"]) {
    if (guards.length >= 4) {
      break;
    }
    const guard = spawnBesideKing(king, "minere:goblin", spawnEvent);
    if (guard) {
      guard.addTag("minere:royal_guard");
      guards.push(guard);
    }
  }
  king.setDynamicProperty(NEXT_GUARDS, now + 20 * 20);
}

function canTalk(king: Entity, player: Player): boolean {
  if (
    !isAlive(king) ||
    !isAlive(player) ||
    player.dimension.id !== king.dimension.id ||
    distVector3(player.location, king.location) > 10
  ) {
    return false;
  }
  if (king.getProperty(IN_COMBAT)) {
    player.sendMessage(label("busy"));
    return false;
  }
  return true;
}

function recruit(king: Entity, player: Player, role: MercenaryRole): boolean {
  const goblin = spawnBesideKing(king, "minere:goblin_mercenary");
  if (!goblin) {
    return false;
  }
  try {
    if (hireMercenary(player, goblin, role)) {
      return true;
    }
  } catch (error) {
    console.warn(`Goblin King failed to recruit ${role}: ${error}`);
  }
  if (goblin.isValid) {
    goblin.remove();
  }
  return false;
}

async function offerRecruits(
  king: Entity,
  player: Player,
  key: string,
  stage: "free" | "paid",
): Promise<void> {
  const { roles } = royalRoster(king);
  const quote = recruitFee(king, roles.length);
  const form = new ActionFormData()
    .title(king.nameTag)
    .body(label(stage, quote, roles.length, CAPACITY));
  for (const role of MERCENARY_ROLES) {
    const count = roles.filter((entry) => entry === role).length;
    form.button(label(role, count), roleIcons[role]);
  }
  const result = await form
    .button(label("leave"), "textures/blocks/barrier")
    .show(player);
  const role = MERCENARY_ROLES[result.selection];
  if (
    result.canceled ||
    !role ||
    !canTalk(king, player) ||
    player.getDynamicProperty(key) !== stage
  ) {
    return;
  }

  // Another player may have hired the last of this role while the menu was open.
  const roster = royalRoster(king);
  const slot = roster.roles.indexOf(role);
  if (!roles.includes(role) || slot < 0) {
    player.sendMessage(label("sold_out"));
    return;
  }
  const fee = recruitFee(king, roster.roles.length);
  if (stage === "paid" && fee > quote) {
    player.sendMessage(label("price_changed", fee));
    return;
  }
  let attempted = false;
  const accept = () => {
    attempted = true;
    return recruit(king, player, role);
  };
  if (
    stage === "free"
      ? accept()
      : payGoblin(player, "minecraft:emerald", fee, accept)
  ) {
    roster.roles.splice(slot, 1);
    saveRoster(king, roster);
    player.setDynamicProperty(key, "paid");
  } else {
    player.sendMessage(label(attempted ? "failed" : "poor"));
  }
}

const QUESTS = {
  amethyst_shard: {
    min: 48,
    max: 64,
    item: "minecraft:amethyst_shard",
    icon: "textures/items/amethyst_shard",
  },
  emerald: {
    min: 8,
    max: 32,
    item: "minecraft:emerald",
    icon: "textures/items/emerald",
  },
  gold_ingot: {
    min: 16,
    max: 64,
    item: "minecraft:gold_ingot",
    icon: "textures/items/gold_ingot",
  },
  diamond: {
    min: 4,
    max: 8,
    item: "minecraft:diamond",
    icon: "textures/items/diamond",
  },
  bread: {
    min: 32,
    max: 64,
    item: "minecraft:bread",
    icon: "textures/items/bread",
  },
  ogre_head: {
    min: 1,
    max: 3,
    item: "minere:ogre_head",
    icon: "textures/guide/monsters/ogre",
  },
  ogre_skull: {
    min: 1,
    max: 3,
    item: "minere:ogre_skull",
    icon: "textures/items/bone",
  },
  wither_skeleton_skull: {
    min: 1,
    max: 3,
    item: "minecraft:wither_skeleton_skull",
    icon: "textures/ui/wither_effect",
  },
  redstone_block: {
    min: 7,
    max: 12,
    item: "minecraft:redstone_block",
    icon: "textures/blocks/redstone_block",
  },
};

type Quest = { id: keyof typeof QUESTS; amount: number };

const QUEST_COUNT = 3;

function rollQuests(): Quest[] {
  const choices = Object.keys(QUESTS) as Quest["id"][];
  const quests: Quest[] = [];
  while (quests.length < QUEST_COUNT) {
    const [id] = choices.splice(Math.floor(Math.random() * choices.length), 1);
    const { min, max } = QUESTS[id];
    quests.push({
      id,
      amount: min + Math.floor(Math.random() * (max - min + 1)),
    });
  }
  return quests;
}

async function audience(king: Entity, player: Player): Promise<void> {
  const key = `minere:royal_requests_${king.id}`;
  while (canTalk(king, player)) {
    let stage = player.getDynamicProperty(key);
    if (stage === undefined) {
      stage = JSON.stringify(rollQuests());
      player.setDynamicProperty(key, stage);
    }
    if (stage === "free" || stage === "paid") {
      return offerRecruits(king, player, key, stage);
    }

    const remaining: Quest[] = JSON.parse(stage as string);
    const form = new ActionFormData().title(king.nameTag);
    const rawtext: RawMessage[] = [
      label("progress", QUEST_COUNT - remaining.length, QUEST_COUNT),
    ];
    for (const { id, amount } of remaining) {
      const suffix = amount === 1 ? "_single" : "";
      rawtext.push({ text: "\n\n" }, label(`${id}_offer${suffix}`, amount));
      form.button(label(`${id}_give${suffix}`, amount), QUESTS[id].icon);
    }
    const result = await form
      .body({ rawtext })
      .button(label("leave"), "textures/blocks/barrier")
      .show(player);
    const selected = remaining[result.selection];
    if (
      result.canceled ||
      !selected ||
      !canTalk(king, player) ||
      player.getDynamicProperty(key) !== stage
    ) {
      return;
    }
    if (
      !payGoblin(player, QUESTS[selected.id].item, selected.amount, () => {
        remaining.splice(result.selection, 1);
        player.setDynamicProperty(
          key,
          remaining.length ? JSON.stringify(remaining) : "free",
        );
        return true;
      })
    ) {
      player.sendMessage(label("missing"));
      return;
    }
  }
}

export class GoblinKing extends BaseCustomEntity {
  constructor() {
    super("minere:goblin_king");
  }

  onEntitySpawn = prepareKing;
  onEntityLoad = prepareKing;

  onEntityHurt(event: EntityHurtAfterEvent): void {
    const { hurtEntity: king, damageSource, damage } = event;
    if (damage > 0 && isAlive(king) && isAlive(damageSource.damagingEntity)) {
      callGuards(king);
    }
    blinkOnHurt(event);
  }

  onPlayerInteractWithEntity({
    target,
    player,
  }: PlayerInteractWithEntityAfterEvent): void {
    audience(target, player).catch((error) =>
      console.error("Goblin King audience failed", error),
    );
  }
}
