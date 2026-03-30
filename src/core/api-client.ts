// ============================================================================
// Gemini API Client — Flash/Pro model routing with rate limit awareness
// ============================================================================

import { GoogleGenerativeAI, type GenerativeModel } from '@google/generative-ai';
import type { GeminiModel, PipelineStage } from './types';
import { MODEL_ROUTING } from './types';

interface ApiCallResult {
  text: string;
  prompt_tokens: number;
  completion_tokens: number;
  duration_ms: number;
}

const MODEL_IDS: Record<GeminiModel, string> = {
  flash: 'gemini-2.5-flash',
  pro: 'gemini-2.5-pro',
};

// Free tier rate limits
const RATE_LIMITS: Record<GeminiModel, { rpm: number; rpd: number }> = {
  flash: { rpm: 10, rpd: 500 },
  pro: { rpm: 5, rpd: 100 },
};

export class ApiClient {
  private genai: GoogleGenerativeAI;
  private models: Record<GeminiModel, GenerativeModel>;
  private call_timestamps: Record<GeminiModel, number[]> = { flash: [], pro: [] };
  private daily_counts: Record<GeminiModel, number> = { flash: 0, pro: 0 };

  constructor(api_key: string) {
    this.genai = new GoogleGenerativeAI(api_key);
    this.models = {
      flash: this.genai.getGenerativeModel({ model: MODEL_IDS.flash }),
      pro: this.genai.getGenerativeModel({ model: MODEL_IDS.pro }),
    };
  }

  async call(stage: PipelineStage, system_prompt: string, user_prompt: string): Promise<ApiCallResult> {
    const model_type = MODEL_ROUTING[stage];
    await this.wait_for_rate_limit(model_type);

    const model = this.models[model_type];
    const start = performance.now();

    const result = await model.generateContent({
      systemInstruction: system_prompt,
      contents: [{ role: 'user', parts: [{ text: user_prompt }] }],
    });

    const duration_ms = Math.round(performance.now() - start);
    const response = result.response;
    const text = response.text();
    const usage = response.usageMetadata;

    this.record_call(model_type);

    return {
      text,
      prompt_tokens: usage?.promptTokenCount ?? 0,
      completion_tokens: usage?.candidatesTokenCount ?? 0,
      duration_ms,
    };
  }

  private async wait_for_rate_limit(model: GeminiModel): Promise<void> {
    const limits = RATE_LIMITS[model];
    const now = Date.now();
    const one_minute_ago = now - 60_000;

    // Clean old timestamps
    this.call_timestamps[model] = this.call_timestamps[model].filter(t => t > one_minute_ago);

    const recent_calls = this.call_timestamps[model].length;
    if (recent_calls >= limits.rpm) {
      const oldest = this.call_timestamps[model][0];
      const wait_ms = oldest - one_minute_ago + 500; // 500ms buffer
      await this.sleep(wait_ms);
    }
  }

  private record_call(model: GeminiModel): void {
    this.call_timestamps[model].push(Date.now());
    this.daily_counts[model]++;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  get_daily_usage(): Record<GeminiModel, { used: number; limit: number }> {
    return {
      flash: { used: this.daily_counts.flash, limit: RATE_LIMITS.flash.rpd },
      pro: { used: this.daily_counts.pro, limit: RATE_LIMITS.pro.rpd },
    };
  }
}
