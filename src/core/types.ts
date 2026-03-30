// ============================================================================
// STAR WARS CLONE WARS RPG — Core Type Definitions
// ============================================================================

// --- Pipeline Types ---

export type PipelineStage =
  | 'sanity-check'
  | 'planner'
  | 'mechanic'
  | 'story-driver'
  | 'narrator'
  | 'roleplay';

export type GameMode = 'STANDARD' | 'DIALOG' | 'COMBAT';

export type GeminiModel = 'flash' | 'pro';

export const MODEL_ROUTING: Record<PipelineStage, GeminiModel> = {
  'sanity-check': 'flash',
  'planner': 'flash',
  'mechanic': 'flash',
  'story-driver': 'pro',
  'narrator': 'pro',
  'roleplay': 'pro',
};

export interface StageResult {
  stage: PipelineStage;
  raw_prompt: string;
  raw_response: string;
  parsed: unknown;
  token_count: { prompt: number; completion: number };
  duration_ms: number;
}

export interface PipelineResult {
  stages: StageResult[];
  mode: GameMode;
  player_output: string;
  total_tokens: number;
  total_api_calls: number;
  total_duration_ms: number;
}

// --- Sanity Check ---

export interface SanityCheckOutput {
  valid: boolean;
  confirmed_intent?: string;
  ooc_message?: string;
}

// --- Planner ---

export interface PlannerModuleActivation {
  module_id: ModuleId;
  context_note: string;
}

export interface PlannerOutput {
  mode: GameMode;
  activated_modules: PlannerModuleActivation[];
  dialog_participants?: string[];
  dialog_speaking_order?: string[];
  memory_tags?: MemoryTag[];
}

// --- Mechanic ---

export type OutcomeScale =
  | 'CRITICAL_SUCCESS'
  | 'SUCCESS'
  | 'PARTIAL_SUCCESS'
  | 'FAILURE'
  | 'CRITICAL_FAILURE';

export type DifficultyScale =
  | 'TRIVIAL'
  | 'EASY'
  | 'MODERATE'
  | 'HARD'
  | 'EXTREME'
  | 'NEARLY_IMPOSSIBLE';

export interface SkillCheckResult {
  check: string;
  stat: StatName;
  level: number;
  context: string;
  difficulty: DifficultyScale;
  result: OutcomeScale;
  detail: string;
}

export interface MechanicOutput {
  skill_checks: SkillCheckResult[];
  state_changes: Partial<PlayerState>;
  force_changes?: { ability: string; cost: number; result: OutcomeScale; detail: string };
  dark_side_change?: number;
  time_advance?: { amount: string; new_time: string; new_phase: TimePhase };
}

// --- Story Driver ---

export interface StoryDriverOutput {
  scene_text: string;
  npc_dialogue: { npc: string; text: string }[];
  quest_updates: { quest_id: string; update: string }[];
  scene_transition?: string;
  world_changes: string[];
}

// --- Narrator ---

export interface NarratorOutput {
  enhanced_scene: string;
}

// --- Roleplay ---

export interface RoleplayOutput {
  npc_id: string;
  dialogue: string;
  body_language: string;
  relationship_shifts: { dimension: 'approval' | 'trust' | 'romance'; change: number }[];
  mood_change?: string;
  memory_tag_suggestions: MemoryTag[];
}

// --- Module System ---

export type ModuleId =
  | 'PLAYER'
  | 'PARTY'
  | 'RELATIONSHIP'
  | 'STATUS'
  | 'LOCATION'
  | 'LORE'
  | 'TIME'
  | 'TRAVEL'
  | 'COMBAT'
  | 'FORCE'
  | 'SKILLCHECK'
  | 'INVENTORY'
  | 'ECONOMY'
  | 'NPC'
  | 'ROLEPLAY'
  | 'SEX'
  | 'COMMAND'
  | 'QUEST';

// --- Player & Stats ---

export type StatName =
  | 'force_attunement'
  | 'lightsaber_combat'
  | 'willpower'
  | 'force_control'
  | 'force_sense'
  | 'diplomacy'
  | 'physical_conditioning'
  | 'piloting';

export interface PlayerState {
  name: string;
  species: Species;
  gender: string;
  age: number;
  jedi_rank: 'Padawan' | 'Knight' | 'Master';
  stats: Record<StatName, number>;
  health: number;
  max_health: number;
  force_energy: number;
  max_force_energy: number;
  stamina: number;
  max_stamina: number;
  experience: number;
  level: number;
  dark_side_alignment: number;
  lightsaber: LightsaberDetails;
  equipped_gear: string[];
  background: string;
  former_master: FormerMaster;
}

export type Species =
  | 'Human'
  | 'Togruta'
  | 'Twilek'
  | 'Zabrak'
  | 'Mirialan'
  | 'Nautolan'
  | 'KelDor'
  | 'Cerean';

export interface LightsaberDetails {
  crystal_color: string;
  hilt_style: string;
}

export interface FormerMaster {
  name: string;
  species: string;
  personality: string;
  teaching_style: string;
  death_circumstances: string;
}

// --- Party ---

export type PartyActivity =
  | 'on_mission'
  | 'traveling'
  | 'in_camp'
  | 'at_temple'
  | 'aboard_ship';

export interface PartyState {
  companion_ids: string[];
  activity: PartyActivity;
  composition_notes: string;
}

// --- Relationships ---

export type RelationshipStage =
  | 'stranger'
  | 'acquaintance'
  | 'friend'
  | 'close_friend'
  | 'rival'
  | 'romantic_partner';

export interface RelationshipScores {
  approval: number;
  trust: number;
  romance: number;
  stage: RelationshipStage;
}

export interface RelationshipState {
  player_to_npc: Record<string, RelationshipScores>;
  npc_to_npc: Record<string, Record<string, RelationshipScores>>;
}

// --- Status Effects ---

export interface StatusEffect {
  name: string;
  source: string;
  duration_turns?: number;
  duration_time?: string;
  mechanical_impact: string;
  narrative_flavor: string;
}

export interface StatusEffectState {
  player_effects: StatusEffect[];
  companion_effects: Record<string, StatusEffect[]>;
}

// --- Location ---

export type LocationType =
  | 'planet_surface'
  | 'space_station'
  | 'starship_interior'
  | 'jedi_temple'
  | 'city'
  | 'battlefield'
  | 'wilderness'
  | 'underground'
  | 'orbital';

export interface LocationState {
  name: string;
  type: LocationType;
  description: string;
  sub_locations: string[];
  connected_locations: string[];
  points_of_interest: string[];
  environmental_conditions: string;
  available_npcs: string[];
  available_vendors: string[];
  planet: PlanetData;
  force_sensitive: boolean;
  force_location_type?: 'jedi_temple' | 'dark_side_nexus' | 'vergence';
}

export interface PlanetData {
  name: string;
  system: string;
  region: string;
  allegiance: 'Republic' | 'Separatist' | 'Neutral';
}

// --- Lore ---

export interface LoreState {
  current_war_date: string;
  war_phase: 'early_war' | 'mid_war' | 'late_war' | 'fall_of_republic';
  major_events_occurred: string[];
  story_so_far: string;
  world_rules: string[];
  known_lore: string[];
}

// --- Time ---

export type TimePhase =
  | 'Dawn'
  | 'Morning'
  | 'Afternoon'
  | 'Evening'
  | 'Night'
  | 'Midnight';

export interface TimeState {
  hour: number;
  minute: number;
  date: string;
  phase: TimePhase;
  war_phase: 'early_war' | 'mid_war' | 'late_war' | 'fall_of_republic';
}

// --- Travel ---

export interface TravelState {
  available_destinations: TravelDestination[];
  current_travel?: ActiveTravel;
}

export interface TravelDestination {
  name: string;
  method: 'on_foot' | 'speeder' | 'starfighter' | 'capital_ship' | 'hyperspace';
  travel_time: string;
}

export interface ActiveTravel {
  destination: string;
  method: string;
  time_remaining: string;
}

// --- Combat ---

export type CombatType =
  | 'lightsaber_duel'
  | 'blaster_firefight'
  | 'mixed'
  | 'space_battle'
  | 'large_scale_battle';

export interface Combatant {
  id: string;
  name: string;
  type: 'player' | 'companion' | 'clone' | 'enemy';
  health: number;
  max_health: number;
  position: string;
  equipped_weapon: string;
}

export interface CombatState {
  active: boolean;
  combat_type?: CombatType;
  round: number;
  combatants: Combatant[];
  combat_log: string[];
  victory_conditions: string;
  defeat_conditions: string;
}

// --- Force ---

export type ForceCategory = 'Light' | 'Dark' | 'Neutral';

export interface ForceAbility {
  name: string;
  category: ForceCategory;
  force_energy_cost: number;
  effect: string;
  stat_requirement: { stat: StatName; min_level: number };
}

export interface ForceState {
  known_abilities: ForceAbility[];
  dark_side_alignment: number;
  active_effects: string[];
  location_modifier?: 'light_boost' | 'dark_boost' | 'suppressed';
}

// --- Inventory ---

export type ItemType =
  | 'weapon'
  | 'armor'
  | 'tool'
  | 'medical'
  | 'datapad'
  | 'holocron'
  | 'key_item';

export interface InventoryItem {
  id: string;
  name: string;
  type: ItemType;
  description: string;
  quantity: number;
  properties: Record<string, string>;
}

export interface InventoryState {
  items: InventoryItem[];
}

// --- Economy ---

export interface VendorItem {
  item_id: string;
  name: string;
  price: number;
  available: boolean;
}

export interface EconomyState {
  credits: number;
  transaction_log: { item: string; amount: number; type: 'buy' | 'sell' }[];
}

// --- NPC ---

export type NPCTier = 1 | 2 | 3;

export type DialogueDisposition =
  | 'friendly'
  | 'neutral'
  | 'hostile'
  | 'afraid'
  | 'respectful'
  | 'suspicious';

export interface NPCScheduleEntry {
  time_phase: TimePhase;
  location: string;
  activity: string;
}

export interface NPCProfile {
  id: string;
  name: string;
  species: string;
  role: string;
  tier: NPCTier;
  location: string;
  appearance: string;
  personality: string;
  speech_patterns?: string;
  values?: string;
  fears?: string;
  goals?: string;
  mood?: string;
  mood_cause?: string;
  dialogue_disposition: DialogueDisposition;
  schedule?: NPCScheduleEntry[];
  companion_candidate?: boolean;
  memory_ids?: string[];
}

export interface NPCGenerationTemplate {
  id: string;
  role: string;
  species_pool: string[];
  personality_traits: string[];
  disposition_default: DialogueDisposition;
}

export interface NPCTierPromotion {
  npc_id: string;
  from: NPCTier;
  to: NPCTier;
  reason: string;
  turn: number;
}

export interface NPCState {
  registry: Record<string, NPCProfile>;
  generation_templates: NPCGenerationTemplate[];
  promotion_log: NPCTierPromotion[];
}

// --- Roleplay Module State ---

export interface RoleplayModuleState {
  dialog_mode_active: boolean;
  participants: string[];
  turn_count: number;
  pass_count: number;
  conversation_transcript: { speaker: string; text: string }[];
}

// --- Command ---

export interface CloneSquad {
  id: string;
  unit_count: number;
  morale: 'high' | 'steady' | 'low' | 'broken';
  health: 'full_strength' | 'battered' | 'critical' | 'wiped_out';
}

export interface CommandState {
  rank: string;
  authority_level: string;
  unit_name: string;
  named_officers: string[];
  squads: CloneSquad[];
  pending_orders: string[];
}

// --- Quest ---

export type QuestType =
  | 'main_campaign'
  | 'jedi_order'
  | 'companion_personal'
  | 'side_mission'
  | 'hidden';

export interface QuestObjective {
  description: string;
  completed: boolean;
}

export interface Quest {
  id: string;
  title: string;
  type: QuestType;
  description: string;
  objectives: QuestObjective[];
  stage: number;
  giver_npc_id?: string;
  rewards: string[];
}

export interface QuestState {
  active: Quest[];
  completed: Quest[];
  failed: Quest[];
}

// --- Sex Module ---

export interface SexModuleState {
  scene_active: boolean;
  participants: string[];
  tone: string;
  relationship_requirements_met: boolean;
}

// --- Memory System ---

export type MemoryTag =
  | 'IMPORTANT'
  | 'COMBAT'
  | 'TRAINING'
  | 'RELATIONSHIP'
  | 'MISSION'
  | 'PERSONAL'
  | 'LOCATION'
  | 'LORE'
  | 'HUMOR'
  | 'CONFLICT'
  | 'DECISION'
  | 'ROUTINE';

export interface MemoryEntry {
  id: string;
  source_conversation_id: string;
  active_participants: string[];
  present_witnesses: string[];
  location: string;
  time: string;
  tags: MemoryTag[];
  summary: string;
  key_quotes: string[];
  relationship_changes: { npc_id: string; dimension: string; change: number }[];
  follow_up_flags: string[];
}

// --- Full Game State ---

export interface GameState {
  player: PlayerState;
  party: PartyState;
  relationships: RelationshipState;
  status_effects: StatusEffectState;
  location: LocationState;
  lore: LoreState;
  time: TimeState;
  travel: TravelState;
  combat: CombatState;
  force: ForceState;
  inventory: InventoryState;
  economy: EconomyState;
  npcs: NPCState;
  roleplay: RoleplayModuleState;
  command: CommandState;
  quests: QuestState;
  sex: SexModuleState;
  memories: Record<string, MemoryEntry[]>;
  current_mode: GameMode;
  turn_number: number;
  scene_context: string;
}

// --- Debug Panel ---

export interface DebugPanelData {
  stages: StageResult[];
  total_tokens: number;
  total_api_calls: number;
  total_duration_ms: number;
  mode: GameMode;
  sanity_check_attempts: number;
  memory_tags_loaded: MemoryTag[];
  memory_processor_output?: MemoryEntry[];
  npc_tier_promotions: { npc_id: string; from: NPCTier; to: NPCTier }[];
  dark_side_alignment: number;
  dark_side_change: number;
}

// --- Error Handling ---

export type ErrorType = 'API_ERROR' | 'PARSE_ERROR' | 'TIMEOUT' | 'CONTEXT_ERROR';

export interface PipelineError {
  stage: PipelineStage;
  error_type: ErrorType;
  message: string;
  raw_response?: string;
  prompt_sent?: string;
  timestamp: number;
}
