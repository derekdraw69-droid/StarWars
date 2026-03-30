// ============================================================================
// Stage 6: Roleplay — Personality-driven dialogue for Tier 1/2 NPCs
// ============================================================================

import type {
  GameState,
  StageResult,
  RoleplayOutput,
  PlannerOutput,
} from '../core/types';
import type { ApiClient } from '../core/api-client';
import type { ModuleRegistry } from '../core/module-registry';

export class RoleplayStage {
  constructor(
    private api: ApiClient,
    private registry: ModuleRegistry,
  ) {}

  /** Execute roleplay for all participating NPCs. Returns one StageResult per NPC call. */
  async execute(
    state: GameState,
    plan: PlannerOutput,
    scene_text: string,
    module_data: Record<string, unknown>,
  ): Promise<StageResult[]> {
    const participants = plan.dialog_speaking_order ?? plan.dialog_participants ?? [];
    const is_multi_npc = participants.length > 1;

    // Pass 1: Each NPC responds to the player/scene
    const pass1_results: StageResult[] = [];
    const pass1_outputs: RoleplayOutput[] = [];

    for (const npc_id of participants) {
      const result = await this.execute_single(
        state, npc_id, scene_text, pass1_outputs, module_data, 1,
      );
      pass1_results.push(result);
      pass1_outputs.push(result.parsed as RoleplayOutput);
    }

    if (!is_multi_npc) {
      return pass1_results;
    }

    // Pass 2: Each NPC reacts to what others said in Pass 1
    const pass1_context = pass1_outputs
      .map(o => `${o.npc_id}: ${o.dialogue}`)
      .join('\n');

    const pass2_results: StageResult[] = [];
    for (const npc_id of participants) {
      const result = await this.execute_single(
        state, npc_id, `${scene_text}\n\n${pass1_context}`, [], module_data, 2,
      );
      pass2_results.push(result);
    }

    return [...pass1_results, ...pass2_results];
  }

  private async execute_single(
    state: GameState,
    npc_id: string,
    scene_text: string,
    prior_outputs: RoleplayOutput[],
    module_data: Record<string, unknown>,
    pass_number: number,
  ): Promise<StageResult> {
    const npc = state.npcs.registry[npc_id];
    const system_prompt = this.build_system_prompt(npc_id, pass_number);
    const user_prompt = this.build_user_prompt(state, npc_id, scene_text, prior_outputs, module_data);

    const start = performance.now();
    const response = await this.api.call('roleplay', system_prompt, user_prompt);
    const duration = Math.round(performance.now() - start);

    const parsed = this.parse_response(response.text, npc_id);

    return {
      stage: 'roleplay',
      raw_prompt: user_prompt,
      raw_response: response.text,
      parsed,
      token_count: { prompt: response.prompt_tokens, completion: response.completion_tokens },
      duration_ms: duration,
    };
  }

  private build_system_prompt(npc_id: string, pass_number: number): string {
    const pass_instruction = pass_number === 1
      ? 'Respond to the player and the current scene.'
      : 'React to what other NPCs said. You may agree, disagree, add to the conversation, or stay quiet.';

    return `You are the Roleplay stage of a Star Wars Clone Wars RPG pipeline.
You are generating dialogue and behavior for NPC: ${npc_id} (Pass ${pass_number}).

${pass_instruction}

Rules:
- Stay in character based on the NPC's personality, speech patterns, mood
- POV filter: player sees words and visible behavior, never inner thoughts
- Propose relationship shifts based on the interaction
- Suggest memory tags for this exchange

Respond in JSON:
{
  "npc_id": "${npc_id}",
  "dialogue": "What the NPC says...",
  "body_language": "Visible behavior and expressions...",
  "relationship_shifts": [{ "dimension": "approval|trust|romance", "change": N }],
  "mood_change": "new mood if changed (optional)",
  "memory_tag_suggestions": ["TAG", ...]
}`;
  }

  private build_user_prompt(
    state: GameState,
    npc_id: string,
    scene_text: string,
    prior_outputs: RoleplayOutput[],
    module_data: Record<string, unknown>,
  ): string {
    const npc = state.npcs.registry[npc_id];
    const relationship = state.relationships.player_to_npc[npc_id];

    return JSON.stringify({
      scene: scene_text,
      npc_profile: npc,
      relationship,
      prior_npc_responses: prior_outputs.map(o => ({
        npc_id: o.npc_id,
        dialogue: o.dialogue,
      })),
      conversation_transcript: state.roleplay.conversation_transcript,
      module_data,
    });
  }

  private parse_response(text: string, fallback_npc_id: string): RoleplayOutput {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned) as RoleplayOutput;
    if (!parsed.npc_id) parsed.npc_id = fallback_npc_id;
    return parsed;
  }
}
