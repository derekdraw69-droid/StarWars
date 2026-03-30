import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const CombatModule: GameModule = {
  id: 'COMBAT',

  get_summary(state: GameState): string {
    const c = state.combat;
    if (!c.active) return 'No active combat';
    return `${c.combat_type} | Round ${c.round} | ${c.combatants.length} combatants`;
  },

  get_full_data(state: GameState) {
    return state.combat;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, combat: { ...state.combat, ...(changes as Partial<GameState['combat']>) } };
  },
};
