// ============================================================================
// Initial Game State — Default empty state before character creation
// ============================================================================

import type { GameState } from './types';

export function create_initial_state(): GameState {
  return {
    player: {
      name: '',
      species: 'Human',
      gender: '',
      age: 17,
      jedi_rank: 'Padawan',
      stats: {
        force_attunement: 0,
        lightsaber_combat: 0,
        willpower: 0,
        force_control: 0,
        force_sense: 0,
        diplomacy: 0,
        physical_conditioning: 0,
        piloting: 0,
      },
      health: 100,
      max_health: 100,
      force_energy: 100,
      max_force_energy: 100,
      stamina: 100,
      max_stamina: 100,
      experience: 0,
      level: 1,
      dark_side_alignment: 0,
      lightsaber: { crystal_color: '', hilt_style: '' },
      equipped_gear: [],
      background: 'Padawan whose Master was killed at the Battle of Geonosis. Promoted to Jedi Knight early due to wartime emergency.',
      former_master: { name: '', species: '', personality: '', teaching_style: '', death_circumstances: '' },
    },
    party: {
      companion_ids: [],
      activity: 'at_temple',
      composition_notes: '',
    },
    relationships: {
      player_to_npc: {},
      npc_to_npc: {},
    },
    status_effects: {
      player_effects: [],
      companion_effects: {},
    },
    location: {
      name: 'Jedi Temple',
      type: 'jedi_temple',
      description: 'The Jedi Temple on Coruscant, seat of the Jedi Order.',
      sub_locations: ['Council Chamber', 'Training Halls', 'Archives', 'Meditation Gardens', 'Hangar Bay'],
      connected_locations: ['Senate District', 'Coruscant Surface'],
      points_of_interest: [],
      environmental_conditions: 'Climate-controlled interior',
      available_npcs: [],
      available_vendors: [],
      planet: { name: 'Coruscant', system: 'Coruscant System', region: 'Core Worlds', allegiance: 'Republic' },
      force_sensitive: true,
      force_location_type: 'jedi_temple',
    },
    lore: {
      current_war_date: '22 BBY',
      war_phase: 'early_war',
      major_events_occurred: ['Battle of Geonosis'],
      story_so_far: '',
      world_rules: [],
      known_lore: [],
    },
    time: {
      hour: 8,
      minute: 0,
      date: '22 BBY, Day 1',
      phase: 'Morning',
      war_phase: 'early_war',
    },
    travel: {
      available_destinations: [],
      current_travel: undefined,
    },
    combat: {
      active: false,
      round: 0,
      combatants: [],
      combat_log: [],
      victory_conditions: '',
      defeat_conditions: '',
    },
    force: {
      known_abilities: [
        { name: 'Force Push', category: 'Neutral', force_energy_cost: 15, effect: 'Telekinetic push', stat_requirement: { stat: 'force_control', min_level: 1 } },
        { name: 'Force Pull', category: 'Neutral', force_energy_cost: 10, effect: 'Telekinetic pull', stat_requirement: { stat: 'force_control', min_level: 1 } },
        { name: 'Force Sense', category: 'Neutral', force_energy_cost: 5, effect: 'Enhanced perception', stat_requirement: { stat: 'force_sense', min_level: 1 } },
        { name: 'Force Jump', category: 'Neutral', force_energy_cost: 10, effect: 'Force-enhanced leap', stat_requirement: { stat: 'force_attunement', min_level: 1 } },
      ],
      dark_side_alignment: 0,
      active_effects: [],
    },
    inventory: {
      items: [
        { id: 'lightsaber', name: 'Lightsaber', type: 'weapon', description: 'Your lightsaber, constructed during training.', quantity: 1, properties: {} },
        { id: 'jedi_robes', name: 'Jedi Robes', type: 'armor', description: 'Standard Jedi robes.', quantity: 1, properties: {} },
        { id: 'comlink', name: 'Comlink', type: 'tool', description: 'Standard communication device.', quantity: 1, properties: {} },
        { id: 'utility_belt', name: 'Utility Belt', type: 'tool', description: 'Jedi utility belt with basic supplies.', quantity: 1, properties: {} },
      ],
    },
    economy: {
      credits: 50,
      transaction_log: [],
    },
    npcs: {
      registry: {},
    },
    roleplay: {
      dialog_mode_active: false,
      participants: [],
      turn_count: 0,
      pass_count: 0,
      conversation_transcript: [],
    },
    command: {
      rank: 'Commander',
      authority_level: 'squad',
      unit_name: '',
      named_officers: [],
      squads: [],
      pending_orders: [],
    },
    quests: {
      active: [],
      completed: [],
      failed: [],
    },
    sex: {
      scene_active: false,
      participants: [],
      tone: '',
      relationship_requirements_met: false,
    },
    memories: {},
    current_mode: 'STANDARD',
    turn_number: 0,
    scene_context: '',
  };
}
