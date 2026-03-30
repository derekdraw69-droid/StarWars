import type { GameModule } from '../core/module-registry';
import type { GameState } from '../core/types';

export const InventoryModule: GameModule = {
  id: 'INVENTORY',

  get_summary(state: GameState): string {
    const count = state.inventory.items.length;
    return `${count} item${count !== 1 ? 's' : ''} in inventory`;
  },

  get_full_data(state: GameState) {
    return state.inventory;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    return { ...state, inventory: { ...state.inventory, ...(changes as Partial<GameState['inventory']>) } };
  },
};
