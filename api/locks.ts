// Locks live in locks.json in this GitHub repo.
// GET: locked segment indexes (public). POST {pin, locked}: tutor saves (checked against env TUTOR_PIN), committed via env GITHUB_TOKEN.
const URL = 'https://api.github.com/repos/bespokode007/Quran-AP/contents/locks.json', MAX = 10; // 0-9 splits, 10 full surah
const gh = (init: any = {}) => fetch(URL, { ...init, headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'quran-ap' } });

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    const r = await gh();
    if (!r.ok) return res.status(502).end();
    const { content } = await r.json();
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json(JSON.parse(Buffer.from(content, 'base64').toString()));
  }
  if (req.method !== 'POST') return res.status(405).end();
  const { pin, locked } = req.body || {};
  if (!process.env.TUTOR_PIN || pin !== process.env.TUTOR_PIN) return res.status(401).end();
  if (!Array.isArray(locked) || !locked.every(n => Number.isInteger(n) && n >= 0 && n <= MAX)) return res.status(400).end();
  const cur = await gh();
  if (!cur.ok) return res.status(502).end();
  const { sha } = await cur.json();
  const body = JSON.stringify([...new Set(locked)].sort((a, b) => a - b)) + '\n';
  const put = await gh({ method: 'PUT', body: JSON.stringify({ message: 'Tutor updated locks [skip ci]', sha, content: Buffer.from(body).toString('base64') }) });
  res.status(put.ok ? 204 : 502).end();
}
