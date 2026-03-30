import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const StatusEffectModule: GameModule = {
  id: 'STATUS',

  get_summary(state: GameState): string {
    const effects = state.status_effects.player_effects;
    if (effects.length === 0) return 'No active effects';
    return effects.map(e => `${e.name} (${e.source})`).join(', ');
  },

  get_full_data(state: GameState) {
    return state.status_effects;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, status_effects: { ...state.status_effects, ...(changes as Partial<GameState['status_effects']>) } };
  },
};
