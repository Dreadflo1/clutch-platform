/**
 * POST /api/auth/telegram
 * Body: { id, first_name, username, auth_date, hash, ... }
 * Verifies Telegram Login Widget hash, returns JWT
 */
import crypto from 'crypto';
import { kvGet, kvSet } from '../_kv.js';
import { registerAccount } from '../_registry.js';
import { grantBalance } from '../_balance.js';
import { signJwt } from '../_jwt.js';
import { limit } from '../_ratelimit.js';
import { securityLog } from '../_log.js';

const STARTING_BALANCE = 500;

function verifyTelegramAuth(data) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return false;

  const hash = data.hash;
  if (!hash) return false;

  // Build check string: sorted key=value pairs (excluding hash)
  const checkArr = Object.keys(data)
    .filter(k => k !== 'hash')
    .sort()
    .map(k => `${k}=${data[k]}`);
  const checkString = checkArr.join('\n');

  // Secret key = SHA256 of bot token
  const secretKey = crypto.createHash('sha256').update(botToken).digest();
  const hmac = crypto.createHmac('sha256', secretKey).update(checkString).digest('hex');

  if (hmac !== hash) return false;

  // Check auth_date is not older than 1 hour
  const authDate = parseInt(data.auth_date);
  if (Date.now() / 1000 - authDate > 3600) return false;

  return true;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();

  // Probe: GET to check if Telegram is configured and get bot username
  if (req.method === 'GET') {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const botUsername = process.env.TELEGRAM_BOT_USERNAME;
    if (!botToken || !botUsername) {
      return res.status(200).json({ configured: false });
    }
    return res.status(200).json({ configured: true, bot_username: botUsername });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  if (!(await limit(req, res, 'auth', { limit: 15, windowSec: 60 }))) return;

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

  if (!body.id || !body.hash) {
    return res.status(400).json({ error: 'Telegram auth data required' });
  }

  // Verify Telegram hash
  if (!verifyTelegramAuth(body)) {
    securityLog('auth_fail', { via: 'telegram', reason: 'hash_mismatch' });
    return res.status(401).json({ error: 'Invalid Telegram auth — hash mismatch or expired' });
  }

  // Create or fetch user
  const tgId = String(body.id);
  const userId = `user_tg_${tgId}`;
  let user = await kvGet(userId);
  if (!user) {
    user = {
      addr: `tg_${tgId}`,
      name: body.username ? `@${body.username}` : body.first_name || `TG_${tgId}`,
      via: 'telegram',
      telegramId: tgId,
      createdAt: Date.now(),
    };
    await kvSet(userId, user);
    await grantBalance(userId, STARTING_BALANCE); // creates the wallet + counts the grant, atomically
    await kvSet(`txlog:${userId}`, []);
    // ref travels in the query string: every body field is covered by Telegram's hash.
    await registerAccount(userId, { via: 'telegram', req, ref: req.query && req.query.ref, invite: req.query && req.query.invite });
  }

  const token = signJwt({
    sub: userId,
    addr: user.addr,
    via: user.via,
    name: user.name,
  });

  return res.status(200).json({
    token,
    user: {
      id: userId,
      addr: user.addr,
      name: user.name,
      via: user.via,
    },
  });
}
