import { NextRequest, NextResponse } from 'next/server';
import { buyShares, sellShares } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const { userId, outcome, amount, action } = body;

  if (!userId || !outcome || !amount || !action) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  try {
    if (action === 'BUY') {
      const result = buyShares(userId, params.id, outcome, amount);
      return NextResponse.json(result);
    }
    const result = sellShares(userId, params.id, outcome, amount);
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
