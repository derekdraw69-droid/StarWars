// ============================================================================
// Module Registry — Register, activate, and query game modules
// ============================================================================

import type { ModuleId, GameState } from './types';

export interface GameModule {
  id: ModuleId;
  get_summary(state: GameState): string;
  get_full_data(state: GameState): unknown;
  apply_changes(state: GameState, changes: unknown): GameState;
}

export class ModuleRegistry {
  private modules = new Map<ModuleId, GameModule>();

  register(module: GameModule): void {
    this.modules.set(module.id, module);
  }

  get(id: ModuleId): GameModule {
    const module = this.modules.get(id);
    if (!module) throw new Error(`Module not registered: ${id}`);
    return module;
  }

  get_all_summaries(state: GameState): Record<ModuleId, string> {
    const summaries: Partial<Record<ModuleId, string>> = {};
    for (const [id, module] of this.modules) {
      summaries[id] = module.get_summary(state);
    }
    return summaries as Record<ModuleId, string>;
  }

  get_activated_data(state: GameState, activated_ids: ModuleId[]): Record<string, unknown> {
    const data: Record<string, unknown> = {};
    for (const id of activated_ids) {
      data[id] = this.get(id).get_full_data(state);
    }
    return data;
  }

  apply_all_changes(state: GameState, changes: Record<string, unknown>): GameState {
    let updated = state;
    for (const [id, module_changes] of Object.entries(changes)) {
      const module = this.modules.get(id as ModuleId);
      if (module && module_changes) {
        updated = module.apply_changes(updated, module_changes);
      }
    }
    return updated;
  }

  get registered_ids(): ModuleId[] {
    return Array.from(this.modules.keys());
  }
}
