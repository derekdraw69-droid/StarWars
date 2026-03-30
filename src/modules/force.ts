import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const ForceModule: GameModule = {
  id: 'FORCE',

  get_summary(state: GameState): string {
    const f = state.force;
    return `DS:${f.dark_side_alignment} | ${f.known_abilities.length} abilities | Active: ${f.active_effects.join(', ') || 'none'}`;
  },

  get_full_data(state: GameState) {
    return state.force;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, force: { ...state.force, ...(changes as Partial<GameState['force']>) } };
  },
};
