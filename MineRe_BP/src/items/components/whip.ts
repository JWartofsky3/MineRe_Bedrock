import {
  AABB,
  DataDrivenEntityTriggerAfterEvent,
  Entity,
  EntityDamageCause,
  EntityHurtBeforeEvent,
  EntitySwingSource,
  PlayerSwingStartAfterEvent,
  EntityComponentTypes,
  EquipmentSlot,
  ItemStack,
  ItemComponentTypes,
  ItemCustomComponent,
  Player,
  Vector3,
  system,
} from "@minecraft/server";
import { throwEntity } from "entities/functions/throw";
import { Elephant } from "entities/mobs/Elephant";
import { showHint } from "items/staves/staffHints";
import { DEFAULT_BLOCKED, lifesteal } from "entities/functions/lifesteal";
import { isAlive, isFamily, isFamilySet } from "entities/utilities/common";
import {
  addVector3,
  directionVector3,
  distVector3,
  multiplyVector3Number,
  subtractVector3,
} from "util/vector3Functions";
import { reduceDurability } from "./reduce_durability";

const MAX_REACH = 4;
const SLASH_RADIUS = 1.75;
const PATH_PADDING = 0.45;
const IMPACT_TICK = 3;
// Goblins and hunters can have the monster family without the mob family.
const WHIP_TARGETS = new Set(["mob", "monster", "goblin"]);
const PULLABLE = new Set(["minecraft:item", "minecraft:xp_orb"]);

function closestPoint({ center, extent }: AABB, point: Vector3): Vector3 {
  const result = { ...point };
  for (const axis of ["x", "y", "z"] as const) {
    result[axis] = Math.max(
      center[axis] - extent[axis],
      Math.min(center[axis] + extent[axis], point[axis]),
    );
  }
  return result;
}

// Intersect the whole lash segment with a slightly widened hitbox. A thin
// crosshair ray otherwise misses short mobs and gaps between moving targets.
function pathDistance(eye: Vector3, aim: Vector3, box: AABB, reach: number) {
  let near = 0;
  let far = reach;
  for (const axis of ["x", "y", "z"] as const) {
    const offset = box.center[axis] - eye[axis];
    const radius = box.extent[axis] + PATH_PADDING;
    const speed = aim[axis];
    if (Math.abs(speed) < 0.00001) {
      if (Math.abs(offset) > radius) {
        return;
      }
      continue;
    }
    const a = (offset - radius) / speed;
    const b = (offset + radius) / speed;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) {
      return;
    }
  }
  return Math.min(near + PATH_PADDING, far);
}

function visible(source: Player, eye: Vector3, target: Vector3) {
  const distance = distVector3(eye, target);
  return (
    distance < 0.01 ||
    !source.dimension.getBlockFromRay(eye, directionVector3(target, eye), {
      maxDistance: distance - 0.01,
    })
  );
}

function getImpact(source: Player, initialMountId?: string) {
  const eye = source.getHeadLocation();
  const aim = source.getViewDirection();
  const along = (distance: number) =>
    addVector3(eye, multiplyVector3Number(aim, distance));
  const block = source.getBlockFromViewDirection({ maxDistance: MAX_REACH });
  const reach = block
    ? Math.max(
        0,
        distVector3(eye, addVector3(block.block.location, block.faceLocation)) -
          0.05,
      )
    : MAX_REACH;
  // The player may have mounted something during the windup.
  const mountId = source.getComponent(EntityComponentTypes.Riding)
    ?.entityRidingOn?.id;
  let nearestMob: number | undefined;
  let nearestDrop: number | undefined;
  const candidates: { entity: Entity; box: AABB }[] = [];
  for (const entity of source.dimension.getEntities({
    location: along(reach / 2),
    maxDistance: reach / 2 + SLASH_RADIUS + 3,
    excludeTypes: ["minecraft:player"],
  })) {
    if (
      entity.id === source.id ||
      entity.id === mountId ||
      entity.id === initialMountId
    ) {
      continue;
    }
    const drop = PULLABLE.has(entity.typeId);
    if (!drop && (!isFamilySet(entity, WHIP_TARGETS) || !isAlive(entity))) {
      continue;
    }
    const box = entity.getAABB();
    candidates.push({ entity, box });
    // Drops are pulled at impact but never intercept a strike meant for a mob.
    const nearest = drop ? nearestDrop : nearestMob;
    const hit = pathDistance(eye, aim, box, reach);
    if (
      hit !== undefined &&
      (nearest === undefined || hit < nearest) &&
      visible(source, eye, closestPoint(box, along(hit)))
    ) {
      if (drop) {
        nearestDrop = hit;
      } else {
        nearestMob = hit;
      }
    }
  }
  const point = along(nearestMob ?? nearestDrop ?? reach);
  const targets = candidates.filter(({ box }) => {
    const contact = closestPoint(box, point);
    return (
      distVector3(contact, point) <= SLASH_RADIUS &&
      visible(source, eye, contact)
    );
  });
  return { point, targets };
}

const WHIPS = new Map([
  ["minere:whip", { damage: 3, particle: "minere:whip_slash" }],
  ["minere:brutal_whip", { damage: 5, particle: "minere:whip_slash" }],
  ["minere:dark_whip", { damage: 4, particle: "minere:dark_whip_slash" }],
  ["minere:plasma_whip", { damage: 7, particle: "minere:plasma_whip_slash" }],
]);
const NO_LIFESTEAL = new Set(DEFAULT_BLOCKED);

// A vanilla melee hit would give the target damage immunity before the lash lands.
let applyingWhipDamage = false;

function damageWithWhip(target: Entity, player: Player, amount: number) {
  applyingWhipDamage = true;
  try {
    return target.applyDamage(amount, {
      cause: EntityDamageCause.entityAttack,
      damagingEntity: player,
    });
  } finally {
    applyingWhipDamage = false;
  }
}

export function onWhipMelee(event: EntityHurtBeforeEvent) {
  const { damagingEntity, cause, damagingProjectile } = event.damageSource;
  if (
    applyingWhipDamage ||
    event.cancel ||
    cause !== EntityDamageCause.entityAttack ||
    damagingProjectile ||
    damagingEntity?.typeId !== "minecraft:player"
  ) {
    return;
  }
  const hand = damagingEntity
    .getComponent(EntityComponentTypes.Equippable)
    ?.getEquipment(EquipmentSlot.Mainhand);
  if (WHIPS.has(hand?.typeId) && isFamilySet(event.hurtEntity, WHIP_TARGETS)) {
    event.cancel = true;
  }
}

function playWhipSound(player: Player, point: Vector3) {
  player.dimension.playSound("random.bow", point, { pitch: 1.6 });
}

function strike(source: Player, typeId: string, initialMountId?: string) {
  const whip = WHIPS.get(typeId);
  if (!whip) {
    return;
  }
  const { point, targets } = getImpact(source, initialMountId);
  const dimension = source.dimension;
  dimension.spawnParticle(whip.particle, point);
  playWhipSound(source, point);
  for (const { entity } of targets) {
    if (!entity.isValid) {
      continue;
    }
    if (PULLABLE.has(entity.typeId)) {
      const pull = multiplyVector3Number(
        subtractVector3(source.location, entity.location),
        0.13,
      );
      pull.y += 0.2;
      entity.applyImpulse(pull);
      continue;
    }
    const drain =
      typeId === "minere:dark_whip" && !isFamilySet(entity, NO_LIFESTEAL);
    if (!damageWithWhip(entity, source, whip.damage + (drain ? 2 : 0))) {
      continue;
    }
    if (drain && entity.isValid) {
      lifesteal(source, entity, { lifesteal: 1, subtractHealth: false });
    }
    if (isAlive(entity)) {
      if (typeId === "minere:plasma_whip") {
        entity.setOnFire(4);
      }
      throwEntity(source.location, entity, 0.8, 0.3);
    }
  }
}

const LIZORD_WINDUP = 11;
const NETHERZORD_WINDUP = 13;
// Match the natural Netherzord ranged attack's burst_shots and burst_interval.
const NETHERZORD_SHOTS = 3;
const BURST_INTERVAL = 8;
const LIZORD_COOLDOWN_TICKS = 2.5 * 20;
const MOUNTED_FACE = "minere:mounted_fireball_face";
const INHALING = 1;
const FIRING = 2;
const chargingLizords = new Set<string>();
const coolingLizords = new Set<string>();
const FIREBALL_HINT_COOLDOWN_TICKS = 20 * 60 * 2;

export function onLizordMounted({ entity }: DataDrivenEntityTriggerAfterEvent) {
  // The rider list is populated after the enter event.
  system.run(() => {
    if (!entity.isValid) {
      return;
    }
    const seat = entity.getComponent(EntityComponentTypes.Rideable);
    for (const rider of seat?.getRiders() ?? []) {
      if (rider.isValid && rider.typeId === "minecraft:player") {
        showHint(
          rider as Player,
          `hint.${entity.typeId}.riding_attack`,
          FIREBALL_HINT_COOLDOWN_TICKS,
        );
      }
    }
  });
}

function chargeLizordFireball(lizord: Entity, rider: Player) {
  const id = lizord.id;
  const netherzord = lizord.typeId === "minere:netherzord";
  const windup = netherzord ? NETHERZORD_WINDUP : LIZORD_WINDUP;
  let remaining = netherzord ? NETHERZORD_SHOTS : 1;
  let nextShot = windup;
  let fired = false;
  const start = system.currentTick;
  chargingLizords.add(id);
  lizord.triggerEvent("minere:start_mounted_charge");
  lizord.dimension.playSound("mob.lizord.warn", lizord.getHeadLocation(), {
    pitch: netherzord ? 1 : 1.17,
  });
  const timer = system.runInterval(() => {
    const elapsed = system.currentTick - start;
    const mounted =
      isAlive(lizord) && isAlive(rider) && riddenMob(rider)?.id === id;
    if (mounted && elapsed < nextShot) {
      // Keep the mouth open and pulse the eyes around each release.
      if (elapsed === nextShot - 4) {
        lizord.setProperty(MOUNTED_FACE, FIRING);
      } else if (
        nextShot > windup &&
        elapsed === nextShot - BURST_INTERVAL + 2
      ) {
        lizord.setProperty(MOUNTED_FACE, INHALING);
      }
      return;
    }
    if (mounted) {
      if (shootLizordFireball(lizord, rider)) {
        fired = true;
      }
      remaining--;
      if (remaining > 0) {
        nextShot += BURST_INTERVAL;
        return;
      }
    }
    system.clearRun(timer);
    chargingLizords.delete(id);
    if (lizord.isValid) {
      lizord.triggerEvent("minere:end_mounted_charge");
    }
    if (fired) {
      coolingLizords.add(id);
      system.runTimeout(() => coolingLizords.delete(id), LIZORD_COOLDOWN_TICKS);
    }
  }, 1);
}

function shootLizordFireball(lizord: Entity, rider: Player): boolean {
  const aim = rider.getViewDirection();
  const head = lizord.getHeadLocation();
  // Start ahead of the saddle even when looking straight up or down.
  const yaw = (rider.getRotation().y * Math.PI) / 180;
  const forward = { x: -Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  const dimension = lizord.dimension;
  const netherzord = lizord.typeId === "minere:netherzord";
  const reach = netherzord ? 2.2 : 1.6;
  if (dimension.getBlockFromRay(head, forward, { maxDistance: reach })) {
    return false;
  }
  const mouth = addVector3(head, multiplyVector3Number(forward, reach));
  // Script spawns lack the natural shooter's family filter.
  const fireball = dimension.spawnEntity("minere:lizord_fireball", mouth, {
    spawnEvent: netherzord
      ? "minere:mounted_netherzord"
      : "minecraft:entity_spawned",
  });
  const projectile = fireball.getComponent(EntityComponentTypes.Projectile);
  if (!projectile) {
    fireball.remove();
    return false;
  }
  projectile.owner = rider;
  projectile.shoot(multiplyVector3Number(aim, 1.8));
  dimension.playSound("mob.lizord.shoot", mouth);
  return true;
}

function riddenMob(player: Player) {
  const mount = player.getComponent(
    EntityComponentTypes.Riding,
  )?.entityRidingOn;
  return mount && isFamily(mount, "mob") ? mount : undefined;
}

function activateMount(mount: Entity, rider: Player) {
  if (mount.typeId === "minere:elephant") {
    Elephant.onControlledAttack(mount, rider);
    return;
  }
  if (
    mount.typeId === "minere:lizord" ||
    mount.typeId === "minere:netherzord"
  ) {
    if (chargingLizords.has(mount.id)) {
      return;
    }
    if (!coolingLizords.has(mount.id)) {
      chargeLizordFireball(mount, rider);
      return;
    }
  } else {
    damageWithWhip(mount, rider, 1);
  }
  if (isAlive(mount)) {
    mount.addEffect("speed", 120, { amplifier: 0, showParticles: false });
  }
}

export function onWhipSwing({
  player,
  heldItemStack,
  swingSource,
}: PlayerSwingStartAfterEvent) {
  if (
    !heldItemStack ||
    !WHIPS.has(heldItemStack.typeId) ||
    (swingSource !== EntitySwingSource.Attack &&
      swingSource !== EntitySwingSource.Mine &&
      swingSource !== EntitySwingSource.None)
  ) {
    return;
  }
  const held = player
    .getComponent(EntityComponentTypes.Equippable)
    ?.getEquipment(EquipmentSlot.Mainhand);
  if (held?.typeId === heldItemStack.typeId) {
    useWhip(player, held, riddenMob(player)?.id, "attack");
  }
}

function useWhip(
  source: Player,
  item: ItemStack,
  mountId: string | undefined,
  input: "attack" | "use",
) {
  const dimensionId = source.dimension.id;
  const typeId = item.typeId;
  item.getComponent(ItemComponentTypes.Cooldown)?.startCooldown(source);
  // Left-click already plays the player's native arm swing.
  if (input === "use") {
    source.playAnimation("animation.minere.whip.swing");
  }
  reduceDurability(source, item, 1);

  system.runTimeout(() => {
    if (!isAlive(source) || source.dimension.id !== dimensionId) {
      return;
    }
    if (input === "attack" || !mountId) {
      strike(source, typeId, mountId);
      return;
    }
    // A mounted use stays a command even if the rider dismounts mid-swing.
    playWhipSound(source, source.location);
    const mount = riddenMob(source);
    if (
      mount &&
      mount.id === mountId &&
      mount.typeId !== "minecraft:player" &&
      isAlive(mount)
    ) {
      activateMount(mount, source);
    }
  }, IMPACT_TICK);
}

// Let Bedrock resolve block and entity interactions before falling back to item use.
export const Whip: ItemCustomComponent = {
  onUse({ source, itemStack }) {
    if (itemStack && source.isValid) {
      useWhip(source, itemStack, riddenMob(source)?.id, "use");
    }
  },
};
