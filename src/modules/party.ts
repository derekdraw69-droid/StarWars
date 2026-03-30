import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const PartyModule: GameModule = {
  id: 'PARTY',

  get_summary(state: GameState): string {
    const p = state.party;
    return `Activity: ${p.activity} | Companions: ${p.companion_ids.join(', ') || 'none'}`;
  },

  get_full_data(state: GameState) {
    return state.party;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, party: { ...state.party, ...(changes as Partial<GameState['party']>) } };
  },
};
