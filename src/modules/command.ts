import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const CommandModule: GameModule = {
  id: 'COMMAND',

  get_summary(state: GameState): string {
    const c = state.command;
    return `${c.rank} | ${c.unit_name} | ${c.squads.length} squads | Officers: ${c.named_officers.length}`;
  },

  get_full_data(state: GameState) {
    return state.command;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, command: { ...state.command, ...(changes as Partial<GameState['command']>) } };
  },
};
