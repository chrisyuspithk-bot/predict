import { NextResponse } from 'next/server';
import { getUserTrades } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  return NextResponse.json(getUserTrades(params.id));
}
