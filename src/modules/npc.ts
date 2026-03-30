import type { GameModule } from '../core/module-registry';
import type { GameState, NPCProfile, NPCState, NPCTier } from '../core/types';

export const NPCModule: GameModule = {
  id: 'NPC',

  get_summary(state: GameState): string {
    const npcs = Object.values(state.npcs.registry);
    const by_tier: Record<NPCTier, string[]> = { 1: [], 2: [], 3: [] };
    for (const npc of npcs) by_tier[npc.tier].push(npc.name);

    const parts: string[] = [
      `T1(${by_tier[1].length}):${by_tier[1].join(',') || '-'}`,
      `T2(${by_tier[2].length}):${by_tier[2].join(',') || '-'}`,
      `T3:${by_tier[3].length}`,
      `Total:${npcs.length}`,
    ];

    const companions = npcs.filter(n => n.tier === 1 && state.party.companion_ids.includes(n.id));
    if (companions.length > 0) {
      parts.push(`Active:${companions.map(c => c.name).join(',')}`);
    }

    const candidates = npcs.filter(n => n.companion_candidate);
    if (candidates.length > 0) {
      parts.push(`Recruitable:${candidates.map(c => c.name).join(',')}`);
    }

    return parts.join(' | ');
  },

  get_full_data(state: GameState) {
    return state.npcs;
  },

  apply_changes(state: GameState, changes: unknown): GameState {
    const incoming = changes as Partial<NPCState> & { promotions?: { npc_id: string; reason: string }[] };
    let npcs = { ...state.npcs };

    // Deep-merge NPC registry: merge individual profiles instead of replacing the whole registry
    if (incoming.registry) {
      const merged_registry = { ...npcs.registry };
      for (const [id, profile_changes] of Object.entries(incoming.registry)) {
        if (merged_registry[id]) {
          merged_registry[id] = merge_npc_profile(merged_registry[id], profile_changes);
        } else {
          merged_registry[id] = profile_changes;
        }
      }
      npcs = { ...npcs, registry: merged_registry };
    }

    // Handle tier promotions
    if (incoming.promotions) {
      const registry = { ...npcs.registry };
      const log = [...npcs.promotion_log];

      for (const promo of incoming.promotions) {
        const npc = registry[promo.npc_id];
        if (!npc) continue;

        const from_tier = npc.tier;
        const to_tier: NPCTier = from_tier === 3 ? 2 : 1;

        // Only allow upward promotions (3→2 or 2→1)
        if (from_tier <= to_tier) continue;

        registry[promo.npc_id] = {
          ...npc,
          tier: to_tier,
          memory_ids: npc.memory_ids ?? [],
        };

        log.push({
          npc_id: promo.npc_id,
          from: from_tier,
          to: to_tier,
          reason: promo.reason,
          turn: state.turn_number,
        });
      }

      npcs = { ...npcs, registry, promotion_log: log };
    }

    // Merge generation templates if provided
    if (incoming.generation_templates) {
      npcs = { ...npcs, generation_templates: incoming.generation_templates };
    }

    return { ...state, npcs };
  },
};

function merge_npc_profile(existing: NPCProfile, incoming: Partial<NPCProfile>): NPCProfile {
  const merged = { ...existing, ...incoming };

  // Merge memory_ids by combining unique entries rather than replacing
  if (incoming.memory_ids && existing.memory_ids) {
    merged.memory_ids = [...new Set([...existing.memory_ids, ...incoming.memory_ids])];
  }

  // Merge schedule entries if both exist
  if (incoming.schedule && existing.schedule) {
    const schedule_map = new Map(existing.schedule.map(s => [s.time_phase, s]));
    for (const entry of incoming.schedule) {
      schedule_map.set(entry.time_phase, entry);
    }
    merged.schedule = Array.from(schedule_map.values());
  }

  return merged;
}
