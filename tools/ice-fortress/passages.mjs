const brick = "packed_ice_bricks";

// A three-wide, four-high path stays clear beneath each stepped arch.
function arch(piece, z) {
  const [width, height] = piece.size;
  const mid = Math.floor(width / 2);
  for (const x of [mid - 3, mid + 3]) {
    piece.fill(x, 1, z, x, height - 2, z, brick);
    piece.set(x, 1, z, "blue_ice");
    piece.set(x, 4, z, "chiseled_packed_ice");
  }
  piece.fill(mid - 2, 6, z, mid + 2, height - 2, z, brick);
  for (const x of [mid - 2, mid + 2]) {
    piece.set(x, 5, z, brick);
  }
}

function hall(room, door, name, incoming, outgoing, drift, length = 11) {
  // Separate the broken outer exits from the crypt's two side chambers.

  const hall = room(name, 9, 9, length);
  door(hall, "north", 4, incoming, true);
  door(hall, "south", 4, outgoing);
  for (const z of [2, length - 3]) {
    arch(hall, z);
  }
  if (drift) {
    hall.fill(1, 1, 3, 2, 1, 6, "snow");
    hall.fill(1, 2, 4, 1, 2, 5, "snow");
    hall.fill(6, 1, 6, 7, 1, 7, "blue_ice");
    hall.set(7, 2, 7, "packed_ice");
  } else {
    for (const z of [3, length - 4]) {
      hall.fill(2, 0, z, 6, 0, z, brick);
    }
  }
  return hall;
}

// The first fork leads to two rotated copies of the outer fork.
function fork(room, door, name, exit, turn) {
  const piece = room(name, 11, 10, 11);
  door(piece, "north", 5, turn ? "outer_fork" : name, true);
  for (const side of turn ? [turn] : ["west", "east"]) {
    door(piece, side, 5, exit);
  }
  arch(piece, 2);
  if (name === "fork") {
    door(piece, "south", 5, "crypt");
  } else if (turn) {
    door(piece, "south", 5, "outpost");
  } else {
    piece.fill(3, 1, 8, 7, 7, 9, brick);
    piece.fill(4, 2, 8, 6, 6, 8, "blue_ice");
    piece.set(5, 4, 8, "chiseled_packed_ice");
  }
  for (const x of [2, 7]) {
    piece.fill(x, 1, 7, x + 1, 1, 8, "snow");
  }
}

// Retain an intact threshold, then progressively stop writing the shell.
// Structure void leaves both existing cave air and solid rock untouched.
function breach(room, door, name, side) {
  const piece = room(name, 11, 9, 11);
  door(piece, "north", 5, "breach", true);
  arch(piece, 2);
  for (let x = 0; x <= 10; x++) {
    const offset = (x - 5) * side;
    const end = 6 + Math.round(Math.sin(x * 1.7) + offset * 0.45);
    for (let y = 0; y < 9; y++) {
      const start = Math.max(3, end - Math.floor(y / 3));
      piece.fill(x, y, start, x, y, 10, "structure_void");
    }
  }
  // A jagged opening cuts the roof and one wall back to the last arch.
  const edge = 5 + side * 5;
  piece.fill(edge, 1, 3, edge, 7, 10, "structure_void");
  piece.fill(3, 6, 4, 7, 8, 10, "structure_void");
  for (const [dx, z, height] of [
    [-3, 3, 3],
    [-2, 4, 2],
    [2, 3, 1],
  ]) {
    const x = 5 + side * dx;
    piece.fill(x, 1, z, x, height, z, brick);
    piece.set(x, height + 1, z, "snow");
  }
}

export function buildPassages(room, door, entry, encounter) {
  door(entry, "south", 4, "approach");
  const ribs = hall(room, door, "approach_ribs", "approach", "fork", false);
  hall(room, door, "approach_drift", "approach", "fork", true);
  fork(room, door, "fork", "side_hall");
  const side = hall(room, door, "side_hall", "side_hall", "outer_fork", false, 17);
  hall(room, door, "long_hall", "side_hall", "outer_fork", true, 23);
  // Offset the ambushes from the centre aisle so players pass the arch
  // before the Zombear appears beside them. The snowdrift approach stays safe.
  const ambush = { spawnEvent: "minere:spawn_cold" };
  encounter(ribs, "minere:zombear", 6.5, 5.5, 4, true, ambush);
  encounter(side, "minere:zombear", 2.5, 10.5, 4, true, ambush);
  fork(room, door, "outer_fork", "breach");
  fork(room, door, "west_turn", "breach", "west");
  fork(room, door, "east_turn", "breach", "east");
  breach(room, door, "breach_left", -1);
  breach(room, door, "breach_right", 1);
  return {
    approach: ["approach_ribs", "approach_drift"],
    fork: ["fork"],
    side_hall: ["side_hall", "long_hall"],
    outer_fork: ["outer_fork", "west_turn", "east_turn"],
    breach: ["breach_left", "breach_right"],
  };
}
