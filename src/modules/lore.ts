import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const LoreModule: GameModule = {
  id: 'LORE',

  get_summary(state: GameState): string {
    const l = state.lore;
    return `War phase: ${l.war_phase} | Date: ${l.current_war_date} | Rules: ${l.world_rules.length} active`;
  },

  get_full_data(state: GameState) {
    return state.lore;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, lore: { ...state.lore, ...(changes as Partial<GameState['lore']>) } };
  },
};
