import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const SkillCheckModule: GameModule = {
  id: 'SKILLCHECK',

  get_summary(state: GameState): string {
    const stats = state.player.stats;
    return Object.entries(stats)
      .map(([stat, level]) => `${stat}:${level}`)
      .join(' ');
  },

  get_full_data(state: GameState) {
    return {
      stats: state.player.stats,
      health: state.player.health,
      max_health: state.player.max_health,
      force_energy: state.player.force_energy,
      max_force_energy: state.player.max_force_energy,
      stamina: state.player.stamina,
      max_stamina: state.player.max_stamina,
      status_effects: state.status_effects.player_effects,
      dark_side_alignment: state.player.dark_side_alignment,
    };
  },

  apply_changes(state: GameState, _changes: unknown): GameState {
    // SkillCheck doesn't own state — results are applied through other modules
    return state;
  },
};
