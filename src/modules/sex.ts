import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const SexModule: GameModule = {
  id: 'SEX',

  get_summary(state: GameState): string {
    return state.sex.scene_active ? 'Scene active' : 'Inactive';
  },

  get_full_data(state: GameState) {
    return state.sex;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, sex: { ...state.sex, ...(changes as Partial<GameState['sex']>) } };
  },
};
