import { NextRequest, NextResponse } from 'next/server';
import { getMarkets, createMarket } from '@/lib/db';

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get('category') || undefined;
  const markets = getMarkets(category);
  return NextResponse.json(markets);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const market = createMarket({
    title: body.title,
    description: body.description,
    category: body.category || 'general',
    liquidity: body.liquidity || 1000,
    created_by: body.userId,
  });
  return NextResponse.json(market);
}
