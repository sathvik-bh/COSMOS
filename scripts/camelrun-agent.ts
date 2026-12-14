/**
 * Server-side check of the camelRun Claude Managed Agents endpoint
 * (`https://run.camelai.com/anthropic`, beta `managed-agents-2026-04-01`).
 *
 * It creates a cloud environment, an agent and a session, sends one `user.message`
 * and requires an `agent.message` plus a clean idle, then sends a follow-up in the
 * same session. It needs a camelRun tenant key in `CAMELRUN_API_KEY`.
 *
 *   npm run camelrun:check
 *
 * The key stays in the environment. This file never reads or writes an env file.
 */
import Anthropic from '@anthropic-ai/sdk';

/** camelRun serves the Managed Agents API here; the SDK adds `/v1` itself. */
const BASE_URL = 'https://run.camelai.com/anthropic';
const BETA = 'managed-agents-2026-04-01';
/** Default model; set CAMELRUN_MODEL when the tenant covers another model. */
const MODEL = (process.env.CAMELRUN_MODEL ?? '').trim() || 'claude-sonnet-5-5';
const TURN_TIMEOUT_MS = 120_000;

type Turn = {
  reply: string;
  stopReason: string;
  errors: string[];
};

const apiKey = (process.env.CAMELRUN_API_KEY ?? '').trim();

if (!apiKey) {
  console.error('CAMELRUN_API_KEY is not set. Export a camelRun tenant key (cr_live_...) and run again.');
  process.exit(1);
}

const client = new Anthropic({
  apiKey,
  baseURL: BASE_URL,
  // The endpoint accepts this header and ignores it; it names the API the code targets.
  defaultHeaders: { 'anthropic-beta': BETA },
  maxRetries: 2,
});

/** Send one `user.message` and read the stream until the session is idle. */
const runTurn = async (sessionId: string, text: string): Promise<Turn> => {
  const reply: string[] = [];
  const errors: string[] = [];
  let stopReason = 'none';
  let timedOut = false;

  // Open the stream before sending, so no event is missed.
  const stream = await client.beta.sessions.events.stream(sessionId, { event_deltas: ['agent.message'] });
  const timeout = setTimeout(() => {
    timedOut = true;
    stream.controller.abort();
  }, TURN_TIMEOUT_MS);

  try {
    await client.beta.sessions.events.send(sessionId, {
      events: [{ type: 'user.message', content: [{ type: 'text', text }] }],
    });

    for await (const event of stream) {
      if (event.type === 'agent.message') {
        reply.push(event.content.map((block) => (block.type === 'text' ? block.text : '')).join(''));
      } else if (event.type === 'session.error') {
        errors.push(`${event.error.type}: ${event.error.message}`);
      } else if (event.type === 'session.status_idle') {
        stopReason = event.stop_reason.type;
        break;
      }
    }
  } catch (error) {
    if (!timedOut) throw error;
    errors.push(`no idle within ${TURN_TIMEOUT_MS / 1000}s`);
  } finally {
    clearTimeout(timeout);
    stream.controller.abort();
  }

  return { reply: reply.join('\n').trim(), stopReason, errors };
};

const check = async () => {
  const environment = await client.beta.environments.create({
    name: 'cosmos-surface',
    description: 'Cloud environment for the COSMOS server-side camelRun check.',
    config: { type: 'cloud' },
  });

  const agent = await client.beta.agents.create({
    name: 'COSMOS mission control',
    description: 'Answers short mission-control messages for the COSMOS camelRun check.',
    model: MODEL,
    tools: [{ type: 'agent_toolset_20260401' }],
  });

  const session = await client.beta.sessions.create({
    agent: agent.id,
    environment_id: environment.id,
  });

  console.log(`environment ${environment.id}`);
  console.log(`agent ${agent.id}`);
  console.log(`session ${session.id}`);

  const first = await runTurn(
    session.id,
    'You are mission control for a planetary exploration demo. Reply with one short sentence that confirms the link is live.',
  );
  console.log(`reply (${first.stopReason}): ${first.reply}`);

  const followUp = await runTurn(
    session.id,
    'In one short sentence, say what your previous reply said.',
  );
  console.log(`follow-up (${followUp.stopReason}): ${followUp.reply}`);

  const failures: string[] = [];
  if (first.errors.length) failures.push(`first turn errored: ${first.errors.join('; ')}`);
  if (followUp.errors.length) failures.push(`follow-up errored: ${followUp.errors.join('; ')}`);
  if (first.stopReason !== 'end_turn') failures.push(`first turn stopped with ${first.stopReason}`);
  if (followUp.stopReason !== 'end_turn') failures.push(`follow-up stopped with ${followUp.stopReason}`);
  if (!first.reply) failures.push('first turn sent no agent.message');
  if (!followUp.reply) failures.push('follow-up sent no agent.message');

  if (failures.length) {
    console.error(`camelRun check failed in session ${session.id}:`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Camelai answered both turns in session ${session.id}.`);
};

await check();