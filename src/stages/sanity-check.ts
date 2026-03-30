// ============================================================================
// Stage 1: Sanity Check — Validate player input against current scene
// ============================================================================

import type { GameState, StageResult, SanityCheckOutput } from '../core/types';
import type { ApiClient } from '../core/api-client';
import type { ModuleRegistry } from '../core/module-registry';

export class SanityCheckStage {
  constructor(
    private api: ApiClient,
    private registry: ModuleRegistry,
  ) {}

  async execute(state: GameState, player_input: string): Promise<StageResult> {
    const system_prompt = this.build_system_prompt();
    const user_prompt = this.build_user_prompt(state, player_input);

    const start = performance.now();
    const response = await this.api.call('sanity-check', system_prompt, user_prompt);
    const duration = Math.round(performance.now() - start);

    const parsed = this.parse_response(response.text);

    return {
      stage: 'sanity-check',
      raw_prompt: user_prompt,
      raw_response: response.text,
      parsed,
      token_count: { prompt: response.prompt_tokens, completion: response.completion_tokens },
      duration_ms: duration,
    };
  }

  private build_system_prompt(): string {
    return `You are the Sanity Check stage of a Star Wars Clone Wars RPG pipeline.

Your ONLY job is to validate whether the player's input is POSSIBLE in the current scene.
You do NOT decide outcomes (success/failure) — that is Mechanic's job.

Rules:
- If the intent is physically possible given the scene, character, and world state → VALID
- If difficult but possible → VALID (difficulty is handled later)
- If it references something not in the scene → INVALID
- If it requires abilities the character doesn't have → INVALID
- Never generate narrative or in-character text
- OOC messages should describe what IS available so the player can make a valid choice

Respond in JSON:
{
  "valid": true/false,
  "confirmed_intent": "string (if valid, the confirmed player intent)",
  "ooc_message": "string (if invalid, explanation with suggestions)"
}`;
  }

  private build_user_prompt(state: GameState, player_input: string): string {
    const location_summary = this.registry.get('LOCATION').get_summary(state);
    const player_summary = this.registry.get('PLAYER').get_summary(state);
    const status_summary = this.registry.get('STATUS').get_summary(state);
    const lore_summary = this.registry.get('LORE').get_summary(state);

    return JSON.stringify({
      player_input,
      scene_context: state.scene_context,
      location: location_summary,
      player: player_summary,
      status_effects: status_summary,
      lore: lore_summary,
    });
  }

  private parse_response(text: string): SanityCheckOutput {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as SanityCheckOutput;
  }
}
