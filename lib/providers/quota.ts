import { ApiError } from '@/lib/utils/errors';

// All routes and any schema repairs debit the same allowance before inference.
// This is a request limit, not an estimate of dollar spend.
type Counts = { minute: number; day: number; recent: number; total: number };
const runtime = globalThis as typeof globalThis & { metaForgeBudget?: Counts };

function unavailable() {
  return new ApiError(503, 'quota_unavailable',
    'The hosted allowance could not be verified. Try later or use your OpenAI key.', true);
}

function limit(value: string | undefined, fallback: number) {
  if (!value?.trim()) return fallback;
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw unavailable();
  return Number(value);
}

function localReserve(minute: number, day: number, burst: number, daily: number) {
  const counts = runtime.metaForgeBudget ??= { minute, day, recent: 0, total: 0 };
  if (counts.day !== day) { counts.day = day; counts.total = 0; }
  if (counts.minute !== minute) { counts.minute = minute; counts.recent = 0; }
  if (counts.recent >= burst || counts.total >= daily) return false;
  counts.recent++;
  counts.total++;
  return true;
}

// Reserve both slots atomically. Only window identifiers and counts go to Redis.
const reserveScript = `
if tonumber(redis.call('GET', KEYS[1]) or '0') >= tonumber(ARGV[1]) or
   tonumber(redis.call('GET', KEYS[2]) or '0') >= tonumber(ARGV[2]) then return 0 end
redis.call('INCR', KEYS[1])
redis.call('EXPIRE', KEYS[1], 120)
redis.call('INCR', KEYS[2])
redis.call('EXPIRE', KEYS[2], 172800)
return 1`;

async function reserve(minute: number, day: number, burst: number, daily: number) {
  // Vercel Marketplace provides KV_REST_API_* instead of the standalone
  // Upstash names. Never mix one account's endpoint with another's token.
  const directUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const directToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  const direct = Boolean(directUrl || directToken);
  const url = direct ? directUrl : process.env.KV_REST_API_URL?.trim();
  const token = direct ? directToken : process.env.KV_REST_API_TOKEN?.trim();
  if (!url && !token) return localReserve(minute, day, burst, daily);
  if (!url || !token || !/^https:\/\/[a-z0-9.-]+\.upstash\.io\/?$/i.test(url)) throw unavailable();

  try {
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(4000),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(['EVAL', reserveScript, 2,
        'metaforge:{ollama}:minute:' + minute, 'metaforge:{ollama}:day:' + day, burst, daily]),
    });
    if (!response.ok) throw unavailable();
    const { result } = await response.json();
    if (result !== 0 && result !== 1) throw unavailable();
    return result === 1;
  } catch {
    // A configured shared counter must never silently fall back to local limits.
    throw unavailable();
  }
}

export async function reserveHostedCall() {
  const burst = limit(process.env.METAFORGE_CALLS_PER_MINUTE, 12);
  const daily = limit(process.env.METAFORGE_CALLS_PER_DAY, 100);
  const now = Date.now();
  if (!burst || !daily || !await reserve(Math.floor(now / 60000), Math.floor(now / 86400000), burst, daily)) {
    throw new ApiError(429, 'rate_limited',
      'The hosted demo has reached its limit. Try later or use your own OpenAI key.', true);
  }
}
