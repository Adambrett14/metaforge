import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { NextRequest } from 'next/server';
import { POST as scope } from '@/app/api/forge/scope/route';
import { POST as compile } from '@/app/api/forge/compile/route';
import { POST as chat } from '@/app/api/llm/route';
import { GET as status } from '@/app/api/provider-status/route';
import { MEETINGOPS_SEED } from '@/lib/schemas/intake.schema';
import { CompiledPromptPackageSchema } from '@/lib/schemas/compiledPrompt.schema';
import { FIXTURE_SCOPING_BRIEF } from '@/lib/domain/fixtures';
import { recommendDialect } from '@/lib/domain/dialect';

// Run the real route handlers, including prompt construction and validation.
// Only the external HTTP boundary is mocked. No key or network is required.
const owner = 'test-only-owner-' + 'o'.repeat(36);
const visitor = 'sk-proj-' + 'v'.repeat(42);
const secondVisitor = 'sk-proj-' + 'w'.repeat(42);
const ollama = 'https://ollama.com/api/chat';
const openai = 'https://api.openai.com/v1/chat/completions';
const headersFor = (key: string) => ({
  'X-MetaForge-Provider': 'openai',
  Authorization: 'Bearer ' + key,
});
const dryRun = { 'X-MetaForge-Provider': 'dry_run' };
const brief = {
  ...FIXTURE_SCOPING_BRIEF,
  selected_disciplines: [{
    ...FIXTURE_SCOPING_BRIEF.selected_disciplines[1],
    taxonomy_id: 'social-science-interdisciplinary-studies-organizational-studies-project-management',
    name: 'Project management',
  }],
};
const blueprint = {
  title: 'Meeting assistant',
  system_prompt: 'Extract the decisions and action items from these meeting notes. Identify each owner only when the notes explicitly name one.',
};
const conversation = {
  system: blueprint.system_prompt,
  messages: [{ role: 'user', content: 'Sam will draft the agenda.' }],
};

const calls: Request[] = [];
const replies: Response[] = [];
beforeEach(() => {
  process.env.OLLAMA_API_KEY = owner;
  process.env.METAFORGE_CALLS_PER_MINUTE = '100';
  process.env.METAFORGE_CALLS_PER_DAY = '1000';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  // Legacy defaults and server OpenAI keys must never influence billing.
  process.env.DEFAULT_PROVIDER = 'poe';
  process.env.OPENAI_API_KEY = 'sk-proj-' + 's'.repeat(42);
  calls.length = replies.length = 0;
  globalThis.fetch = async (input, init) => {
    calls.push(new Request(input, init));
    const reply = replies.shift();
    if (!reply) throw new Error('Unexpected external request');
    return reply;
  };
});
afterEach(() => {
  assert.equal(replies.length, 0, 'All expected model calls must have been made');
});

function reply(provider: 'ollama' | 'openai', content: string) {
  const message = { role: 'assistant', content };
  return Response.json(provider === 'ollama'
    ? { done: true, done_reason: 'stop', message }
    : { choices: [{ finish_reason: 'stop', message }] });
}

function request(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest('https://metaforge.test/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function checkNoKey(text: string) {
  for (const key of [owner, visitor, secondVisitor, process.env.OPENAI_API_KEY!]) {
    assert.ok(!text.includes(key), 'A credential escaped the Authorization header');
  }
}

async function read(response: Response, expectedOk = true) {
  const text = await response.text();
  checkNoKey(text);
  assert.equal(response.ok, expectedOk, 'Unexpected response status ' + response.status);
  const data = JSON.parse(text);
  if (!expectedOk) {
    assert.ok(data.error.type && data.error.user_message);
    assert.equal(typeof data.error.retryable, 'boolean');
  }
  return data;
}

test('server status exposes Gemma as the default without credentials', async () => {
  const result = await read(await status());
  assert.equal(result.default_provider, 'ollama');
  assert.deepEqual(result.providers.map((p: { name: string }) => p.name).sort(), ['dry_run', 'ollama', 'openai']);
  assert.ok(result.providers.every((p: { configured: boolean }) => p.configured));
  assert.equal(calls.length, 0);
});

for (const provider of ['ollama', 'openai'] as const) {
  test(provider + ' uses the same account for scope, JSON repair, compile and chat', async () => {
    const headers = provider === 'ollama' ? {} : headersFor(visitor);
    replies.push(
      reply(provider, 'invalid JSON'),
      reply(provider, JSON.stringify(brief)),
      reply(provider, '```json\n' + JSON.stringify(blueprint) + '\n```'),
      reply(provider, 'Sam owns the draft.')
    );

    const scoped = await read(await scope(request(MEETINGOPS_SEED, headers)));
    assert.equal(scoped.provider_metadata.provider, provider);
    const built = await read(await compile(request({
      brief: scoped.brief, dialectChoice: recommendDialect(scoped.brief),
    }, headers)));
    const compiled = CompiledPromptPackageSchema.parse(built.compiled);
    assert.equal(compiled.provider_used.provider, provider);
    assert.equal(compiled.system_prompt, blueprint.system_prompt);
    const answer = await read(await chat(request(conversation, headers)));
    assert.equal(answer.metadata.provider, provider);
    assert.equal(answer.text, 'Sam owns the draft.');

    assert.equal(calls.length, 4);
    for (const [i, call] of calls.entries()) {
      assert.equal(call.method, 'POST');
      assert.equal(call.cache, 'no-store');
      assert.equal(call.redirect, 'error');
      assert.equal(call.url, provider === 'ollama' ? ollama : openai);
      assert.equal(call.headers.get('Authorization'), 'Bearer ' + (provider === 'ollama' ? owner : visitor));
      const text = await call.text();
      checkNoKey(text);
      const payload = JSON.parse(text);
      if (provider === 'ollama') {
        assert.equal(payload.model, 'gemma4:31b');
        assert.equal(payload.stream, false);
        assert.equal(payload.think, false);
        assert.equal(payload.format, undefined);
        assert.ok(payload.options.num_predict > 0);
      } else {
        assert.equal(payload.model, 'gpt-5.4-mini');
        assert.equal(payload.store, false);
        assert.ok(payload.max_completion_tokens > 0);
        assert.deepEqual(payload.response_format, i === 3 ? undefined : { type: 'json_object' });
      }
      if (i === 1) assert.ok(text.includes('invalid JSON'));
      if (i === 3) assert.deepEqual(payload.messages, [
        { role: 'system', content: conversation.system }, ...conversation.messages,
      ]);
    }
  });
}

test('concurrent OpenAI visitors remain isolated and missing keys never charge the owner', async () => {
  replies.push(reply('openai', 'A'), reply('openai', 'B'));
  const keys = [visitor, secondVisitor];
  await Promise.all(keys.map(async key => read(await chat(request(conversation, headersFor(key))))));
  for (const headers of [{ 'X-MetaForge-Provider': 'openai' }, headersFor('invalid')]) {
    await read(await chat(request(conversation, headers)), false);
  }
  assert.deepEqual(calls.map(call => call.headers.get('Authorization')).sort(), keys.map(k => 'Bearer ' + k));
  assert.ok(calls.every(call => call.url === openai));
});

test('no Ollama configuration leaves Gemma selected and allows explicit OpenAI requests', async () => {
  delete process.env.OLLAMA_API_KEY;
  const result = await read(await status());
  assert.equal(result.default_provider, 'ollama');
  assert.equal(result.providers.find((p: { name: string }) => p.name === 'ollama').configured, false);
  await read(await chat(request(conversation)), false);
  replies.push(reply('openai', 'Visitor request'));
  await read(await chat(request(conversation, headersFor(visitor))));
  assert.deepEqual(calls.map(call => call.url), [openai]);
});

test('explicit dry run uses fixtures across all three routes without any remote calls', async () => {
  const scoped = await read(await scope(request(MEETINGOPS_SEED, dryRun)));
  assert.ok(scoped.dry_run);
  const built = await read(await compile(request({
    brief: scoped.brief, dialectChoice: recommendDialect(scoped.brief),
  }, dryRun)));
  assert.equal(built.compiled.provider_used.provider, 'dry_run');
  const answer = await read(await chat(request(conversation, dryRun)));
  assert.equal(answer.metadata.provider, 'dry_run');
  assert.equal(calls.length, 0);
});

test('pausing owner-funded calls does not block visitors using their own key', async () => {
  process.env.METAFORGE_CALLS_PER_DAY = '0';
  await read(await chat(request(conversation, { 'X-MetaForge-Provider': 'ollama' })), false);
  replies.push(reply('openai', 'Visitor request'));
  await read(await chat(request(conversation, headersFor(visitor))));
  assert.deepEqual(calls.map(call => call.url), [openai]);
});

test('invalid provider, model overrides and oversized chat input fail before billing', async () => {
  for (const req of [
    request(conversation, { 'X-MetaForge-Provider': 'poe' }),
    request(conversation, { Authorization: 'Bearer ' + visitor }),
    request({ ...conversation, provider: 'ollama' }),
    request({ ...conversation, model: 'unapproved' }),
    request({ ...conversation, messages: [{ role: 'system', content: 'Invalid role' }] }),
    request({ ...conversation, messages: [{ role: 'user', content: 'a'.repeat(16001) }] }),
  ]) {
    const response = await chat(req);
    assert.equal(response.status, 400);
    await read(response, false);
  }
  assert.equal(calls.length, 0);
});

test('upstream authorization and credit errors are sanitized without fallback or repair', async () => {
  for (const code of [401, 402]) {
    replies.push(Response.json({ error: 'private ' + owner + visitor }, { status: code }));
    await read(await scope(request(MEETINGOPS_SEED, code === 401 ? headersFor(visitor) : {})), false);
  }
  assert.deepEqual(calls.map(call => call.url), [openai, ollama]);
});

test('truncated answers and echoed credentials never reach the visitor or trigger repair', async () => {
  replies.push(
    Response.json({ done: true, done_reason: 'length', message: { content: JSON.stringify(brief) } }),
    reply('openai', 'An upstream message that accidentally included ' + visitor)
  );
  await read(await scope(request(MEETINGOPS_SEED)), false);
  await read(await chat(request(conversation, headersFor(visitor))), false);
  assert.deepEqual(calls.map(call => call.url), [ollama, openai]);
});

test('a malformed compiler response permits only one repair, on the original account', async () => {
  replies.push(reply('openai', '{}'), reply('openai', 'still invalid'));
  await read(await compile(request({ brief, dialectChoice: recommendDialect(brief) }, headersFor(visitor))), false);
  assert.deepEqual(calls.map(call => call.url), [openai, openai]);
  assert.ok(calls.every(call => call.headers.get('Authorization') === 'Bearer ' + visitor));
});
