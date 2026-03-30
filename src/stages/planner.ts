// ============================================================================
// Stage 2: Planner — Decide which modules are relevant, detect mode
// ============================================================================

import type { GameState, StageResult, PlannerOutput, ModuleId } from '../core/types';
import type { ApiClient } from '../core/api-client';
import type { ModuleRegistry } from '../core/module-registry';

export class PlannerStage {
  constructor(
    private api: ApiClient,
    private registry: ModuleRegistry,
  ) {}

  async execute(state: GameState, confirmed_intent: string): Promise<StageResult> {
    const system_prompt = this.build_system_prompt();
    const user_prompt = this.build_user_prompt(state, confirmed_intent);

    const start = performance.now();
    const response = await this.api.call('planner', system_prompt, user_prompt);
    const duration = Math.round(performance.now() - start);

    const parsed = this.parse_response(response.text);

    return {
      stage: 'planner',
      raw_prompt: user_prompt,
      raw_response: response.text,
      parsed,
      token_count: { prompt: response.prompt_tokens, completion: response.completion_tokens },
      duration_ms: duration,
    };
  }

  private build_system_prompt(): string {
    return `You are the Planner stage of a Star Wars Clone Wars RPG pipeline.

Your job:
1. Decide the mode: STANDARD, DIALOG, or COMBAT
2. List which modules are relevant for this turn (by module ID)
3. Provide a brief context note per activated module
4. If DIALOG mode: list participating NPCs and speaking order

Available module IDs: PLAYER, PARTY, RELATIONSHIP, STATUS, LOCATION, LORE, TIME, TRAVEL, COMBAT, FORCE, SKILLCHECK, INVENTORY, ECONOMY, NPC, ROLEPLAY, SEX, COMMAND, QUEST

Rules:
- Never generate narrative text, only structured decisions
- Trust that Sanity Check has already validated the input
- Dialog Mode: player addresses a companion, key NPC initiates conversation
- Dialog Mode only for Tier 1/2 NPCs in appropriate settings

Respond in JSON:
{
  "mode": "STANDARD" | "DIALOG" | "COMBAT",
  "activated_modules": [{ "module_id": "...", "context_note": "..." }],
  "dialog_participants": ["npc_id", ...] (optional),
  "dialog_speaking_order": ["npc_id", ...] (optional),
  "memory_tags": ["TAG", ...] (optional)
}`;
  }

  private build_user_prompt(state: GameState, confirmed_intent: string): string {
    const summaries = this.registry.get_all_summaries(state);

    return JSON.stringify({
      confirmed_intent,
      current_mode: state.current_mode,
      scene_context: state.scene_context,
      module_summaries: summaries,
    });
  }

  private parse_response(text: string): PlannerOutput {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as PlannerOutput;
  }
}
