import { ReplacePlaceholderEntitiesEvent } from "events/spawning/replacePlaceholderEntities";
import { ProximityPlaceholderEvent } from "events/spawning/proximityPlaceholder";
import { InfernoSpawnEvent } from "events/spawning/spawnInferno";
import { GlacierSpawnEvent } from "events/spawning/spawnGlacier";
import { EndCrystalDestructionEvent } from "events/reaction/endCrystalDestruction";
import { EndermanTeleportTargetEvent } from "events/reaction/endermanTeleportTarget";
import { CreakingApplyEffectsEvent } from "events/reaction/creakingApplyEffects";
import { GoblinAlarmEvent } from "events/reaction/goblinAlarm";
import { ArmorCurveEvent } from "events/player/armorCurveEvent";
import { BonusXPEvent } from "events/player/bonusXPEvent";
import { HorseDieRemoveChestEvent } from "events/reaction/horseDieRemoveChest";
import { BabySpawnMatchParentEvent } from "events/spawning/babySpawnMatchParent";
import { PlayerInputEvent } from "events/player/playerInputEvent";
import { BuildIndigonGolemEvent } from "events/spawning/buildIndigonGolem";
import { SummonWitherEvent } from "events/spawning/summonWither";
import { registerIceMobFreezingImmunity } from "entities/functions/freeze";

export function RegisterCustomEvents() {
  registerIceMobFreezingImmunity();
  // spawn events
  new ReplacePlaceholderEntitiesEvent().register();
  new ProximityPlaceholderEvent().register();
  new InfernoSpawnEvent().register();
  new GlacierSpawnEvent().register();
  new BabySpawnMatchParentEvent().register();
  new BuildIndigonGolemEvent().register();
  new SummonWitherEvent().register();

  // reaction events
  new EndCrystalDestructionEvent().register();
  new EndermanTeleportTargetEvent().register();
  new CreakingApplyEffectsEvent().register();
  new GoblinAlarmEvent().register();
  new HorseDieRemoveChestEvent().register();

  // player events
  new ArmorCurveEvent().register();
  new BonusXPEvent().register();
  new PlayerInputEvent().register();
}
