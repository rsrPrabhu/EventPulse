import { createHash, timingSafeEqual } from 'node:crypto';

export function validAdminToken(header, secret) {
  if (typeof secret !== 'string' || secret.length < 32) return false;
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) return false;
  const token = header.slice(7);
  if (!token || token.length > 4096) return false;
  const expected = createHash('sha256').update(secret).digest();
  const actual = createHash('sha256').update(token).digest();
  return timingSafeEqual(expected, actual);
}
export function requireAdmin(req, res, next) {
  if (!validAdminToken(req.get('authorization'), process.env.EVENTPULSE_ADMIN_TOKEN)) {
    res.set('Cache-Control', 'no-store');
    return res.status(401).json({ error: 'Valid administrator token required.' });
  }
  next();
}
