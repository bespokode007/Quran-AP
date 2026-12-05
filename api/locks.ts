import { redis } from '../lib/redis';

// GET: locked segment indexes (public). POST {pin, locked}: tutor saves, checked against env TUTOR_PIN.
const KEY = 'qp:shams:locked', MAX = 10; // indexes 0-9 = splits, 10 = full surah

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json((await redis.get<number[]>(KEY)) || []);
  }
  if (req.method !== 'POST') return res.status(405).end();
  const { pin, locked } = req.body || {};
  if (!process.env.TUTOR_PIN || pin !== process.env.TUTOR_PIN) return res.status(401).end();
  if (!Array.isArray(locked) || !locked.every(n => Number.isInteger(n) && n >= 0 && n <= MAX)) return res.status(400).end();
  await redis.set(KEY, [...new Set(locked)]);
  res.status(204).end();
}
