import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const TimeModule: GameModule = {
  id: 'TIME',

  get_summary(state: GameState): string {
    const t = state.time;
    return `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')} ${t.phase} | ${t.date} | ${t.war_phase}`;
  },

  get_full_data(state: GameState) {
    return state.time;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, time: { ...state.time, ...(changes as Partial<GameState['time']>) } };
  },
};
