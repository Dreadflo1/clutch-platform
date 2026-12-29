// Referral play credit (adopted rule 2, 2026-12-29): released only at the referred
// player's first API-verified duel, +100 CLU each side, capped at 5 per referrer,
// never on sign-up, never for honor-system duels, flagged or same-network accounts,
// counted as free CLU (ledger grants) and never cashable. Also checks the primary
// metrics: first verified duelists and duel activation rate.
import assert from 'assert';
const R = await import(process.cwd() + '/api/_registry.js');
const C = await import(process.cwd() + '/api/_challenges.js');
const F = await import(process.cwd() + '/api/_referral.js');
const B = await import(process.cwd() + '/api/_balance.js');
const P = await import(process.cwd() + '/api/_payments.js');
const L = await import(process.cwd() + '/api/_ledger.js');
const { kvGet, kvSet } = await import(process.cwd() + '/api/_kv.js');
let pass = 0; const t = async (n, f) => { await f(); pass++; console.log('ok', n); };
globalThis.fetch = async () => ({ ok: true });
const origLog = console.log;
console.log = (...a) => { if (String(a[0]).startsWith('{')) return; origLog(...a); }; // silence audit lines
const req = ip => ({ headers: { 'x-forwarded-for': ip }, socket: {} });
const bal = async id => (await kvGet(`bal:${id}`)).available;

let seq = 0;
async function account(id, ip, invite = null) {
  await B.grantBalance(id, 500);
  await R.registerAccount(id, { via: 'email', req: req(ip), ref: invite ? 'duel-invite' : null, invite });
}
async function inviteFrom(creator) {
  const id = `CH_${Date.now()}${seq++}_${(0xa0000000 + seq).toString(16).slice(-8)}`;
  await kvSet(`ch:${id}`, { id, creatorUserId: creator, status: 'open' });
  return id;
}
async function duel(a, b, { verified = true, stake = 0 } = {}) {
  if (stake) {
    await B.mutateBalance(a, { dAvailable: -stake, dEscrow: stake, minAvailable: stake });
    await B.mutateBalance(b, { dAvailable: -stake, dEscrow: stake, minAvailable: stake });
  }
  const ch = { id: `CH_d${seq++}`, game: 'lol', stake, status: 'active', creatorUserId: a, opponentUserId: b, verified };
  await C.settleToWinner(ch, a, b);
}

await t('invite link resolves to the duel creator, server-side only', async () => {
  await account('host', '10.0.0.1');
  const inv = await inviteFrom('host');
  assert.equal(await R.referrerFromInvite(inv), 'host');
  assert.equal(await R.referrerFromInvite('host'), null);           // not a duel id
  assert.equal(await R.referrerFromInvite('CH_1_deadbeef'), null);  // unknown duel
  await account('new1', '10.0.0.2', inv);
  assert.equal((await kvGet('reg:new1')).referredBy, 'host');
});

await t('no credit at sign-up', async () => {
  assert.equal(await bal('host'), 500); assert.equal(await bal('new1'), 500);
});

await t('no credit for an honor-system (self-reported) duel', async () => {
  await duel('new1', 'host', { verified: false });
  assert.equal(await bal('host'), 500); assert.equal(await bal('new1'), 500);
  assert.equal((await kvGet('reg:new1')).firstVerifiedDuelAt, null);
});

await t('first API-verified duel releases +100 CLU play credit to both sides, once', async () => {
  await duel('new1', 'host', { verified: true });
  assert.equal(await bal('host'), 600); assert.equal(await bal('new1'), 600);
  await duel('new1', 'host', { verified: true });                   // second verified duel
  assert.equal(await bal('host'), 600); assert.equal(await bal('new1'), 600);
  assert.equal((await F.releaseReferralCredit('new1')).reason, 'already_released'); // retry is a no-op
  assert.equal(await bal('new1'), 600);
});

await t('credit shows as play credit with no cash value in the history', async () => {
  const log = await kvGet('txlog:new1');
  const txs = await Promise.all(log.map(id => kvGet(`tx:${id}`)));
  const credits = txs.filter(x => x.type === 'play_credit');
  assert.equal(credits.length, 1); const tx = credits[0]; assert.equal(tx.amount, 100); assert.match(tx.note, /no cash value/i);
});

await t('play credit is never cashable', async () => {
  assert.equal(await P.withdrawableCap('new1'), 0);
  assert.equal(await P.withdrawableCap('host'), 0);
});

await t('counted as free CLU: ledger still reconciles with zero drift', async () => {
  const r = await L.measureLedger();
  assert.equal(r.drift, 0); assert.ok(r.ok);
  assert.equal((await B.readLedgerTotals()).grants, 500 * 2 + 200);
});

await t('cap: a referrer is credited for at most 5 referred accounts', async () => {
  await account('star', '10.1.0.1');
  for (let i = 0; i < 7; i++) {
    const id = 'f' + i;
    await account(id, `10.2.${i}.1`, await inviteFrom('star'));
    await duel(id, 'star', { verified: true });
  }
  assert.equal(await F.creditedReferrals('star'), 5);
  assert.equal(await bal('star'), 500 + 5 * 100);
  assert.equal(await bal('f4'), 600);   // 5th referral credited
  assert.equal(await bal('f5'), 500);   // 6th: past the cap, neither side
});

await t('same network as the referrer: no credit (self-referral)', async () => {
  await account('solo', '10.3.0.1');
  await account('alt', '10.3.0.1', await inviteFrom('solo'));
  await duel('alt', 'solo', { verified: true });
  assert.equal(await bal('solo'), 500); assert.equal(await bal('alt'), 500);
});

await t('banned referred account: no credit', async () => {
  await account('ref2', '10.4.0.1');
  await account('bad', '10.4.0.2', await inviteFrom('ref2'));
  await kvSet('banned:bad', { at: Date.now(), reason: 'test' });
  await duel('bad', 'ref2', { verified: true });
  assert.equal(await bal('ref2'), 500); assert.equal(await bal('bad'), 500);
});

await t('primary metrics: first verified duelists and activation rate', async () => {
  const DAY = 864e5, now = Date.now();
  const base = { via: 'email', ref: null, handles: [], duels: 0, firstDuelAt: null, lastDuelAt: null, duelTs: [], opponents: [], qualifiedAt: null };
  const recs = [
    { ...base, userId: 'a', createdAt: now - 10 * DAY, firstVerifiedDuelAt: now - 9 * DAY, verifiedDuels: 1, handles: ['lol:a'] }, // activated in window
    { ...base, userId: 'b', createdAt: now - 20 * DAY, firstVerifiedDuelAt: now - 5 * DAY, verifiedDuels: 1, handles: ['lol:b'] }, // too late
    { ...base, userId: 'c', createdAt: now - 8 * DAY, handles: ['lol:c'] },                                                        // never
    { ...base, userId: 'd', createdAt: now - 1 * DAY, firstVerifiedDuelAt: now - 3600e3, verifiedDuels: 1, handles: ['lol:d'], referredBy: 'a' }, // pending window
    { ...base, userId: 'e', createdAt: now - 1 * DAY, handles: ['lol:e'] },
  ];
  const rep = R.buildReport(recs, { now });
  assert.equal(rep.verifiedDuelists, 3);
  assert.equal(rep.verifiedDuelistsTarget, 20);
  assert.equal(rep.activation.cohort, 3); assert.equal(rep.activation.activated, 1);
  assert.equal(rep.activation.ratePct, 33); assert.equal(rep.activation.targetPct, 30);
  assert.equal(rep.activation.pendingAccounts, 2); assert.equal(rep.activation.pendingActivated, 1);
  assert.equal(rep.referrals.referredVerified, 1);
  const banned = R.buildReport(recs, { now, banned: new Set(['a']) });
  assert.equal(banned.verifiedDuelists, 2);                        // flagged/banned never count
});

await t('daily counter and Telegram line for first verified duelists', async () => {
  const s = await R.buildDailySummary(Date.now() + 864e5);
  assert.ok(s.day.verifiedDuelists >= 8); assert.equal(s.totals.verifiedDuelists, s.day.verifiedDuelists);
  const text = R.formatDailyText({ ...s, date: s.date });
  assert.match(text, /First verified duelists: \d+ \(total \d+\)/);
  assert.ok(!/\b(bet|wager|stake|gambl|payout|earn)/i.test(text));
});

origLog(`\n${pass}/${pass} referral tests passed`);
