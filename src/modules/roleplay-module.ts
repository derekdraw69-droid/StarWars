import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const RoleplayModule: GameModule = {
  id: 'ROLEPLAY',

  get_summary(state: GameState): string {
    const r = state.roleplay;
    if (!r.dialog_mode_active) return 'Dialog mode inactive';
    return `Dialog active | ${r.participants.length} participants | Turn ${r.turn_count}`;
  },

  get_full_data(state: GameState) {
    return state.roleplay;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, roleplay: { ...state.roleplay, ...(changes as Partial<GameState['roleplay']>) } };
  },
};
