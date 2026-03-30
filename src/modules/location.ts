import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const LocationModule: GameModule = {
  id: 'LOCATION',

  get_summary(state: GameState): string {
    const l = state.location;
    return `${l.name} (${l.type}) | ${l.planet.name}, ${l.planet.region} | ${l.planet.allegiance}`;
  },

  get_full_data(state: GameState) {
    return state.location;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, location: { ...state.location, ...(changes as Partial<GameState['location']>) } };
  },
};
