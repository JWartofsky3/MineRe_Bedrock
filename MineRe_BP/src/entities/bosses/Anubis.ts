import { Entity, EntityDamageCause, Vector3 } from "@minecraft/server";
import { isFamily } from "entities/utilities/common";
import { BaseCustomEntity } from "entities/BaseCustomEntity";
import { launchDarkOrb, vulnerable } from "items/staves/anubis_staff";
import { spawnParticleIfInBounds } from "particles/spawnParticleIfInBounds";
import {
  directionVector3,
  distVector3,
  multiplyVector3Number as scale,
  addVector3,
} from "util/vector3Functions";
import { getBlockIfAvailable } from "util/worldBounds";

const summons = [
  "minere:ghost",
  "minere:demon_skull",
  "minere:zombie_crocman",
  "minere:mummy",
  "minere:scorpion",
  "minecraft:parched",
];
const rotation = [
  "charge",
  "orb",
  "summon",
  "teleport",
  "slam",
  "charge",
  "orb",
  "teleport",
  "slam",
] as const;
const timer = "minere:attack_tick";
const phase = "minere:attack_phase";

function floor(boss: Entity, p: Vector3, depth = 10) {
  for (let i = 0; i <= depth; i++) {
    const block = getBlockIfAvailable(boss.dimension, { ...p, y: p.y - i });
    if (!block) {
      return;
    }
    if (!block.isAir && !block.isLiquid) {
      return { ...p, y: block.y + 1 };
    }
  }
}

function nearby(boss: Entity, center: Vector3, radius: number, height: number) {
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const spot = floor(
      boss,
      {
        x: center.x + Math.cos(a) * radius,
        y: center.y + 2,
        z: center.z + Math.sin(a) * radius,
      },
      6,
    );
    if (!spot || Math.abs(spot.y - center.y) > 3) {
      continue;
    }
    let clear = true;
    for (let j = 0; j < height; j++) {
      if (
        !getBlockIfAvailable(boss.dimension, { ...spot, y: spot.y + j })?.isAir
      ) {
        clear = false;
        break;
      }
    }
    if (clear) {
      return spot;
    }
  }
}

function ring(boss: Entity, radius: number) {
  const p = floor(boss, boss.location) ?? boss.location;
  for (let i = 0; i < 32; i++) {
    spawnParticleIfInBounds(boss.dimension, "minere:anubis_spark", {
      x: p.x + radius * Math.cos((i * Math.PI) / 16),
      y: p.y + 0.15,
      z: p.z + radius * Math.sin((i * Math.PI) / 16),
    });
  }
}

function summon(boss: Entity) {
  const dimension = boss.dimension;
  let count = dimension.getEntities({
    location: boss.location,
    maxDistance: 40,
    tags: ["minere:anubis_guard"],
  }).length;
  const start = Math.floor(Math.random() * summons.length);
  for (let i = 0; i < 3 && count < 6; i++) {
    const spot = nearby(boss, boss.location, 3 + i, 3);
    if (spot) {
      const guard = dimension.spawnEntity(
        summons[(start + i) % summons.length],
        spot,
      );
      guard.addTag("minere:anubis_guard");
      count++;
    }
  }
  dimension.playSound("mob.anubis.summon", boss.location);
}

// The model's eyes are 40.5 pixels above its feet. Let the head lead the
// shoulders when the target moves across the boss's field of view.
function faceTarget(boss: Entity, target: Entity, snap = false) {
  const eyes = target.getHeadLocation();
  const p = boss.location;
  const dx = eyes.x - p.x;
  const dz = eyes.z - p.z;
  const horizontal = Math.hypot(dx, dz);
  const degrees = 180 / Math.PI;
  const pitch = Math.atan2(p.y + 40.5 / 16 - eyes.y, horizontal) * degrees;
  const current = boss.getRotation().y;
  const yaw = horizontal < 0.01 ? current : Math.atan2(-dx, dz) * degrees;
  const delta = ((yaw - current + 540) % 360) - 180;
  const turn = snap ? delta : Math.max(-24, Math.min(24, delta));
  boss.setRotation({ x: 0, y: ((current + turn + 540) % 360) - 180 });
  boss.setProperty(
    "minere:look_yaw",
    Math.max(-45, Math.min(45, delta - turn)),
  );
  boss.setProperty("minere:look_pitch", Math.max(-40, Math.min(40, pitch)));
}

function blink(boss: Entity, target: Entity) {
  const from = boss.location;
  for (let i = 0; i < 5; i++) {
    const spot = nearby(boss, target.location, 2.5, 4);
    if (
      spot &&
      boss.tryTeleport({ ...spot, y: spot.y + 0.5 }, { checkForBlocks: true })
    ) {
      faceTarget(boss, target, true);
      boss.dimension.playSound("mob.anubis.cast", from);
      spawnParticleIfInBounds(
        boss.dimension,
        "minecraft:basic_smoke_particle",
        from,
      );
      ring(boss, 1.5);
      return;
    }
  }
}

export class Anubis extends BaseCustomEntity {
  constructor() {
    super("minere:anubis", { tick: 2 });
  }

  onTick(boss: Entity) {
    const p = boss.location;
    const dimension = boss.dimension;
    // Without gravity a golem's uppercut can carry Anubis out of the fight.
    // Keep the initial lift and horizontal knockback, then brake the ascent.
    const lift = boss.getVelocity().y;
    if (lift > 0.01) {
      boss.applyImpulse({ x: 0, y: -0.75 * lift, z: 0 });
    }
    const players = dimension
      .getPlayers({ location: p, maxDistance: 40 })
      .filter(vulnerable)
      .sort((a, b) => distVector3(a.location, p) - distVector3(b.location, p));
    const attacker = this.getTarget(boss);
    const golem =
      attacker &&
      (isFamily(attacker, "irongolem") ||
        isFamily(attacker, "golem") ||
        attacker.typeId === "minecraft:snow_golem")
        ? attacker
        : undefined;
    const target = golem ?? players[0];
    const tick = Number(boss.getDynamicProperty(timer) ?? 0);
    const index = Number(boss.getDynamicProperty(phase) ?? 0);
    const attack = rotation[index];
    if (!target) {
      if (
        boss.getProperty("minere:look_pitch") ||
        boss.getProperty("minere:look_yaw")
      ) {
        boss.setProperty("minere:look_pitch", 0);
        boss.setProperty("minere:look_yaw", 0);
      }
      if (tick) {
        boss.setDynamicProperty(timer, 0);
        boss.setProperty("minere:pose", "idle");
      }
      return;
    }
    const ground = floor(boss, p);
    const slamming = attack === "slam";
    const height = slamming ? (tick < 22 ? 3.6 : 0) : 1.1;
    const base = ground?.y ?? target.location.y;
    const y =
      p.y +
      Math.max(slamming ? -1.35 : -0.2, Math.min(0.35, base + height - p.y));
    const dist = distVector3(p, target.location);
    const drift =
      !slamming && dist > 10
        ? directionVector3(target.location, p)
        : { x: 0, y: 0, z: 0 };
    boss.tryTeleport(
      { x: p.x + drift.x * 0.19, y, z: p.z + drift.z * 0.19 },
      { checkForBlocks: true, keepVelocity: true },
    );
    faceTarget(boss, target);
    if (tick === 0) {
      boss.setProperty("minere:pose", attack);
    }
    if (slamming) {
      if (tick < 20 && tick % 6 === 0) {
        ring(boss, 5);
      }
      if (tick === 26 && ground && boss.location.y - ground.y < 0.6) {
        dimension.playSound("mob.anubis.slam", boss.location);
        for (const radius of [1, 3, 5]) {
          ring(boss, radius);
        }
        for (const victim of golem ? [...players, golem] : players) {
          const delta = distVector3(victim.location, boss.location);
          if (delta > 5 || victim.location.y > ground.y + 1.2) {
            continue;
          }
          victim.applyDamage(delta < 2.5 ? 16 : 10, {
            cause: EntityDamageCause.entityAttack,
            damagingEntity: boss,
          });
          const away = directionVector3(
            victim.getHeadLocation(),
            boss.location,
          );
          victim.applyKnockback({ x: away.x * 1.8, z: away.z * 1.8 }, 0.75);
        }
      }
    } else if (tick === 14 || (attack === "charge" && tick === 24)) {
      if (attack === "teleport") {
        blink(boss, target);
      } else if (attack === "summon") {
        summon(boss);
      } else {
        const origin = { ...boss.location, y: boss.location.y + 2.125 };
        const aim = target.getHeadLocation();
        const direction = directionVector3(aim, origin);
        if (attack === "orb") {
          launchDarkOrb(boss, origin, direction, target);
        } else {
          const muzzle = addVector3(origin, scale(direction, 0.8));
          if (getBlockIfAvailable(dimension, muzzle)?.isAir) {
            const projectile = dimension
              .spawnEntity("minere:dark_charge", muzzle)
              .getComponent("minecraft:projectile");
            projectile.owner = boss;
            projectile.gravity = 0;
            projectile.shoot(scale(direction, 0.85));
            dimension.playSound(
              tick === 14 ? "mob.anubis.cast" : "item.dark_staff.whoosh",
              muzzle,
            );
          }
        }
      }
    }
    if (tick === (slamming ? 44 : 28)) {
      boss.setProperty("minere:pose", "idle");
    }
    const finished = tick >= (slamming ? 54 : 44);
    boss.setDynamicProperty(timer, finished ? 0 : tick + 2);
    if (finished) {
      boss.setDynamicProperty(phase, (index + 1) % rotation.length);
    }
  }
}
