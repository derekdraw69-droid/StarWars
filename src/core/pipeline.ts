// ============================================================================
// Pipeline Engine — Orchestrates the 6-stage turn processing pipeline
// ============================================================================

import type {
  GameState,
  GameMode,
  PipelineResult,
  StageResult,
  PipelineError,
  SanityCheckOutput,
  PlannerOutput,
  MechanicOutput,
  StoryDriverOutput,
  NarratorOutput,
  RoleplayOutput,
  DebugPanelData,
} from './types';
import type { ApiClient } from './api-client';
import type { ModuleRegistry } from './module-registry';
import type { StateManager } from './state';
import { SanityCheckStage } from '../stages/sanity-check';
import { PlannerStage } from '../stages/planner';
import { MechanicStage } from '../stages/mechanic';
import { StoryDriverStage } from '../stages/story-driver';
import { NarratorStage } from '../stages/narrator';
import { RoleplayStage } from '../stages/roleplay';

export interface PipelineConfig {
  narrator_enabled: boolean;
}

export class Pipeline {
  private sanity_check: SanityCheckStage;
  private planner: PlannerStage;
  private mechanic: MechanicStage;
  private story_driver: StoryDriverStage;
  private narrator: NarratorStage;
  private roleplay: RoleplayStage;

  constructor(
    private api: ApiClient,
    private registry: ModuleRegistry,
    private state_manager: StateManager,
    private config: PipelineConfig,
  ) {
    this.sanity_check = new SanityCheckStage(api, registry);
    this.planner = new PlannerStage(api, registry);
    this.mechanic = new MechanicStage(api, registry);
    this.story_driver = new StoryDriverStage(api, registry);
    this.narrator = new NarratorStage(api, registry);
    this.roleplay = new RoleplayStage(api, registry);
  }

  async process_turn(player_input: string): Promise<PipelineResult | PipelineError> {
    const stages: StageResult[] = [];
    const start = performance.now();

    const state = this.state_manager.begin_turn();

    try {
      // Stage 1: Sanity Check
      const sanity_result = await this.sanity_check.execute(state, player_input);
      stages.push(sanity_result);
      const sanity: SanityCheckOutput = sanity_result.parsed as SanityCheckOutput;

      if (!sanity.valid) {
        this.state_manager.rollback();
        return this.build_result(stages, state.current_mode, sanity.ooc_message ?? '', start);
      }

      const confirmed_intent = sanity.confirmed_intent ?? player_input;

      // Stage 2: Planner
      const planner_result = await this.planner.execute(state, confirmed_intent);
      stages.push(planner_result);
      const plan: PlannerOutput = planner_result.parsed as PlannerOutput;

      const mode = plan.mode;
      const activated_ids = plan.activated_modules.map(a => a.module_id);
      const module_data = this.registry.get_activated_data(state, activated_ids);

      // Stage 3: Mechanic
      const mechanic_result = await this.mechanic.execute(state, confirmed_intent, plan, module_data);
      stages.push(mechanic_result);
      const mechanics: MechanicOutput = mechanic_result.parsed as MechanicOutput;

      // Stage 4: Story Driver
      const story_result = await this.story_driver.execute(state, mechanics, plan, module_data);
      stages.push(story_result);
      const story: StoryDriverOutput = story_result.parsed as StoryDriverOutput;

      // Stage 5: Narrator (optional)
      let final_text = story.scene_text;
      if (this.config.narrator_enabled) {
        const narrator_result = await this.narrator.execute(state, story, module_data);
        stages.push(narrator_result);
        const narration: NarratorOutput = narrator_result.parsed as NarratorOutput;
        final_text = narration.enhanced_scene;
      }

      // Stage 6: Roleplay (conditional — only if Tier 1/2 NPCs are involved)
      let roleplay_text = '';
      if (plan.dialog_participants && plan.dialog_participants.length > 0) {
        const roleplay_results = await this.roleplay.execute(state, plan, final_text, module_data);
        stages.push(...roleplay_results);
        const roleplay_outputs = roleplay_results.map(r => r.parsed as RoleplayOutput);
        roleplay_text = roleplay_outputs.map(r => `${r.npc_id}: ${r.dialogue}`).join('\n\n');
      }

      // Compose player output
      const player_output = roleplay_text ? `${final_text}\n\n${roleplay_text}` : final_text;

      // Commit state
      this.state_manager.commit();

      return this.build_result(stages, mode, player_output, start);

    } catch (err) {
      this.state_manager.rollback();
      const failed_stage = stages.length > 0 ? stages[stages.length - 1].stage : 'sanity-check';
      return {
        stage: failed_stage,
        error_type: 'API_ERROR',
        message: err instanceof Error ? err.message : String(err),
        timestamp: Date.now(),
      } satisfies PipelineError;
    }
  }

  private build_result(
    stages: StageResult[],
    mode: GameMode,
    player_output: string,
    start_time: number,
  ): PipelineResult {
    const total_tokens = stages.reduce(
      (sum, s) => sum + s.token_count.prompt + s.token_count.completion, 0
    );
    return {
      stages,
      mode,
      player_output,
      total_tokens,
      total_api_calls: stages.length,
      total_duration_ms: Math.round(performance.now() - start_time),
    };
  }

  build_debug_data(result: PipelineResult, state: GameState): DebugPanelData {
    return {
      stages: result.stages,
      total_tokens: result.total_tokens,
      total_api_calls: result.total_api_calls,
      total_duration_ms: result.total_duration_ms,
      mode: result.mode,
      sanity_check_attempts: 1,
      memory_tags_loaded: [],
      npc_tier_promotions: [],
      dark_side_alignment: state.player.dark_side_alignment,
      dark_side_change: 0,
    };
  }
}
