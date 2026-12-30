import { ItemCustomComponent } from "@minecraft/server";

export const Helper1: ItemCustomComponent = {
  onUse(arg) {
    const player = arg.source;
    const anchorY = Math.floor(player.getHeadLocation().y) + 50;

    player.sendMessage(`Placing Wither Pyramid at Y=${anchorY}...`);
    const result = player.runCommand(
      `place jigsaw minere:wither_pyramid_v2/main_1_1 minere:wither_pyramid_v2_start 6 ~ ${anchorY} ~ false true`,
    );
    player.sendMessage(`Placement command successCount: ${result.successCount}`);
  },
};
