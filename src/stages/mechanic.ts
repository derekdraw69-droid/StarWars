// ============================================================================
// Stage 3: Mechanic — Evaluate outcomes for all game mechanics
// ============================================================================

import type {
  GameState,
  StageResult,
  MechanicOutput,
  PlannerOutput,
} from '../core/types';
import type { ApiClient } from '../core/api-client';
import type { ModuleRegistry } from '../core/module-registry';

export class MechanicStage {
  constructor(
    private api: ApiClient,
    private registry: ModuleRegistry,
  ) {}

  async execute(
    state: GameState,
    confirmed_intent: string,
    plan: PlannerOutput,
    module_data: Record<string, unknown>,
  ): Promise<StageResult> {
    const system_prompt = this.build_system_prompt();
    const user_prompt = this.build_user_prompt(confirmed_intent, plan, module_data);

    const start = performance.now();
    const response = await this.api.call('mechanic', system_prompt, user_prompt);
    const duration = Math.round(performance.now() - start);

    const parsed = this.parse_response(response.text);

    return {
      stage: 'mechanic',
      raw_prompt: user_prompt,
      raw_response: response.text,
      parsed,
      token_count: { prompt: response.prompt_tokens, completion: response.completion_tokens },
      duration_ms: duration,
    };
  }

  private build_system_prompt(): string {
    return `You are the Mechanic stage of a Star Wars Clone Wars RPG pipeline.

Your job: evaluate outcomes for all game mechanics this turn. NO dice rolls — use the character's stats, skills, conditions, and situational context.

Outcome scale:
- CRITICAL_SUCCESS: exceptional outcome, beyond what was attempted
- SUCCESS: intent achieved as planned
- PARTIAL_SUCCESS: partially works, with complications
- FAILURE: doesn't work, no additional consequences
- CRITICAL_FAILURE: fails and creates new problems

Difficulty scale: TRIVIAL / EASY / MODERATE / HARD / EXTREME / NEARLY_IMPOSSIBLE

Rules:
- Never describe anything, only evaluate and calculate
- Higher skill = more consistent success, but context matters
- Flag Dark Side usage if Force ability was used with anger/emotion
- Propose state changes (committed after full pipeline completes)

Respond in JSON:
{
  "skill_checks": [{ "check": "...", "stat": "...", "level": N, "context": "...", "difficulty": "...", "result": "...", "detail": "..." }],
  "state_changes": { "health": N, "force_energy": N, "stamina": N, ... },
  "force_changes": { "ability": "...", "cost": N, "result": "...", "detail": "..." } (optional),
  "dark_side_change": N (optional),
  "time_advance": { "amount": "...", "new_time": "...", "new_phase": "..." } (optional)
}`;
  }

  private build_user_prompt(
    confirmed_intent: string,
    plan: PlannerOutput,
    module_data: Record<string, unknown>,
  ): string {
    return JSON.stringify({
      confirmed_intent,
      activated_modules: plan.activated_modules,
      module_data,
    });
  }

  private parse_response(text: string): MechanicOutput {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned) as MechanicOutput;
  }
}
