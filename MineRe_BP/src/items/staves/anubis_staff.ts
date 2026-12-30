import {
  Entity,
  EntityDamageCause,
  GameMode,
  ItemUseBeforeEvent,
  Player,
  system,
  Vector3,
} from "@minecraft/server";
import { findItemInContainer } from "items/components/item_utils";
import { reduceDurability } from "items/components/reduce_durability";
import { isAlive } from "mob/mob_utils";
import { spawnParticleIfInBounds } from "particles/spawnParticleIfInBounds";
import {
  addVector3,
  normalizeVector3,
  directionVector3,
  distVector3,
  multiplyVector3Number as scale,
} from "util/vector3Functions";
import { getBlockIfAvailable } from "util/worldBounds";
import { showHint } from "./staffHints";

export function useAnubisStaff({ source, itemStack }: ItemUseBeforeEvent) {
  if (itemStack.typeId !== "minere:anubis_staff") {
    return;
  }
  const direction = source.getViewDirection();
  system.run(() => {
    if (!isAlive(source)) {
      return;
    }
    const inventory = source.getComponent("minecraft:inventory").container;
    const staff = inventory.getItem(source.selectedSlotIndex);
    if (staff?.typeId !== itemStack.typeId) {
      return;
    }
    const cooldown = staff.getComponent("minecraft:cooldown");
    if (cooldown.getCooldownTicksRemaining(source)) {
      return;
    }
    if (source.getGameMode() !== GameMode.Creative) {
      const slot = findItemInContainer(inventory, "minere:dark_charge");
      if (slot < 0) {
        source.playSound("item.amethyst_staff.error");
        showHint(source, "hint.minere:staff.anubis.ammo");
        return;
      }
      const ammo = inventory.getItem(slot);
      if (ammo.amount === 1) {
        inventory.setItem(slot, undefined);
      } else {
        ammo.amount--;
        inventory.setItem(slot, ammo);
      }
    }
    cooldown.startCooldown(source);
    reduceDurability(source, staff, 1);
    launchDarkOrb(source, source.getHeadLocation(), direction, "creatures");
  });
}

export function vulnerable(player: Player) {
  return (
    [GameMode.Survival, GameMode.Adventure].includes(player.getGameMode()) &&
    isAlive(player)
  );
}

const ORB_ID = "minere:anubis_orb";
const MAX_HITS = 3;
const REHIT_TICKS = 12;
const ORB_RADIUS = 0.45;

export function launchDarkOrb(
  owner: Entity,
  origin: Vector3,
  direction: Vector3,
  prey: Entity | "creatures",
) {
  const dimension = owner.dimension;
  const playerCast = prey === "creatures";
  const speed = playerCast ? 0.76 : 0.56;
  const nextHit = new Map<string, number>();
  let position = origin;
  let age = 0;
  let hits = 0;
  let reboundUntil = 0;
  let target: Entity | undefined = prey === "creatures" ? undefined : prey;
  let orb: Entity;
  dimension.playSound("mob.anubis.cast", origin);

  function eligible(e: Entity) {
    if (
      !isAlive(e) ||
      e.id === owner.id ||
      e.dimension.id !== dimension.id ||
      e.typeId === ORB_ID
    ) {
      return false;
    }
    if (e instanceof Player) {
      return !playerCast && vulnerable(e);
    }
    if (prey !== "creatures") {
      return e.id === prey.id;
    }
    return (
      e.typeId !== "minecraft:armor_stand" &&
      !e.getComponent("minecraft:projectile")
    );
  }

  function seek() {
    if (prey !== "creatures" && eligible(prey)) {
      return prey;
    }
    const query = { location: position, maxDistance: 24 };
    const candidates = playerCast
      ? dimension.getEntities({
          ...query,
          excludeFamilies: ["inanimate", "player", "projectile"],
        })
      : dimension.getPlayers(query);
    let closest: Entity | undefined;
    let best = Infinity;
    for (const e of candidates) {
      if (!eligible(e)) {
        continue;
      }
      // Prefer fresh prey, but turn back for another pass against a lone enemy.
      const distance = distVector3(e.location, position);
      const score = distance + ((nextHit.get(e.id) ?? 0) > age ? 24 : 0);
      if (score < best) {
        best = score;
        closest = e;
      }
    }
    return closest;
  }

  function finish() {
    if (orb?.isValid) {
      orb.remove();
    }
  }

  function advance() {
    if (orb && !isAlive(orb)) {
      spawnParticleIfInBounds(dimension, "minere:anubis_spark", position);
      finish();
      return;
    }
    if (++age > 100 || !isAlive(owner) || owner.dimension.id !== dimension.id) {
      finish();
      return;
    }
    if (age > reboundUntil && (!target || !eligible(target))) {
      target = seek();
    }
    if (target) {
      const head = target.getHeadLocation();
      const aim = { ...head, y: (head.y * 3 + target.location.y) / 4 };
      const distance = distVector3(aim, position);
      if (age > 1 && distance < 0.9 && age >= (nextHit.get(target.id) ?? 0)) {
        nextHit.set(target.id, age + REHIT_TICKS);
        target.applyDamage(playerCast ? 14 : 9, {
          cause: EntityDamageCause.magic,
          damagingEntity: owner,
        });
        dimension.playSound("item.dark_staff.whoosh", position);
        if (++hits >= MAX_HITS) {
          finish();
          return;
        }
        // Pull away before diving again so the victim can swat the orb.
        direction = normalizeVector3({
          x: -direction.x,
          y: 0.16,
          z: -direction.z,
        });
        reboundUntil = age + 4;
        target = undefined;
      } else if (age > 3 && age > reboundUntil && distance > 0.01) {
        const desired = directionVector3(aim, position);
        direction = normalizeVector3(
          addVector3(scale(direction, 0.18), scale(desired, 0.82)),
        );
      }
    }
    position = addVector3(position, scale(direction, speed));
    const block = getBlockIfAvailable(dimension, position);
    if (!block || (!block.isAir && !block.isLiquid)) {
      finish();
      return;
    }
    const feet = { ...position, y: position.y - ORB_RADIUS };
    if (!orb) {
      orb = dimension.spawnEntity(ORB_ID, feet);
    } else if (!orb.tryTeleport(feet)) {
      finish();
      return;
    }
    spawnParticleIfInBounds(dimension, ORB_ID, position);
    system.runTimeout(advance, 1);
  }
  advance();
}
