import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const categories = [
  { id: "monsters", icon: "textures/items/bone" },
  { id: "animals", icon: "textures/items/porkchop_raw" },
  { id: "world", icon: "textures/guide/blocks/grass_block" },
  { id: "trading", icon: "textures/items/emerald" },
] as const;

export function showVanillaTweaksPage(
  player: Player,
  onBack: () => void,
): void {
  const form = new ActionFormData().title({
    translate: "guide.minere.section.vanilla_tweaks",
  });
  for (const category of categories) {
    form.button(
      { translate: `guide.minere.vanilla_tweaks.${category.id}.title` },
      category.icon,
    );
  }
  form.button({ translate: "guide.minere.back" });

  form
    .show(player)
    .then((response) => {
      if (response.canceled || response.selection === categories.length) {
        onBack();
        return;
      }
      const category = categories[response.selection];
      if (category) {
        showVanillaTweakCategory(player, category.id, () =>
          showVanillaTweaksPage(player, onBack),
        );
      }
    })
    .catch((error) => console.error("Failed to show Vanilla Tweaks: " + error));
}

function showVanillaTweakCategory(
  player: Player,
  category: (typeof categories)[number]["id"],
  onBack: () => void,
): void {
  new ActionFormData()
    .title({ translate: `guide.minere.vanilla_tweaks.${category}.title` })
    .body({ translate: `guide.minere.vanilla_tweaks.${category}.body` })
    .button({ translate: "guide.minere.back" })
    .show(player)
    .then(() => onBack())
    .catch((error) =>
      console.error(
        `Failed to show Vanilla Tweaks category (${category}): ` + error,
      ),
    );
}
