import { EntityHurtAfterEvent, Vector3 } from "@minecraft/server";
import { BaseCustomEntity } from "entities/BaseCustomEntity";
import { blinkOnHurt } from "entities/helpers/blinkOnHurt";

const BLINK_CHANCE = 0.25;
const MIN_PLAYER_DISTANCE = 6;

export class ZombieCrocman extends BaseCustomEntity {
  constructor() {
    super("minere:zombie_crocman");
  }

  onEntityHurt(event: EntityHurtAfterEvent) {
    if (Math.random() >= BLINK_CHANCE) {
      return;
    }

    let playerPositions: Vector3[] | undefined;
    blinkOnHurt(event, ({ x, y, z }, mob) => {
      playerPositions ??= mob.dimension
        .getPlayers()
        .map((player) => player.location);
      return playerPositions.every(
        (p) => Math.hypot(x - p.x, y - p.y, z - p.z) >= MIN_PLAYER_DISTANCE,
      );
    });
  }
}
