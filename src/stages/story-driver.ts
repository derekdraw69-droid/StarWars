// ============================================================================
// Stage 4: Story Driver — Decide what happens next in the scene
// ============================================================================

import type {
  GameState,
  StageResult,
  StoryDriverOutput,
  MechanicOutput,
  PlannerOutput,
} from '../core/types';
import type { ApiClient } from '../core/api-client';
import type { ModuleRegistry } from '../core/module-registry';

export class StoryDriverStage {
  constructor(
    private api: ApiClient,
    private registry: ModuleRegistry,
  ) {}

  async execute(
    state: GameState,
    mechanics: MechanicOutput,
    plan: PlannerOutput,
    module_data: Record<string, unknown>,
  ): Promise<StageResult> {
    const system_prompt = this.build_system_prompt();
    const user_prompt = this.build_user_prompt(state, mechanics, plan, module_data);

    const start = performance.now();
    const response = await this.api.call('story-driver', system_prompt, user_prompt);
    const duration = Math.round(performance.now() - start);

    const parsed = this.parse_response(response.text);

    return {
      stage: 'story-driver',
      raw_prompt: user_prompt,
      raw_response: response.text,
      parsed,
      token_count: { prompt: response.prompt_tokens, completion: response.completion_tokens },
      duration_ms: duration,
    };
  }

  private build_system_prompt(): string {
    return `You are the Story Driver stage of a Star Wars Clone Wars RPG pipeline.

Your job: decide what happens next based on the mechanical results. This is the "what" — not the "how it looks."

Rules:
- Write functional narrative: what happens, who says what, what changes
- POV filter: only describe what the player character witnesses or senses
- NPC dialogue here is functional (Tier 3 NPCs), not deep roleplay
- Dark Side temptation is sensory/emotional description, never a forced choice
- Scene transitions signal changes (combat starts, scene ends, hyperspace jump)

Respond in JSON:
{
  "scene_text": "The narrative text describing what happens...",
  "npc_dialogue": [{ "npc": "name", "text": "dialogue" }],
  "quest_updates": [{ "quest_id": "...", "update": "..." }],
  "scene_transition": "optional transition signal",
  "world_changes": ["description of world state changes"]
}`;
  }

  private build_user_prompt(
    state: GameState,
    mechanics: MechanicOutput,
    plan: PlannerOutput,
    module_data: Record<string, unknown>,
  ): string {
    return JSON.stringify({
      scene_context: state.scene_context,
      mechanic_results: mechanics,
      activated_modules: plan.activated_modules,
      module_data,
    });
  }

  private parse_response(text: string): StoryDriverOutput {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as StoryDriverOutput;
  }
}
