import type { GameModule } from '../core/module-registry';
import type { GameState, PlayerState, StatName } from '../core/types';

const STAT_CAP = 10;
const DARK_SIDE_MIN = 0;
const DARK_SIDE_MAX = 100;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clamp_resources(player: PlayerState): PlayerState {
  return {
    ...player,
    health: clamp(player.health, 0, player.max_health),
    force_energy: clamp(player.force_energy, 0, player.max_force_energy),
    stamina: clamp(player.stamina, 0, player.max_stamina),
    dark_side_alignment: clamp(player.dark_side_alignment, DARK_SIDE_MIN, DARK_SIDE_MAX),
    stats: clamp_stats(player.stats),
  };
}

function clamp_stats(stats: Record<StatName, number>): Record<StatName, number> {
  const clamped = { ...stats };
  for (const key of Object.keys(clamped) as StatName[]) {
    clamped[key] = clamp(clamped[key], 0, STAT_CAP);
  }
  return clamped;
}

export const PlayerModule: GameModule = {
  id: 'PLAYER',

  get_summary(state: GameState): string {
    const p = state.player;
    const stats = Object.entries(p.stats)
      .map(([name, level]) => `${name}:${level}`)
      .join(' ');
    return [
      `${p.name || '(unnamed)'} | ${p.species} ${p.jedi_rank} Lv${p.level}`,
      `HP:${p.health}/${p.max_health} FE:${p.force_energy}/${p.max_force_energy} ST:${p.stamina}/${p.max_stamina}`,
      `DS:${p.dark_side_alignment} | XP:${p.experience}`,
      stats,
    ].join(' | ');
  },

  get_full_data(state: GameState) {
    return state.player;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    const merged = { ...state.player, ...(changes as Partial<PlayerState>) };

    // Deep-merge stats if provided
    const incoming = changes as Partial<PlayerState>;
    if (incoming.stats) {
      merged.stats = { ...state.player.stats, ...incoming.stats };
    }

    // Deep-merge lightsaber if provided
    if (incoming.lightsaber) {
      merged.lightsaber = { ...state.player.lightsaber, ...incoming.lightsaber };
    }

    // Deep-merge former_master if provided
    if (incoming.former_master) {
      merged.former_master = { ...state.player.former_master, ...incoming.former_master };
    }

    return { ...state, player: clamp_resources(merged) };
  },
};
