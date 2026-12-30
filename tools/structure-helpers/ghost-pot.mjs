export function placeGhostPot(structure, x, y, z, direction) {
  structure.set(x, y, z, "minere:ghost_pot", {
    "minecraft:cardinal_direction": direction,
  });
}
