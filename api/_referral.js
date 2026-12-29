/**
 * Referral play credit, released at the referred player's FIRST API-VERIFIED
 * duel, never at sign-up (adopted rule 2, 2026-12-29).
 *
 * Who counts as referred: an account that signed up from a private duel link
 * (?join=CH_...). The registry stores the duel creator as `referredBy`, resolved
 * on the server from the stored challenge (api/_registry.js referrerFromInvite).
 *
 * When the referred account's first duel verified by the game API settles,
 * both sides get REFERRAL_CREDIT CLU of play credit, once:
 *   - the referred account must not be flagged (IP cluster, closed pair, banned)
 *     and must not share a network hash with the referrer (self-referral);
 *   - each referrer is paid for at most REFERRAL_CAP referred accounts; past the
 *     cap, neither side gets the credit (no farming incentive at all);
 *   - one atomic claim per referred account (`refcredit:<referredId>`), so a
 *     retried or racing settlement can never pay twice.
 *
 * The credit is free CLU: counted in ledger:totals.grants exactly like the
 * sign-up grant, and never cashable (withdrawals are capped at net deposits,
 * see _payments.js withdrawableCap). It is credit to keep playing, not a payout
 * or an earning. Best-effort: a failure here never touches the duel settlement.
 *
 * Amount and cap are starting values, tune after the first cohort.
 */
import { kvGet, kvSet, kvSetNx, kvActive, kvEval, memGetSync, memSetSync } from './_kv.js';
import { mutateBalance } from './_balance.js';
import { flagsFor, ipCountFor } from './_registry.js';
import { auditLog } from './_log.js';
import crypto from 'crypto';

export const REFERRAL_CREDIT = 100; // CLU play credit, each side (starting value)
export const REFERRAL_CAP = 5;      // credited referrals per referrer account (starting value)

// Atomic cap: KEYS[1] = SET of referred ids already credited to this referrer.
// Returns 1 if added, 0 if already there, -1 if the cap is reached.
const CAP_LUA = `
if redis.call('SISMEMBER', KEYS[1], ARGV[1]) == 1 then return 0 end
if redis.call('SCARD', KEYS[1]) >= tonumber(ARGV[2]) then return -1 end
redis.call('SADD', KEYS[1], ARGV[1])
return 1`;

async function takeCapSlot(referrerId, referredId, cap = REFERRAL_CAP) {
  const key = `refpaid:${referrerId}`;
  if (kvActive()) return Number(await kvEval(CAP_LUA, [key], [referredId, String(cap)]));
  const cur = memGetSync(key) || [];
  if (cur.includes(referredId)) return 0;
  if (cur.length >= cap) return -1;
  memSetSync(key, [...cur, referredId]);
  return 1;
}

/** How many referred accounts have released credit for this referrer. */
export async function creditedReferrals(referrerId) {
  const key = `refpaid:${referrerId}`;
  if (kvActive()) return Number(await kvEval("return redis.call('SCARD', KEYS[1])", [key], [])) || 0;
  return (memGetSync(key) || []).length;
}

async function credit(userId, role) {
  const bal = await mutateBalance(userId, {
    dAvailable: REFERRAL_CREDIT,
    ledger: { field: 'grants', amount: REFERRAL_CREDIT },
  });
  const id = `tx_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  await kvSet(`tx:${id}`, {
    id, userId, type: 'play_credit', amount: REFERRAL_CREDIT, ref: `referral:${role}`,
    note: 'Play credit, no cash value', ts: Date.now(), balAfter: bal && bal.available,
  }, 7776000);
  const log = (await kvGet(`txlog:${userId}`)) || [];
  log.unshift(id);
  await kvSet(`txlog:${userId}`, log.slice(0, 200));
  return true;
}

/**
 * Called once a duel verified by the game API settles, for each player for whom
 * it was the first verified duel. Returns { released, reason }. Never throws.
 */
export async function releaseReferralCredit(referredId) {
  try {
    const rec = await kvGet(`reg:${referredId}`);
    if (!rec || !rec.referredBy) return { released: false, reason: 'not_referred' };
    const referrerId = rec.referredBy;
    if (referrerId === referredId) return { released: false, reason: 'self' };
    if (!rec.firstVerifiedDuelAt) return { released: false, reason: 'no_verified_duel' };

    const flags = flagsFor(rec, { ipCount: await ipCountFor(rec) });
    if (await kvGet(`banned:${referredId}`)) flags.push('banned');
    const refRec = await kvGet(`reg:${referrerId}`);
    if (refRec && rec.ipHash && refRec.ipHash && refRec.ipHash === rec.ipHash) flags.push('same_network');
    if (flags.length) {
      auditLog('referral.skipped', { referredId, referrerId, reason: flags.join(',') });
      return { released: false, reason: flags.join(',') };
    }

    // One claim per referred account, ever.
    if (!(await kvSetNx(`refcredit:${referredId}`, { referrerId, at: Date.now() }))) {
      return { released: false, reason: 'already_released' };
    }
    const slot = await takeCapSlot(referrerId, referredId);
    if (slot !== 1) {
      auditLog('referral.skipped', { referredId, referrerId, reason: slot === -1 ? 'cap_reached' : 'already_counted' });
      return { released: false, reason: slot === -1 ? 'cap_reached' : 'already_counted' };
    }

    const done = [];
    for (const [uid, role] of [[referredId, 'joined'], [referrerId, 'invited']]) {
      try { await credit(uid, role); done.push(uid); }
      catch (e) { console.warn('[referral] credit failed', uid, e?.message); }
    }
    auditLog('referral.released', { referredId, referrerId, amount: REFERRAL_CREDIT, credited: done.length });
    return { released: done.length === 2, reason: done.length === 2 ? 'ok' : 'partial' };
  } catch (e) {
    console.warn('[referral] release failed', e?.message);
    return { released: false, reason: 'error' };
  }
}
