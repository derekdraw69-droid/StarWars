import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const RelationshipModule: GameModule = {
  id: 'RELATIONSHIP',

  get_summary(state: GameState): string {
    const entries = Object.entries(state.relationships.player_to_npc);
    if (entries.length === 0) return 'No relationships tracked';
    return entries
      .map(([npc, r]) => `${npc}: A${r.approval} T${r.trust} R${r.romance} (${r.stage})`)
      .join(' | ');
  },

  get_full_data(state: GameState) {
    return state.relationships;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, relationships: { ...state.relationships, ...(changes as Partial<GameState['relationships']>) } };
  },
};
