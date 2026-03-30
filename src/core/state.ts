// ============================================================================
// Game State Manager — Load, save, commit state changes atomically
// ============================================================================

import type { GameState } from './types';

const SAVE_KEY = 'starwars_rpg_save';

export class StateManager {
  private current_state: GameState;
  private pending_state: GameState | null = null;

  constructor(initial_state: GameState) {
    this.current_state = initial_state;
  }

  get state(): GameState {
    return this.current_state;
  }

  /** Stage a copy of state for the pipeline to modify. Nothing is committed yet. */
  begin_turn(): GameState {
    this.pending_state = structuredClone(this.current_state);
    return this.pending_state;
  }

  /** Get the in-progress pending state (for pipeline stages to mutate). */
  get pending(): GameState {
    if (!this.pending_state) throw new Error('No turn in progress — call begin_turn() first');
    return this.pending_state;
  }

  /** Commit all pending changes at once after a successful pipeline run. */
  commit(): void {
    if (!this.pending_state) throw new Error('No pending state to commit');
    this.current_state = this.pending_state;
    this.current_state.turn_number++;
    this.pending_state = null;
    this.autosave();
  }

  /** Discard pending changes (e.g. on pipeline error). */
  rollback(): void {
    this.pending_state = null;
  }

  /** Persist to localStorage. */
  private autosave(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.current_state));
    } catch {
      console.warn('Autosave failed — localStorage may be full');
    }
  }

  /** Load from localStorage. Returns null if no save exists. */
  static load_save(): GameState | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as GameState;
    } catch {
      return null;
    }
  }

  /** Delete the save. */
  static clear_save(): void {
    localStorage.removeItem(SAVE_KEY);
  }
}
