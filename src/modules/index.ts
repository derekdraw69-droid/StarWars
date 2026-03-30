// ============================================================================
// Module Index — Register all 18 game modules
// ============================================================================

import { ModuleRegistry } from '../core/module-registry';
import { PlayerModule } from './player';
import { PartyModule } from './party';
import { RelationshipModule } from './relationship';
import { StatusEffectModule } from './status-effect';
import { LocationModule } from './location';
import { LoreModule } from './lore';
import { TimeModule } from './time';
import { TravelModule } from './travel';
import { CombatModule } from './combat';
import { ForceModule } from './force';
import { SkillCheckModule } from './skill-check';
import { InventoryModule } from './inventory';
import { EconomyModule } from './economy';
import { NPCModule } from './npc';
import { RoleplayModule } from './roleplay-module';
import { SexModule } from './sex';
import { CommandModule } from './command';
import { QuestModule } from './quest';

export function create_registry(): ModuleRegistry {
  const registry = new ModuleRegistry();

  // 3.1 Player & Party
  registry.register(PlayerModule);
  registry.register(PartyModule);
  registry.register(RelationshipModule);
  registry.register(StatusEffectModule);

  // 3.2 World & Navigation
  registry.register(LocationModule);
  registry.register(LoreModule);
  registry.register(TimeModule);
  registry.register(TravelModule);

  // 3.3 Systems & Mechanics
  registry.register(CombatModule);
  registry.register(ForceModule);
  registry.register(SkillCheckModule);
  registry.register(InventoryModule);
  registry.register(EconomyModule);

  // 3.4 Characters & Interaction
  registry.register(NPCModule);
  registry.register(RoleplayModule);
  registry.register(SexModule);
  registry.register(CommandModule);

  // 3.5 Story
  registry.register(QuestModule);

  return registry;
}
