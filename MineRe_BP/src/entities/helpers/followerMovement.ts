import { Entity, RawMessage } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { isTamed } from "entities/helpers/commandableCompanion";

export const followerIcons = {
  follow: "textures/items/string",
  stop_following: "textures/blocks/barrier",
  hold: "textures/items/iron_ingot",
  patrol: "textures/items/feather",
  settings: "textures/items/repeater",
  command: "textures/items/name_tag",
};

export type Movement = "follow" | "hold" | "patrol";
export function isMovement(order: string): order is Movement {
  return order === "follow" || order === "hold" || order === "patrol";
}

type MovementButton = Movement | "stop_following";

export function addMovementButton(
  form: ActionFormData,
  action: MovementButton,
  label: RawMessage,
): void {
  form.button(label, followerIcons[action]);
}

// Keep the existing per-species property names so old saves retain orders.
export function createFollowerMovement(
  species: string,
  patrolEvent = "minere:at_ease",
) {
  const followKey = `minere:${species}_follow_owner_enabled`;
  const patrolKey = `minere:${species}_patrol_enabled`;
  const events = {
    follow: "minere:follow_owner",
    hold: "minere:stay_here",
    patrol: patrolEvent,
  };

  function current(entity: Entity): Movement {
    if (isTamed(entity) && entity.getDynamicProperty(followKey) === true) {
      return "follow";
    }
    return entity.getDynamicProperty(patrolKey) === false ? "hold" : "patrol";
  }

  function set(entity: Entity, action: Movement): void {
    entity.triggerEvent(events[action]);
    entity.setDynamicProperty(followKey, action === "follow");
    entity.setDynamicProperty(patrolKey, action === "patrol");
  }

  function addToggles(form: ActionFormData, entity: Entity) {
    const mode = current(entity);
    const first = mode === "follow" ? "stop_following" : "follow";
    const second = mode === "patrol" ? "hold" : "patrol";
    const prefix = `ui.minere.${species}.button.`;
    addMovementButton(form, first, { translate: prefix + first });
    addMovementButton(form, second, {
      translate: prefix + (second === "hold" ? "hold_position" : second),
    });
    return [first, second] as const;
  }

  function applyToggle(entity: Entity, action: MovementButton): string {
    set(entity, action === "stop_following" ? "patrol" : action);
    const reply = {
      follow: "following",
      stop_following: "stop_following",
      hold: "holding_position",
      patrol: "patrolling",
    };
    return `message.minere.${species}.${reply[action]}`;
  }

  function sync(entity: Entity): void {
    entity.triggerEvent(events[current(entity)]);
  }

  return { current, set, sync, addToggles, applyToggle };
}
