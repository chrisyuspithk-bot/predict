import { NextResponse } from 'next/server';
import { getUserPositions } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  return NextResponse.json(getUserPositions(params.id));
}
