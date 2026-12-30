import {
  Entity,
  EntityComponentTypes,
  EntityHurtAfterEvent,
  system,
  world,
} from "@minecraft/server";
import { RegisterableEvent } from "events/CustomEvent";

const AGGRESSOR = "minere:goblin_aggressor";
const UNTIL = "minere:goblin_alarm_until";
const GOBLINS = [
  "minere:goblin",
  "minere:goblin_trader",
  "minere:goblin_villager",
  "minere:goblin_king",
  "minere:goblin_mercenary",
];

// Native target filters check this tag, including on newly summoned guards.
// Keep the deadline on the attacker so unloading can't leave a permanent tag.
function checkAlarm(attacker: Entity): void {
  if (!attacker.isValid || !attacker.hasTag(AGGRESSOR)) {
    return;
  }
  const deadline = attacker.getDynamicProperty(UNTIL);
  const remaining =
    typeof deadline === "number" ? deadline - world.getAbsoluteTime() : 0;
  if (remaining > 0) {
    system.runTimeout(() => checkAlarm(attacker), remaining);
    return;
  }
  attacker.removeTag(AGGRESSOR);
  attacker.setDynamicProperty(UNTIL, undefined);
}

function raiseAlarm({
  damage,
  damageSource,
  hurtEntity,
}: EntityHurtAfterEvent) {
  if (damage <= 0) {
    return;
  }
  const projectile = damageSource.damagingProjectile;
  const attacker =
    (projectile?.isValid
      ? projectile.getComponent(EntityComponentTypes.Projectile)?.owner
      : undefined) ?? damageSource.damagingEntity;
  if (!attacker?.isValid || GOBLINS.includes(attacker.typeId)) {
    return;
  }
  attacker.setDynamicProperty(UNTIL, world.getAbsoluteTime() + 30 * 20);
  if (attacker.addTag(AGGRESSOR)) {
    checkAlarm(attacker);
    hurtEntity.dimension.playSound("mob.goblin.angry", hurtEntity.location);
  }
}

export class GoblinAlarmEvent implements RegisterableEvent {
  register(): void {
    world.afterEvents.entityHurt.subscribe(raiseAlarm, {
      entityTypes: GOBLINS,
    });
    world.afterEvents.entityLoad.subscribe(({ entity }) => checkAlarm(entity));
    world.afterEvents.playerSpawn.subscribe(({ player }) => checkAlarm(player));
  }
}
