import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const PlayerModule: GameModule = {
  id: 'PLAYER',

  get_summary(state: GameState): string {
    const p = state.player;
    return `${p.name} | ${p.species} ${p.jedi_rank} | HP:${p.health}/${p.max_health} FE:${p.force_energy}/${p.max_force_energy} ST:${p.stamina}/${p.max_stamina} | DS:${p.dark_side_alignment}`;
  },

  get_full_data(state: GameState) {
    return state.player;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, player: { ...state.player, ...(changes as Partial<GameState['player']>) } };
  },
};
