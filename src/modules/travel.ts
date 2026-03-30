import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const TravelModule: GameModule = {
  id: 'TRAVEL',

  get_summary(state: GameState): string {
    if (state.travel.current_travel) {
      const t = state.travel.current_travel;
      return `Traveling to ${t.destination} via ${t.method} — ${t.time_remaining} remaining`;
    }
    return `${state.travel.available_destinations.length} destinations available`;
  },

  get_full_data(state: GameState) {
    return state.travel;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, travel: { ...state.travel, ...(changes as Partial<GameState['travel']>) } };
  },
};
