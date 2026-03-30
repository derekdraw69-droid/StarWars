import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const QuestModule: GameModule = {
  id: 'QUEST',

  get_summary(state: GameState): string {
    const q = state.quests;
    return `Active: ${q.active.length} | Completed: ${q.completed.length} | Failed: ${q.failed.length}`;
  },

  get_full_data(state: GameState) {
    return state.quests;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, quests: { ...state.quests, ...(changes as Partial<GameState['quests']>) } };
  },
};
