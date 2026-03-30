import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const EconomyModule: GameModule = {
  id: 'ECONOMY',

  get_summary(state: GameState): string {
    return `Credits: ${state.economy.credits}`;
  },

  get_full_data(state: GameState) {
    return state.economy;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, economy: { ...state.economy, ...(changes as Partial<GameState['economy']>) } };
  },
};
