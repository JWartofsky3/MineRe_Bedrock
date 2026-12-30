import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Version used by the block palettes in the bundled Bedrock 1.26.30 structures.
const BLOCK_VERSION = 18168865;
const TAG = {
  end: 0,
  byte: 1,
  short: 2,
  int: 3,
  long: 4,
  float: 5,
  double: 6,
  string: 8,
  list: 9,
  compound: 10,
};
const tagged = Symbol('nbt');

// A structure restores saved component groups and attributes. Choose a concrete
// spawn variant for each template, then resolve its stats from the behavior pack.
const profiles = {
  'minere:mummy': { groups: [] },
  'minere:necromancer': { groups: ['minere:necromancer_can_teleport'], saveScale: true },
  'minere:zombie_crocman': {
    copper: { groups: ['minere:copper_gear'] },
    golden: { groups: ['minere:golden_gear'] },
  },
  'minecraft:skeleton': {
    file: 'skeleton.json', groups: ['minecraft:ranged_attack', 'minere:nether_skeleton'], weapon: 'minecraft:bow',
  },
  'minecraft:wither_skeleton': {
    vanilla: { health: 20, movement: 0.25, attack: 4, follow_range: 16 }, groups: [], weapon: 'minecraft:stone_sword',
  },
  'minere:netherzord': { groups: ['mode_switcher'] },
  'minere:demon': { groups: ['minere:demon_mobile', 'minere:demon_angry'] },
  'minere:vampire': { groups: ['minere:vampire_humanoid', 'minere:vampire_walking', 'minere:vampire_calm'] },
  'minere:indigon_golem': { groups: ['minere:wander', 'minere:attacks_hostile', 'minere:melee_mode'] },
  'minere:corrupted_indigon_golem': { groups: ['minere:melee_mode'] },
  'minere:goblin': {
    groups: ['goblin_adult', 'alert_for_attack_targets', 'trader_unit',
      'attack_cooldown', 'hunter', 'tradeable_goblin'],
  },
};

function mobComponents(identifier, profile) {
  if (profile.vanilla) {
    return profile.vanilla;
  }
  const file = profile.file ?? identifier.split(':')[1] + '.behavior.json';
  const path = new URL('../../MineRe_BP/entities/' + file, import.meta.url);
  const behavior = JSON.parse(readFileSync(path, 'utf8'))['minecraft:entity'];
  const components = { ...behavior.components };
  for (const group of profile.groups) {
    if (!Object.hasOwn(behavior.component_groups, group)) {
      throw new Error('Missing group ' + group + ' for ' + identifier);
    }
    Object.assign(components, behavior.component_groups[group]);
  }
  return {
    scale: components['minecraft:scale']?.value,
    health: components['minecraft:health'].value,
    movement: components['minecraft:movement'].value,
    attack: components['minecraft:attack']?.damage,
    follow_range: components['minecraft:follow_range'].value,
    resistance: components['minecraft:knockback_resistance']?.value,
    variant: components['minecraft:variant']?.value,
    equipment: components['minecraft:equipment']?.table,
  };
}

function attribute(name, value, max, min = 0) {
  return {
    Name: 'minecraft:' + name, Base: nbt.float(value), Current: nbt.float(value),
    Min: nbt.float(min), Max: nbt.float(max), DefaultMin: nbt.float(min), DefaultMax: nbt.float(max),
  };
}

function heldItem(name = '') {
  return { Name: name, Count: nbt.byte(name ? 1 : 0), Damage: nbt.short(0), WasPickedUp: nbt.byte(0) };
}

// Crocman tables have one fixed sword and one fixed pair of boots.
function crocmanGear(table) {
  const path = new URL('../../MineRe_BP/' + table, import.meta.url);
  const { pools } = JSON.parse(readFileSync(path, 'utf8'));
  const ids = new Map([['protection', 0], ['sharpness', 9]]);
  function item(suffix) {
    const pool = pools.find(p => p.entries[0].name.endsWith(suffix));
    const entry = pool?.entries[0];
    if (pool?.rolls !== 1 || pool.entries.length !== 1 || entry.functions.length !== 1 ||
        entry.functions[0].function !== 'specific_enchants') {
      throw new Error('Expected fixed enchanted ' + suffix + ' in ' + table);
    }
    const ench = entry.functions[0].enchants.map(({ id, level }) => {
      if (!ids.has(id)) {
        throw new Error('Unknown enchantment ' + id);
      }
      return { id: nbt.short(ids.get(id)), lvl: nbt.short(level) };
    });
    return { ...heldItem(entry.name), tag: { ench } };
  }
  return { weapon: item('_sword'), boots: item('_boots') };
}

function mobData(identifier, gear) {
  const profile = identifier === 'minere:zombie_crocman' ? profiles[identifier][gear] : profiles[identifier];
  if (!profile) {
    throw new Error('Missing saved mob profile for ' + identifier);
  }
  const stats = mobComponents(identifier, profile);
  const armor = Array.from({ length: 5 }, () => heldItem());
  let weapon = heldItem(profile.weapon);
  if (identifier === 'minere:zombie_crocman') {
    const loadout = crocmanGear(stats.equipment);
    weapon = loadout.weapon;
    armor[3] = loadout.boots;
  }
  const maxFloat = 3.4028234663852886e38;
  const attributes = [
    attribute('luck', 0, 1024, -1024),
    attribute('health', stats.health, stats.health),
    attribute('absorption', 0, 16),
    attribute('knockback_resistance', stats.resistance ?? 0, 1),
    attribute('movement', stats.movement, maxFloat),
    attribute('underwater_movement', 0.02, maxFloat),
    attribute('lava_movement', 0.02, maxFloat),
    attribute('follow_range', stats.follow_range, stats.follow_range),
  ];
  if (stats.attack !== undefined) {
    const [low, high] = Array.isArray(stats.attack) ? stats.attack : [stats.attack, stats.attack];
    attributes.push(attribute('attack_damage', low, high, low));
  }
  return {
    identifier,
    definitions: nbt.list('string', [identifier, ...profile.groups].map(name => '+' + name)),
    Attributes: nbt.list('compound', attributes),
    Mainhand: nbt.list('compound', [weapon]),
    Offhand: nbt.list('compound', [heldItem()]),
    Armor: nbt.list('compound', armor),
    Variant: stats.variant ?? 0,
    Motion: nbt.list('float', [0, 0, 0]),
    Scale: nbt.float(profile.saveScale ? stats.scale : 1),
    IsBaby: nbt.byte(0),
  };
}

function tag(type, value) {
  return { [tagged]: true, type, value };
}

export const nbt = {
  byte: (value) => tag(TAG.byte, value),
  short: (value) => tag(TAG.short, value),
  int: (value) => tag(TAG.int, value),
  long: (value) => tag(TAG.long, value),
  float: (value) => tag(TAG.float, value),
  double: (value) => tag(TAG.double, value),
  string: (value) => tag(TAG.string, value),
  list: (type, values) => tag(TAG.list, { type: TAG[type], values }),
  compound: (value) => tag(TAG.compound, value),
};

function inferTag(value) {
  if (value?.[tagged]) {
    return value;
  }
  if (typeof value === 'string') {
    return nbt.string(value);
  }
  if (typeof value === 'boolean') {
    return nbt.byte(Number(value));
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? nbt.int(value) : nbt.float(value);
  }
  if (typeof value === 'bigint') {
    return nbt.long(value);
  }
  if (Array.isArray(value)) {
    const elements = value.map(inferTag);
    const type = elements[0]?.type ?? TAG.compound;
    if (elements.some((element) => element.type !== type)) {
      throw new TypeError('NBT lists must contain tags of a single type.');
    }
    return tag(TAG.list, { type, values: elements.map((element) => element.value) });
  }
  if (value !== null && typeof value === 'object') {
    return nbt.compound(value);
  }
  throw new TypeError(`Unsupported NBT value ${String(value)}.`);
}

class NbtWriter {
  constructor() {
    this.chunks = [];
  }

  number(size, method, value) {
    const chunk = Buffer.allocUnsafe(size);
    chunk[method](value, 0);
    this.chunks.push(chunk);
  }

  string(value) {
    const text = Buffer.from(value, 'utf8');
    this.number(2, 'writeUInt16LE', text.length);
    this.chunks.push(text);
  }

  payload(type, value) {
    switch (type) {
      case TAG.byte:
        this.number(1, 'writeInt8', value);
        break;
      case TAG.short:
        this.number(2, 'writeInt16LE', value);
        break;
      case TAG.int:
        this.number(4, 'writeInt32LE', value);
        break;
      case TAG.long:
        this.number(8, 'writeBigInt64LE', BigInt(value));
        break;
      case TAG.float:
        this.number(4, 'writeFloatLE', value);
        break;
      case TAG.double:
        this.number(8, 'writeDoubleLE', value);
        break;
      case TAG.string:
        this.string(value);
        break;
      case TAG.list: {
        const { type: elementType, values } = value;
        this.number(1, 'writeUInt8', elementType);
        this.number(4, 'writeInt32LE', values.length);
        // The two large block index arrays are TAG_List<TAG_Int>, not TAG_Int_Array.
        if (elementType === TAG.int) {
          const contents = Buffer.allocUnsafe(values.length * 4);
          for (let index = 0; index < values.length; index++) {
            contents.writeInt32LE(values[index], index * 4);
          }
          this.chunks.push(contents);
        } else {
          for (const entry of values) {
            this.payload(elementType, entry);
          }
        }
        break;
      }
      case TAG.compound:
        for (const [name, entry] of Object.entries(value)) {
          if (entry === undefined) {
            continue;
          }
          const encoded = inferTag(entry);
          this.number(1, 'writeUInt8', encoded.type);
          this.string(name);
          this.payload(encoded.type, encoded.value);
        }
        this.number(1, 'writeUInt8', TAG.end);
        break;
      default:
        throw new RangeError(`Unsupported NBT type ${type}.`);
    }
  }

  write(root) {
    this.number(1, 'writeUInt8', TAG.compound);
    this.string('');
    this.payload(TAG.compound, root);
    return Buffer.concat(this.chunks);
  }
}

function namespaced(name) {
  if (typeof name !== 'string' || name.length === 0) {
    throw new TypeError('A nonempty block or resource identifier is required.');
  }
  return name.includes(':') ? name : `minecraft:${name}`;
}

function normalizedStates(states) {
  return Object.fromEntries(Object.entries(states).sort(([a], [b]) => a.localeCompare(b)));
}

function blockEntityTags(data) {
  const output = {
    ...data,
    isMovable: nbt.byte(Number(data.isMovable ?? true)),
  };
  if (data.id === 'Chest') {
    output.Findable = nbt.byte(Number(data.Findable ?? false));
  }
  if (data.id === 'MobSpawner') {
    for (const name of ['Delay', 'MaxNearbyEntities', 'MaxSpawnDelay', 'MinSpawnDelay', 'RequiredPlayerRange', 'SpawnCount', 'SpawnRange']) {
      output[name] = nbt.short(data[name]);
    }
    // Whole-valued floats must also retain their original tag type.
    for (const name of ['DisplayEntityHeight', 'DisplayEntityScale', 'DisplayEntityWidth']) {
      output[name] = nbt.float(data[name]);
    }
  }
  return output;
}

const DIRECTION = { down: 0, up: 1, north: 2, south: 3, west: 4, east: 5 };

export class Structure {
  constructor(sizeX, sizeY, sizeZ) {
    const size = [sizeX, sizeY, sizeZ];
    if (!size.every((dimension) => Number.isSafeInteger(dimension) && dimension > 0)) {
      throw new RangeError(`Invalid structure size ${size.join('×')}.`);
    }
    this.size = size;
    this.palette = [];
    this.paletteIndices = new Map();
    this.blocks = new Int32Array(sizeX * sizeY * sizeZ).fill(-1);
    this.blockEntities = new Map();
    this.entities = [];
  }

  index(x, y, z) {
    const coords = [x, y, z];
    if (coords.some((coordinate, axis) => !Number.isSafeInteger(coordinate) || coordinate < 0 || coordinate >= this.size[axis])) {
      throw new RangeError(`Block position ${coords.join(',')} is outside structure size ${this.size.join('×')}.`);
    }
    return (x * this.size[1] + y) * this.size[2] + z;
  }

  paletteIndex(name, states) {
    const sortedStates = normalizedStates(states);
    const key = JSON.stringify([name, sortedStates]);
    let index = this.paletteIndices.get(key);
    if (index === undefined) {
      index = this.palette.length;
      this.palette.push({ name, states: sortedStates });
      this.paletteIndices.set(key, index);
    }
    return index;
  }

  set(x, y, z, name, states = {}, blockEntity = undefined) {
    const index = this.index(x, y, z);
    this.blockEntities.delete(index);
    if (name === undefined || name === null || name === 'minecraft:structure_void' || name === 'structure_void') {
      this.blocks[index] = -1;
      return;
    }
    this.blocks[index] = this.paletteIndex(namespaced(name), states);
    if (blockEntity !== undefined) {
      this.blockEntities.set(index, { ...blockEntity, x, y, z });
    }
  }

  get(x, y, z) {
    const index = this.index(x, y, z);
    if (this.blocks[index] === -1) {
      return undefined;
    }
    return { ...this.palette[this.blocks[index]], blockEntity: this.blockEntities.get(index) };
  }

  fill(x1, y1, z1, x2, y2, z2, name, states = {}) {
    this.index(x1, y1, z1);
    this.index(x2, y2, z2);
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    const minZ = Math.min(z1, z2);
    const maxZ = Math.max(z1, z2);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.set(x, y, z, name, states);
        }
      }
    }
  }

  setJigsaw(x, y, z, { facing, rotation = 0, name = 'minecraft:empty', target = 'minecraft:empty', pool = 'minecraft:empty', finalBlock = 'minecraft:air', joint = 'aligned' }) {
    const direction = typeof facing === 'string' ? DIRECTION[facing.toLowerCase()] : facing;
    if (!Number.isInteger(direction) || direction < 0 || direction > 5 || !Number.isInteger(rotation) || rotation < 0 || rotation > 3) {
      throw new RangeError('Invalid jigsaw facing direction or rotation.');
    }
    if (joint !== 'aligned' && joint !== 'rollable') {
      throw new RangeError('Jigsaw joints must be aligned or rollable.');
    }
    this.set(x, y, z, 'minecraft:jigsaw', { facing_direction: direction, rotation }, {
      id: 'JigsawBlock',
      final_state: namespaced(finalBlock),
      joint,
      name: namespaced(name),
      target: namespaced(target),
      target_pool: namespaced(pool),
      isMovable: true,
    });
  }

  setSpawner(x, y, z, identifier, options = {}) {
    this.set(x, y, z, 'minecraft:mob_spawner', {}, {
      id: 'MobSpawner',
      isMovable: true,
      Delay: 200,
      DisplayEntityHeight: 1.8,
      DisplayEntityScale: 1,
      DisplayEntityWidth: 0.8,
      MaxNearbyEntities: 5,
      MaxSpawnDelay: 800,
      MinSpawnDelay: 200,
      RequiredPlayerRange: 24,
      SpawnCount: 3,
      SpawnRange: 4,
      ...options,
      EntityIdentifier: namespaced(identifier),
    });
  }

  setChest(x, y, z, lootTable, states = {}) {
    this.set(x, y, z, 'minecraft:chest', { 'minecraft:cardinal_direction': 'north', ...states }, {
      id: 'Chest',
      isMovable: true,
      Findable: false,
      LootTable: lootTable,
    });
  }

  addEntity(identifier, x, y, z, { yaw = 0, pitch = 0, gear, useSpawnDefaults = false } = {}) {
    const position = [x, y, z];
    if (position.some((coordinate, axis) => !Number.isFinite(coordinate) || coordinate < 0 || coordinate >= this.size[axis])) {
      throw new RangeError(`Entity position ${position.join(',')} is outside structure size ${this.size.join('×')}.`);
    }
    const entity = namespaced(identifier);
    this.entities.push({
      ...(useSpawnDefaults ? { identifier: entity, definitions: nbt.list('string', ['+' + entity]) } : mobData(entity, gear)),
      Pos: nbt.list('float', position),
      Rotation: nbt.list('float', [yaw, pitch]),
      UniqueID: nbt.long(-4294967296n - BigInt(this.entities.length)),
      Air: nbt.short(300),
      OnGround: nbt.byte(1),
      NaturalSpawn: nbt.byte(0),
      Persistent: nbt.byte(1),
    });
    if (useSpawnDefaults) {
      return;
    }
    Object.assign(this.entities.at(-1), {
      OwnerNew: nbt.long(-1n),
      TargetID: nbt.long(-1n),
      LeasherID: nbt.long(-1n),
      Tags: nbt.list('string', []),
      internalComponents: nbt.compound({}),
    });
  }

  serialize() {
    const blockPositionData = {};
    for (const [index, data] of this.blockEntities) {
      blockPositionData[index] = { block_entity_data: blockEntityTags(data) };
    }
    const indices = new Int32Array(this.blocks.length).fill(-1);
    for (const index of this.waterlogged ?? []) {
      indices[index] = this.paletteIndex('minecraft:water', {});
    }
    const blockPalette = this.palette.map(({ name, states }) => ({ name, states, version: BLOCK_VERSION }));
    return new NbtWriter().write({
      format_version: 1,
      size: nbt.list('int', this.size),
      structure: {
        block_indices: nbt.list('list', [
          { type: TAG.int, values: this.blocks },
          { type: TAG.int, values: indices },
        ]),
        entities: nbt.list('compound', this.entities),
        palette: {
          default: {
            block_palette: nbt.list('compound', blockPalette),
            block_position_data: blockPositionData,
          },
        },
      },
      structure_world_origin: nbt.list('int', [0, 0, 0]),
    });
  }

  write(filePath) {
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, this.serialize());
  }
}
