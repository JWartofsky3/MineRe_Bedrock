import {
  EntityComponentTypes,
  ItemLockMode,
  ItemStack,
  Player,
} from "@minecraft/server";

// Check the entire price before accepting a deal. Keep this synchronous so that
// inventory changes and competing hire requests can't interleave with payment.
export function payGoblin(
  player: Player,
  itemType: string,
  amount: number,
  accept: () => boolean | number,
): boolean {
  const inventory = player.getComponent(
    EntityComponentTypes.Inventory,
  )?.container;
  if (!inventory || !Number.isSafeInteger(amount) || amount < 1) {
    return false;
  }

  const stacks: [number, ItemStack][] = [];
  let available = 0;
  for (let i = 0; i < inventory.size && available < amount; i++) {
    const item = inventory.getItem(i);
    if (item?.typeId !== itemType || item.lockMode !== ItemLockMode.none) {
      continue;
    }
    stacks.push([i, item]);
    available += item.amount;
  }
  if (available < amount) {
    return false;
  }
  // A group hire may settle for less than the quote if a tame fails.
  const accepted = accept();
  let due = typeof accepted === "number" ? accepted : accepted ? amount : 0;
  if (!Number.isSafeInteger(due) || due < 1 || due > amount) {
    return false;
  }
  for (const [index, item] of stacks) {
    if (due < item.amount) {
      item.amount -= due;
      inventory.setItem(index, item);
      break;
    }
    due -= item.amount;
    inventory.setItem(index, undefined);
    if (!due) {
      break;
    }
  }
  return true;
}
