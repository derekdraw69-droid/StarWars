import type { GameModule } from '../core/module-registry';
import type { GameState, PartyActivity, PartyState } from '../core/types';

const VALID_ACTIVITIES: Set<PartyActivity> = new Set([
  'on_mission',
  'traveling',
  'in_camp',
  'at_temple',
  'aboard_ship',
]);

const MAX_PARTY_SIZE = 6;

interface PartyChanges extends Partial<PartyState> {
  add_companions?: string[];
  remove_companions?: string[];
}

function resolve_companion_names(
  companion_ids: string[],
  state: GameState,
): string {
  if (companion_ids.length === 0) return 'none';
  return companion_ids
    .map(id => state.npcs.registry[id]?.name ?? id)
    .join(', ');
}

function deduplicate(ids: string[]): string[] {
  return [...new Set(ids)];
}

export const PartyModule: GameModule = {
  id: 'PARTY',

  get_summary(state: GameState): string {
    const p = state.party;
    const names = resolve_companion_names(p.companion_ids, state);
    const parts: string[] = [
      `Activity: ${p.activity}`,
      `Companions(${p.companion_ids.length}/${MAX_PARTY_SIZE}): ${names}`,
    ];
    if (p.composition_notes) {
      parts.push(`Notes: ${p.composition_notes}`);
    }
    return parts.join(' | ');
  },

  get_full_data(state: GameState) {
    const p = state.party;
    const companion_details = p.companion_ids.map(id => {
      const npc = state.npcs.registry[id];
      if (!npc) return { id, name: id, role: 'unknown', location: 'unknown' };
      return {
        id: npc.id,
        name: npc.name,
        species: npc.species,
        role: npc.role,
        mood: npc.mood ?? 'neutral',
        location: npc.location,
      };
    });

    return {
      ...p,
      companion_details,
      max_size: MAX_PARTY_SIZE,
    };
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    const incoming = changes as PartyChanges;
    let party = { ...state.party };

    // Validate and apply activity change
    if (incoming.activity !== undefined) {
      party.activity = VALID_ACTIVITIES.has(incoming.activity)
        ? incoming.activity
        : party.activity;
    }

    // Apply composition notes
    if (incoming.composition_notes !== undefined) {
      party.composition_notes = incoming.composition_notes;
    }

    // Build updated companion list: start from incoming full list or current
    let companion_ids = incoming.companion_ids ?? [...party.companion_ids];

    // Process incremental additions
    if (incoming.add_companions) {
      companion_ids = [...companion_ids, ...incoming.add_companions];
    }

    // Process incremental removals
    if (incoming.remove_companions) {
      const to_remove = new Set(incoming.remove_companions);
      companion_ids = companion_ids.filter(id => !to_remove.has(id));
    }

    // Deduplicate and enforce party size cap
    party.companion_ids = deduplicate(companion_ids).slice(0, MAX_PARTY_SIZE);

    return { ...state, party };
  },
};
