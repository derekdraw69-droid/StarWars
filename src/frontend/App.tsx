import React, { useState, useCallback, useRef } from 'react';
import { ApiClient } from '../core/api-client';
import { StateManager } from '../core/state';
import { Pipeline } from '../core/pipeline';
import { create_registry } from '../modules';
import { create_initial_state } from '../core/initial-state';
import type { PipelineResult, PipelineError, DebugPanelData } from '../core/types';

type AppPhase = 'setup' | 'playing';

export function App() {
  const [phase, setPhase] = useState<AppPhase>('setup');
  const [api_key, setApiKey] = useState('');
  const [input, setInput] = useState('');
  const [output_log, setOutputLog] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debug_data, setDebugData] = useState<DebugPanelData | null>(null);
  const [debug_open, setDebugOpen] = useState(false);
  const [narrator_enabled, setNarratorEnabled] = useState(true);

  const pipeline_ref = useRef<Pipeline | null>(null);
  const state_manager_ref = useRef<StateManager | null>(null);

  const handle_start = useCallback(() => {
    if (!api_key.trim()) return;

    const api = new ApiClient(api_key.trim());
    const registry = create_registry();
    const saved = StateManager.load_save();
    const state_manager = new StateManager(saved ?? create_initial_state());
    const pipeline = new Pipeline(api, registry, state_manager, { narrator_enabled });

    pipeline_ref.current = pipeline;
    state_manager_ref.current = state_manager;
    setPhase('playing');

    if (saved) {
      setOutputLog(['[Save loaded. Resuming game...]']);
    }
  }, [api_key, narrator_enabled]);

  const handle_submit = useCallback(async () => {
    const pipeline = pipeline_ref.current;
    const state_manager = state_manager_ref.current;
    if (!pipeline || !state_manager || !input.trim()) return;

    setProcessing(true);
    setError(null);

    const result = await pipeline.process_turn(input.trim());

    if ('error_type' in result) {
      const err = result as PipelineError;
      setError(`[OOC: System error at ${err.stage}. ${err.message}]`);
    } else {
      const pr = result as PipelineResult;
      setOutputLog(prev => [...prev, `> ${input}`, pr.player_output]);
      setDebugData(pipeline.build_debug_data(pr, state_manager.state));
    }

    setInput('');
    setProcessing(false);
  }, [input]);

  if (phase === 'setup') {
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>STAR WARS: CLONE WARS</h1>
        <p style={styles.subtitle}>AI-Driven RPG System</p>
        <div style={styles.setup_form}>
          <label style={styles.label}>Gemini API Key</label>
          <input
            type="password"
            value={api_key}
            onChange={e => setApiKey(e.target.value)}
            placeholder="Enter your Gemini API key..."
            style={styles.input}
          />
          <label style={styles.checkbox_label}>
            <input
              type="checkbox"
              checked={narrator_enabled}
              onChange={e => setNarratorEnabled(e.target.checked)}
            />
            Enable Narrator (atmospheric descriptions)
          </label>
          <button onClick={handle_start} style={styles.button} disabled={!api_key.trim()}>
            Initialize System
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.header_title}>CLONE WARS RPG</h2>
        <span style={styles.turn_counter}>Turn {state_manager_ref.current?.state.turn_number ?? 0}</span>
      </div>

      <div style={styles.output_area}>
        {output_log.map((line, i) => (
          <p key={i} style={line.startsWith('>') ? styles.player_line : styles.scene_line}>
            {line}
          </p>
        ))}
        {error && <p style={styles.error_line}>{error}</p>}
      </div>

      <div style={styles.input_area}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !processing && handle_submit()}
          placeholder={processing ? 'Processing...' : 'What do you do?'}
          disabled={processing}
          style={styles.game_input}
        />
        <button onClick={handle_submit} disabled={processing || !input.trim()} style={styles.button}>
          {processing ? '...' : 'Submit'}
        </button>
      </div>

      <button onClick={() => setDebugOpen(!debug_open)} style={styles.debug_toggle}>
        {debug_open ? 'Hide Debug' : 'Debug'}
      </button>

      {debug_open && debug_data && (
        <div style={styles.debug_panel}>
          <p>Mode: {debug_data.mode} | Calls: {debug_data.total_api_calls} | Tokens: {debug_data.total_tokens} | Time: {debug_data.total_duration_ms}ms</p>
          <p>Dark Side: {debug_data.dark_side_alignment} ({debug_data.dark_side_change >= 0 ? '+' : ''}{debug_data.dark_side_change})</p>
          {debug_data.stages.map((s, i) => (
            <details key={i}>
              <summary>{s.stage} — {s.token_count.prompt + s.token_count.completion} tokens, {s.duration_ms}ms</summary>
              <pre style={styles.debug_pre}>{s.raw_response}</pre>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { maxWidth: 800, margin: '0 auto', padding: 20, fontFamily: "'Courier New', monospace", color: '#c8e6ff', backgroundColor: '#0a0e17', minHeight: '100vh' },
  title: { textAlign: 'center', color: '#4fc3f7', fontSize: 28, letterSpacing: 4, marginBottom: 4 },
  subtitle: { textAlign: 'center', color: '#546e7a', fontSize: 14, marginBottom: 40 },
  setup_form: { display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 400, margin: '0 auto' },
  label: { color: '#4fc3f7', fontSize: 12, textTransform: 'uppercase', letterSpacing: 2 },
  input: { padding: '10px 14px', backgroundColor: '#111927', border: '1px solid #1e3a5f', color: '#c8e6ff', fontFamily: 'inherit', fontSize: 14, borderRadius: 4 },
  checkbox_label: { color: '#78909c', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' },
  button: { padding: '10px 20px', backgroundColor: '#1e3a5f', color: '#4fc3f7', border: '1px solid #4fc3f7', fontFamily: 'inherit', cursor: 'pointer', borderRadius: 4, textTransform: 'uppercase', letterSpacing: 2, fontSize: 12 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e3a5f', paddingBottom: 10, marginBottom: 20 },
  header_title: { color: '#4fc3f7', fontSize: 16, letterSpacing: 3, margin: 0 },
  turn_counter: { color: '#546e7a', fontSize: 12 },
  output_area: { minHeight: 300, marginBottom: 20, overflowY: 'auto', maxHeight: '60vh' },
  player_line: { color: '#81d4fa', margin: '8px 0', fontStyle: 'italic' },
  scene_line: { color: '#c8e6ff', margin: '8px 0', lineHeight: 1.6 },
  error_line: { color: '#ef5350', margin: '8px 0' },
  input_area: { display: 'flex', gap: 8 },
  game_input: { flex: 1, padding: '10px 14px', backgroundColor: '#111927', border: '1px solid #1e3a5f', color: '#c8e6ff', fontFamily: 'inherit', fontSize: 14, borderRadius: 4 },
  debug_toggle: { marginTop: 12, padding: '6px 12px', backgroundColor: 'transparent', color: '#546e7a', border: '1px solid #263238', fontFamily: 'inherit', cursor: 'pointer', fontSize: 11, borderRadius: 4 },
  debug_panel: { marginTop: 8, padding: 12, backgroundColor: '#0d1421', border: '1px solid #1e3a5f', borderRadius: 4, fontSize: 11, color: '#78909c' },
  debug_pre: { whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: 10, color: '#546e7a', maxHeight: 200, overflowY: 'auto' },
};
