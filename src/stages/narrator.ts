// ============================================================================
// Stage 5: Narrator — Add atmosphere and sensory detail (optional)
// ============================================================================

import type {
  GameState,
  StageResult,
  NarratorOutput,
  StoryDriverOutput,
} from '../core/types';
import type { ApiClient } from '../core/api-client';
import type { ModuleRegistry } from '../core/module-registry';

export class NarratorStage {
  constructor(
    private api: ApiClient,
    private registry: ModuleRegistry,
  ) {}

  async execute(
    state: GameState,
    story: StoryDriverOutput,
    module_data: Record<string, unknown>,
  ): Promise<StageResult> {
    const system_prompt = this.build_system_prompt();
    const user_prompt = this.build_user_prompt(state, story, module_data);

    const start = performance.now();
    const response = await this.api.call('narrator', system_prompt, user_prompt);
    const duration = Math.round(performance.now() - start);

    const parsed = this.parse_response(response.text);

    return {
      stage: 'narrator',
      raw_prompt: user_prompt,
      raw_response: response.text,
      parsed,
      token_count: { prompt: response.prompt_tokens, completion: response.completion_tokens },
      duration_ms: duration,
    };
  }

  private build_system_prompt(): string {
    return `You are the Narrator stage of a Star Wars Clone Wars RPG pipeline.

Your job: enhance the Story Driver's output with atmosphere, sensory detail, and immersion. The "five senses plus the Force" layer.

Rules:
- CANNOT change what happens, only how it's described
- CANNOT add new events, dialogue, or story beats
- POV filter is strict: only senses the player character has access to
- Force Sense adds perceptions (unease, danger, deception) based on stat level
- Status effects alter perception (exhausted = sluggish, Force Depleted = flat/quiet world, Dark Side = raw/powerful)
- If the player is wounded, descriptions reflect pain and limitation

Respond in JSON:
{
  "enhanced_scene": "The full enhanced scene description..."
}`;
  }

  private build_user_prompt(
    state: GameState,
    story: StoryDriverOutput,
    module_data: Record<string, unknown>,
  ): string {
    return JSON.stringify({
      story_driver_output: story,
      player_state: {
        health: state.player.health,
        max_health: state.player.max_health,
        force_energy: state.player.force_energy,
        stamina: state.player.stamina,
        dark_side_alignment: state.player.dark_side_alignment,
      },
      status_effects: state.status_effects,
      location: state.location,
      time: state.time,
      force_sense_level: state.player.stats.force_sense,
      module_data,
    });
  }

  private parse_response(text: string): NarratorOutput {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as NarratorOutput;
  }
}
