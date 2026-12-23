import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { reserveHostedCall } from '@/lib/providers/quota';
import { FIXTURE_COMPILED_PROMPT_PACKAGE, FIXTURE_SCOPING_BRIEF } from '@/lib/domain/fixtures';
import { appendAssistantMessage, appendUserMessage, createTranscript } from '@/lib/domain/testbench';
import { getTaxonomyEntries, loadTaxonomyIndex } from '@/lib/domain/taxonomy';
import { buildScopePrompt, relevanceShortlist } from '@/lib/domain/scoping';
import { MEETINGOPS_SEED, LAUNCHOPS_SEED } from '@/lib/schemas/intake.schema';
import { chatMessages } from '@/components/test-bench/conversation';

const originalFetch = globalThis.fetch;
beforeEach(() => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
  process.env.METAFORGE_CALLS_PER_MINUTE = '2';
  process.env.METAFORGE_CALLS_PER_DAY = '3';
});
afterEach(() => { globalThis.fetch = originalFetch; });

test('concurrent reservations respect both fixed UTC windows', async t => {
  let now = Date.UTC(2030, 0, 1, 23, 58);
  t.mock.method(Date, 'now', () => now);
  const attempts = await Promise.allSettled(Array.from({ length: 6 }, reserveHostedCall));
  assert.equal(attempts.filter(a => a.status === 'fulfilled').length, 2);
  now += 60000;
  await reserveHostedCall();
  await assert.rejects(reserveHostedCall(), { status: 429 });
  now += 60000;
  await reserveHostedCall();
});

test('invalid or partial quota configuration fails closed', async () => {
  globalThis.fetch = async () => { throw new Error('Network disabled'); };
  process.env.METAFORGE_CALLS_PER_MINUTE = 'invalid';
  await assert.rejects(reserveHostedCall(), { status: 503 });
  process.env.METAFORGE_CALLS_PER_MINUTE = '10';
  process.env.UPSTASH_REDIS_REST_URL = 'https://mock.upstash.io';
  await assert.rejects(reserveHostedCall(), { status: 503 });
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-counter';
  await assert.rejects(reserveHostedCall(), { status: 503 });
});

test('a shared quota reservation sends only numeric limits and counter identifiers', async () => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://mock.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-counter';
  const requests: Request[] = [];
  const replies = [{ result: 1 }, { result: 0 }, { error: 'failed' }];
  globalThis.fetch = async (url, init) => {
    requests.push(new Request(url, init));
    return Response.json(replies.shift());
  };
  await reserveHostedCall();
  await assert.rejects(reserveHostedCall(), { status: 429 });
  await assert.rejects(reserveHostedCall(), { status: 503 });
  for (const req of requests) {
    assert.equal(req.headers.get('Authorization'), 'Bearer test-counter');
    const [command, script, count, minute, day, ...args] = await req.json();
    assert.equal(command, 'EVAL');
    assert.match(script, /INCR/);
    assert.equal(count, 2);
    assert.match(minute, /^metaforge:\{ollama\}:minute:\d+$/);
    assert.match(day, /^metaforge:\{ollama\}:day:\d+$/);
    assert.deepEqual(args, [2, 3]);
  }
});

test('chat history contains only complete, recent turns from the chosen provider', () => {
  let transcript = createTranscript(FIXTURE_COMPILED_PROMPT_PACKAGE);
  for (let i = 0; i < 10; i++) {
    transcript = appendAssistantMessage(appendUserMessage(transcript, 'ask ' + i), 'reply ' + i, {
      provider: 'ollama', model: 'gemma4:31b', timestamp: new Date().toISOString(), success: true,
    }, 'v0.1');
  }
  const same = chatMessages(transcript.messages, 'next', 'ollama');
  assert.equal(same.length, 11);
  assert.deepEqual(same[0], { role: 'user', content: 'ask 5' });
  assert.deepEqual(chatMessages(transcript.messages, 'next', 'openai'), [{ role: 'user', content: 'next' }]);
  transcript.messages.at(-1)!.content = 'x'.repeat(13000);
  assert.equal(chatMessages(transcript.messages, 'y'.repeat(13000), 'ollama').length, 1);
});

test('the preview brief can be compiled against real disciplines and both seeds fit the shortlist', () => {
  const ids = FIXTURE_SCOPING_BRIEF.selected_disciplines.map(d => d.taxonomy_id);
  assert.equal(getTaxonomyEntries(ids).length, ids.length);
  const index = loadTaxonomyIndex();
  for (const seed of [MEETINGOPS_SEED, LAUNCHOPS_SEED]) {
    const shortlist = relevanceShortlist(index, seed);
    assert.equal(shortlist.length, 120);
    const discipline = seed === MEETINGOPS_SEED
      ? 'social-science-interdisciplinary-studies-organizational-studies-project-management'
      : 'social-science-business-marketing';
    assert.ok(shortlist.some(d => d.id === discipline));
    assert.ok(buildScopePrompt(seed, shortlist).length < 30000);
  }
});

test('Vercel Marketplace counters work without mixing credentials across configurations', async () => {
  process.env.KV_REST_API_URL = 'https://marketplace.upstash.io';
  process.env.KV_REST_API_TOKEN = 'test-vercel-counter';
  const requests: Request[] = [];
  globalThis.fetch = async (url, init) => {
    requests.push(new Request(url, init));
    return Response.json({ result: 0 });
  };
  await assert.rejects(reserveHostedCall(), { status: 429 });
  assert.equal(requests[0].url, 'https://marketplace.upstash.io/');
  assert.equal(requests[0].headers.get('Authorization'), 'Bearer test-vercel-counter');
  process.env.UPSTASH_REDIS_REST_URL = 'https://direct.upstash.io';
  await assert.rejects(reserveHostedCall(), { status: 503 });
  assert.equal(requests.length, 1);
});
