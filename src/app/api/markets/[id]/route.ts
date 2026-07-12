import { NextRequest, NextResponse } from 'next/server';
import { getMarket, resolveMarket } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const market = getMarket(params.id);
  if (!market) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(market);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  if (body.action === 'resolve') {
    const market = resolveMarket(params.id, body.outcome);
    return NextResponse.json(market);
  }
  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
