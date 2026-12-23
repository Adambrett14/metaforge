import { NextResponse } from 'next/server';
import { listConfiguredProviders } from '@/lib/providers/registry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    default_provider: 'ollama',
    providers: listConfiguredProviders(),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
