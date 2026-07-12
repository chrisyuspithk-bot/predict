import { NextRequest, NextResponse } from 'next/server';
import { getDb, uuid } from '@/lib/db';

export async function POST(req: NextRequest) {
  const { username } = await req.json();
  if (!username) return NextResponse.json({ error: 'Username required' }, { status: 400 });

  const db = getDb();
  const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
  if (existing) return NextResponse.json(existing);

  const id = uuid();
  db.prepare('INSERT INTO users (id, username, balance) VALUES (?, ?, ?)').run(id, username, 5000);
  return NextResponse.json({ id, username, balance: 5000 });
}
