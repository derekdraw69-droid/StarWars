import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const NPCModule: GameModule = {
  id: 'NPC',

  get_summary(state: GameState): string {
    const npcs = Object.values(state.npcs.registry);
    const by_tier = { 1: 0, 2: 0, 3: 0 };
    for (const npc of npcs) by_tier[npc.tier]++;
    return `T1:${by_tier[1]} T2:${by_tier[2]} T3:${by_tier[3]} | Total: ${npcs.length}`;
  },

  get_full_data(state: GameState) {
    return state.npcs;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, npcs: { ...state.npcs, ...(changes as Partial<GameState['npcs']>) } };
  },
};
