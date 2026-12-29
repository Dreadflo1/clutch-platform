# Clutch — Strategy & Goals

_Set 2026-10-05 · review every Monday · owner: Flavien_
_Companions: [ROADMAP.md](ROADMAP.md) (engineering backlog), [GROWTH.md](GROWTH.md) (cost per player, retention, playbook, tracking), [SECURITY.md](SECURITY.md) (SOC 2 controls). This file says **why** and **what number we are chasing**; the roadmap says **how**._

## Positioning (non-negotiable)

CLUTCH is a **peer-to-peer, skill-based competition platform**: two players duel on a
real match, both lock CLU in escrow, the better player wins the pot, the platform takes
a disclosed 2.5% fee. **It is not gambling**: no house, no betting lines, no randomness
decides the outcome. Every word, screen and line of code must read that way.

## North-star metric

**Settled duels per week (SDW)** — duels that reached a final, undisputed result.
It only moves when sign-in, matchmaking, escrow, settlement and trust all work, so it is
the single number that proves the product is real.

Guardrails that must hold while SDW grows:

| Guardrail | Target |
|---|---|
| Dispute rate (disputed ÷ settled) | < 5% (beta), < 3% (real money) |
| Money-integrity incidents (lost, duplicated or frozen CLU) | **0, always** |
| Escrow invariant (available + escrow = deposits − withdrawals + free grants − fees) | checked daily, 0 drift |
| Median time from accept to settle | < 2 h |

## Primary progress metrics (adopted 2026-12-29)

Flavien adopted five growth rules on 2026-12-29 (full text and before/after below, in "Adopted growth rules"). Progress is counted in **qualified players only**:

- **First verified duelists** (count): accounts that completed at least one duel whose result the game API confirmed (Riot / Steam). Self-reported, score-consensus and admin-resolved duels do not count. Flagged and banned accounts never count.
- **Duel activation rate**: share of new accounts that complete a verified duel within 7 days of sign-up (cohort = accounts at least 7 days old).

**Target: 20 first verified duelists. Activation rate tracked from day one.** Do not report sign-ups, waitlist joins or CLU grants as progress.
Both numbers are computed by the registry (`api/_registry.js` `buildReport`: `verifiedDuelists`, `activation`), shown first in the admin console (Players) and in the daily Telegram summary ("First verified duelists: N (total M)").

## Goals by stage

### Stage 1 — Production-ready free beta · target **2026-11-02**
Goal: friends and first community can sign in and duel with the free 500 CLU, reliably.

- [ ] Tier 1 env live on Vercel and confirmed: KV provisioned, `JWT_SECRET`, `CHALLENGE_SECRET` (ROADMAP Phase 0)
- [ ] Atomic Lua balance scripts re-tested against real Upstash (today: in-memory only)
- [ ] Escrow idempotency keys + daily reconciliation check (ROADMAP Phase 1 leftovers)
- [ ] `RIOT_API_KEY` + `STEAM_API_KEY` set → LoL, Valorant, Dota 2 auto-verified live
- [x] Demo/fake content out of prod (no fabricated feed, polls or stats) _(2026-10-10, PR #7 + #8: removed outright rather than flagged; fake board challenges, hot-take %, news/clips, player counts and countdowns gone. Leftover: `p2p.js` still holds the demo pool/timer but no page loads it, delete it)_
- [ ] Commit the offline test suites (escrow, settle, integrity, payments — today run ad hoc, none in the repo) + GitHub Actions CI on every push _(started: `tests/` has registry 2026-10-06, recent feed and Telegram 2026-10-10; escrow/settle/payments suites and CI still missing)_
- **Exit numbers:** 50 **qualified players** (see Player acquisition below) · 100 settled duels · dispute rate < 5% · 0 integrity incidents

### Stage 2 — Community traction · target **2026-12-31**
Goal: duels happen without Flavien personally recruiting each player.

- [ ] Ambassador program live (HQ deployed, apply flow → Discord/Telegram intake)
- [ ] Acquisition kit in use: ad pages (Instagram, Telegram, WhatsApp, teaser), share-link / QR deep links _(progress: Telegram bot answers /start and opens shared duels in Telegram 2026-10-10, PR #10; Canva creatives in brand palette + 5 content formats ready, `creatives/content-plan-oct.md`; nothing published yet)_
- [ ] Game-account ownership proof (close the self-declared handle gap, ROADMAP Phase 2)
- [ ] Basic funnel analytics: visit → sign-up → first duel → second duel
- **Exit numbers:** **500 qualified players minimum** (Flavien, 2026-10-06): about 80 by Nov 2, then **+50 per week** from Nov 3 · 150 weekly active players · **SDW ≥ 250** · 40% of new players duel twice within 7 days · 20 active ambassadors

### Stage 3 — Real-money launch · target **2027-Q1**
Goal: deposits and withdrawals open in cleared jurisdictions only.

- [ ] Incorporation jurisdiction decided (Bulgaria / Estonia / Malta) and entity registered
- [ ] Terms v0.4 → v1.0 reviewed by counsel; every bracketed placeholder filled; draft ribbon removed
- [ ] Skill-contest legal opinion per target market; geo-block for excluded regions
- [ ] KYC/AML at withdrawal (proportional to thresholds); 18+ gate already enforced
- [ ] Live tests: Stripe webhook, NOWPayments IPN, payouts admin flow, end to end
- **Exit numbers:** first €1,000 deposited · 100% of withdrawals processed < 48 h · dispute rate < 3% · 0 integrity incidents

### Always-on quality bar
- Split the `index.html` / `app.js` monoliths progressively (no big-bang rewrite).
- Every release: zero emoji in UI, SVG icon set only, consistent terminology, WCAG AA contrast, SEO meta honest.

## Player acquisition: 20 qualified players per week

Pace set by Flavien 2026-10-06: **+20 new qualified players every week** through Nov 2, then **+50 per week** to reach the 500 minimum by Dec 31, fraud and bots excluded. Telegram ping to Flavien every 3 new qualified players.
At that pace the 50 is reached in week 3 (around 2026-10-22), ahead of the Stage 1 date.

### What counts as one player

A **qualified player** is a distinct CLUTCH account that:
1. has a game handle (Riot ID or Steam ID) bound to it and to no other account (handle binding already exists in `settle.js`),
2. finished at least one settled duel against a *different* qualified account,
3. is not banned and not flagged as a multi-account (below).

Sign-ups alone never count: one person can open an email, a wallet, a Telegram and a Discord account today.

### Fraud and bot exclusion

Already in the repo: per-IP sign-up rate limit, free CLU never cashable (no money reason to farm accounts), one game handle per account, dispute strikes and auto-ban.
Still missing, to build in week 0:
- [x] **Player registry** _(built 2026-10-06, live once merged)_: every sign-up path (email, wallet, Telegram, Discord) writes the account to one index with method, date, a hashed IP and the campaign it came from (`ref` / `utm_source`), so cost per player and retention can be split by channel. Today there is no list of accounts at all, so nothing can be counted.
- [x] **Multi-account flags** _(2026-10-06)_: more than 3 accounts from one IP hash in a week; two accounts that only ever duel each other; an account with no game handle after 7 days.
- [x] **Qualified-player counter** in the admin console _(2026-10-06, admin.html "Real players")_: new qualified this week, total, flagged (excluded).

### Acquisition rules (Flavien, 2026-10-06)

**Organic only.** Allowed: word of mouth, SEO, smart targeted social ads, GDPR-compliant email. No bought lists, no scraped contacts, no cold DM blasts, no fake reviews or bot traffic.
- **Email**: opt-in only (double opt-in), clear purpose, one-click unsubscribe, no list ever bought or scraped.
- **Social ads**: small budgets, tightly targeted (age 18+ only for ads, EU, LoL/Valorant interests), creative from the existing ad pages; every claim true; never betting vocabulary.
- **Communities**: follow each server's rules, post where promotion is allowed, partner with admins rather than spam.
- **Disclosed participation (adopted 2026-12-29):** join as a disclosed participant: real account, real avatar, bio says you are building clutch.best. No mass DMs, no copy-paste across servers, no alternate accounts. Open with "Have you ever had a 1v1 result disputed because of a screenshot?" or "My friend won't shut up about his win streak." The product name comes after the pain point, never before.
- **Tone**: fun, bold, direct. Challenge people ("Think you're better than your duo? Prove it."), never casino hype.

### Week by week

| Week | Dates | Channel | New qualified | Total | Actual (review) |
|---|---|---|---|---|---|
| 0 | Oct 6 to 12 | **First checkpoint: 3 real players by Tue 2026-10-07 08:00** (Flavien). **Word of mouth, founders**: Flavien personally challenges 20 LoL/Valorant players he knows, in pairs. Meanwhile build the registry, flags and counter. | 20 | 20 | **0 known** (0 seen on Oct 10, 11, 12; Oct 6 to 9 not readable). Checkpoint of 3 by Oct 7 missed. Founders' 20 not run. Registry, flags, counter built. |
| 1 | Oct 13 to 19 | **Bring a rival**: every player gets a bold "call out your rival" duel link (the `?join=` QR share exists). Start an opt-in waitlist/newsletter on the landing (double opt-in). | 20 | 40 | **0** (0 accounts on every daily read, Oct 13 to 19). Nothing published, no rival links sent, waitlist not built (no visitors to collect). Daily registry summary and ledger check built in PR #12, not merged. |
| 2 | Oct 20 to 26 | **Communities + SEO**: duel nights with 3 EU gaming Discords and 2 student esports clubs (partnered with admins). Ship SEO pages per game ("LoL 1v1 duel", "défi Valorant 1v1") and fix meta/sitemap. | 20 | 60 | **0** (0 accounts on every daily read, Oct 20 to 26). Post not published, Discord admin message ready (Oct 20) but not sent. SEO pages shipped early: LoL + Valorant EN/FR (Oct 6 to 9), Dota 2 EN/FR + IndexNow in PR #11; no `ref=seo-*` sign-up yet. |
| 3 | Oct 27 to Nov 2 | **Founders' network, smallest version** (changed 2026-10-26: no ad spend, and ambassadors need players first): Flavien sends one duel link to 5 people he plays with, and publishes the ready post. Claude keeps the SEO pages and the copy ready. | 20 | 80 | **0** (0 accounts on every daily read, Oct 27 to Nov 2). No send, no post. |
| R1 | Nov 3 to 9 | **Founders' network, smallest version** (repeat): Flavien publishes the ready post (`ref=ig-hottake`) and sends one duel link to 5 people he plays with. | 20 | 20 | **0** (0 accounts on every daily read, Nov 3 to 9). No send, no post, so the channel did not run and R1 carries over. |
| R1 (2nd) | Nov 10 to 16 | Same send, carried over. | 20 | 20 | **0** (0 accounts on every daily read, Nov 10 to 16). No send, no post; R1 carries over again. |
| R1 (3rd) | Nov 17 to 23 | Same send, carried over. **First account arrived on its own via an AI assistant** (`ref=chatgpt.com`, Nov 22). | 20 | 20 | **0 qualified, 1 account** (email sign-up Nov 22 17:56 UTC, no handle bound or duel settled yet). No send, no post. |
| A1 | Nov 24 to 30 | **AI-assistant referrals** (new, runs without Flavien): `llms.txt` shipped Nov 23; Claude makes the SEO pages answer the questions people ask assistants ("where can I 1v1 my friend in LoL / Valorant"). Flavien's send stays open. | 20 | 20 || **0 qualified, 0 new accounts** (every daily read Nov 24 to 30). `llms.txt` and the page Q&A sit in unmerged PR #12, so neither is live yet. The Nov 22 account made no signed-in calls. |
| A1 (2nd) | Dec 1 to 7 | AI-assistant referrals again, live once PR #12 is merged (deploys `llms.txt` and the six page Q&As). Flavien's post and 5 duel links stay the fastest boost. | 20 | 20 || **0 qualified, 0 new accounts** (every daily read Dec 1 to 7). PR #12 still unmerged, so the channel was never live. |
| A1 (3rd) | Dec 8 to 14 | Same: AI-assistant referrals, live only once PR #12 is merged. | 20 | 20 || **0 qualified, 0 new accounts** (every daily read Dec 8 to 14). One visitor looked up a LoL Riot ID on Dec 11 without signing up. PR #12 still unmerged. |
| A1 (4th) | Dec 15 to 21 | Same, live only once PR #12 is merged. | 20 | 20 || **0 qualified, 0 new accounts** (every daily read Dec 15 to 21). No API calls at all from Dec 17. PR #12 still unmerged. |
| A1 (5th) | Dec 22 to 28 | Same, live only once PR #12 is merged. | 20 | 20 | **0 qualified, 0 new accounts.** The site answered 402 (Vercel account blocked) on every daily check Dec 22 to 28, so no channel could run. |
| A1 (6th) | Dec 29 to Jan 4 | Same, but only after the Vercel block is cleared and PR #12 is merged. | 20 | 20 | |

_Re-baselined 2026-11-02 (Claude's stated default, no answer from Flavien): the +20/week pace now starts in the first week a channel actually runs. Weeks 0 to 3 stay above as the record. Next row: week R1, Flavien's post and 5 duel links, target 20 qualified. R1 did not run (Nov 3 to 9, Nov 10 to 16), so it carried over to Nov 17 to 23. From Nov 24 the row is A1, the first channel that runs without a send._

Focus games: LoL and Valorant first, because they are auto-verified, so results are trusted and disputes stay low.

## Decisions already made (do not re-open)

- CLU = internal credits (`CLU_USD_RATE` 0.10). Rails: NOWPayments (crypto) + Stripe (fiat). No hot wallet on the server.
- Settlement: API auto-verify for LoL / Valorant / Dota 2; score consensus (both report, match = pay, mismatch = dispute) for everything else. AI screenshot verification was tried and **dropped**.
- Fair-ban model: provisional disputes count against both (ban at 3); admin ruling gives the loser a confirmed fault (ban at 2) and exonerates the honest player.
- Free 500 CLU is playable, never cashable: withdrawals capped at net deposits.
- Referral play credit (2026-12-29): bonus CLU is released only after the referred player's first API-verified duel; capped at 5 per account; non-cashable, framed as play credit only. Never paid on sign-up. Built in `api/_referral.js`.
- Duel Board (2026-12-29): keep the honest empty state. De-emphasize the public Duel Board (lower placement, "Early beta" label); the private duel link stays the main entry.
- Ages: 18+ to sign up and play (matches terms.html). Nobody under 18.
- Fee 2.5%, charged on any accepted duel that resolves (win, draw, dispute or no-show); a never-accepted duel cancels fully refunded.
- Terminology: **Challenge** = the open offer, **Duel** = the match. Never "bet", "wager", "odds", "stakes", "winner takes all", "casino".
- Main domain: clutch.best.
- Launch market: **Europe first**, free beta before real money (confirmed by Flavien 2026-10-05).

## Adopted growth rules (2026-12-29)

**Rule 1, count qualified players only.** Primary metrics: first verified duelists and duel activation rate (section above). The 30% activation target is a starting threshold, not a proven benchmark: re-baseline after the first 20 to 30 accounts and set the target from observed data.

**Rule 2, referral bonus is paid at the first verified duel.** The referrer's and the referred player's bonus are both released only after the referred account completes its first API-verified duel. Cap per account: 5 qualifying referrals. Bonus CLU stays non-cashable in-app credit with no cash value; copy frames it as credit to keep playing, never as a payout, a reward for wagering or earning, and never implies betting returns.
How it works in code (PR for this thread): a referred account is one that signed up from a private duel link (`?join=CH_...`); the server resolves the duel's creator as the referrer. On the referred account's first API-verified duel, both get +100 CLU play credit, once (atomic claim). No credit if the referred account is flagged or banned, shares a network hash with the referrer, or the referrer already has 5 credited referrals (then neither side gets it). Counted in `ledger:totals.grants`; withdrawals stay capped at net deposits, so it can never be cashed.

**Rule 3, disclosed participation and fixed opening lines.** See Acquisition rules above. Use the opening lines as the literal first sentence, then earn the right to mention the product.

**Rule 4, Duel Board: de-emphasize, don't hide.** The honest empty state stays visible (hiding it could remove the "find a rival" loop). The private duel link is the primary entry (two people, one link, no crowd needed). The public Duel Board moved below My Duels in the sidebar, carries an "Early beta" label, and the landing's top stat card now promotes the private link instead of the open-challenge count, until the platform has about 10 verified duels.

**Rule 5, numbers are starting values.**

| Item | Starting value | Status |
|---|---|---|
| Duel activation target | 30% within 7 days | Guess, re-baseline after first cohort |
| Referral bonus | +100 CLU each side | Guess, tune after first cohort |
| Referral cap | 5 per account | Guess, tune after first cohort |
| Duel Board threshold | De-emphasize until about 10 verified duels | Starting rule of thumb |

These are placeholders: instrumented in code (`ACTIVATION_TARGET_PCT`, `REFERRAL_CREDIT`, `REFERRAL_CAP`), watched over the first 20 to 30 accounts, then reset from real data. Never quote them externally as commitments.

**What changed in the strategy text**

| Before | After |
|---|---|
| "Target: 10 to 20 seed users." | "Target: 20 first verified duelists. Activation rate tracked from day one." |
| "Both parties get extra CLU on signup." | "Bonus CLU is released only after the referred player's first API-verified duel; capped at 5 per account; non-cashable, framed as play credit only." |
| "Infiltrate servers..." | "Join as a disclosed participant. Open with 'Have you ever had a 1v1 result disputed because of a screenshot?' or 'My friend won't shut up about his win streak.'" |
| "Hide the Duel Board until..." (not previously stated) | "Keep the honest empty state. De-emphasize the public Duel Board; private duel link stays the main entry." |

**Still open:** the 30% target, +100 CLU and 5-referral cap are placeholders to reset from the first cohort. Every referral or duel-bonus message is checked against the non-cashable, not-betting framing before it ships.

## Open questions only Flavien can answer

1. Incorporation country (Bulgaria / Estonia / Malta).
2. Publishing (2026-10-12): who posts the ready content (`creatives/content-plan-oct.md`) on which accounts, and from which date. Claude has no social accounts; nothing has been published, so acquisition has had no channel running.
3. Turn on Vercel Web Analytics (cookieless, allowed without consent per GROWTH.md section 4)? Today there is no visitor count at all.
4. Pace: re-baselined 2026-11-02 by Claude's stated default (no answer). Flavien can restore the original table.
5. Whether to keep the daily acquisition routine running while nothing is being published (each run reads 0 and changes nothing).

## Weekly review (every Monday)

1. Read the numbers: **new qualified players this week vs 20**, cost per player (CLU and cash) by channel, D7/D30 retention by cohort (GROWTH.md), flagged accounts excluded, weekly active, SDW, dispute rate, integrity check.
2. Tick what shipped in this file and in ROADMAP.md.
3. Pick the **3 highest-leverage tasks** for the current stage (bugs and money integrity first).
4. Write them under "This week" below.

## Review 2026-10-12 (week 0, Oct 6 to 12)

- **Qualified players: 0 known vs 20 target.** Registry logs (`registry.account` / `registry.qualified`) showed 0 new accounts in the 23 h before each read on Oct 10, 11 and 12; Oct 6 to 9 were not read (prod logs keep about 1 day), so those days are unknown. Flagged/excluded: 0 seen. Running total: **0 known**. Total API traffic on Oct 12 was about 20 log lines: the site has close to no visitors.
- **Stage metrics:** weekly active, settled duels/week and dispute rate: 0 seen on the days read, otherwise not measurable from here (admin `?view=players` not reachable from Claude's sandbox, no analytics). **Escrow invariant: not measurable yet**, the daily reconciliation check does not exist.
- **Shipped:** PR #7 (Oct 10, fake board challenges, hot-take %, news/clips removed; LoL mode copy fixed), PR #8 (Oct 10, honest landing: fact ticker, real stat cards, empty leaderboard invite, first-duel checklist, betting words replaced by Entry / duel total), PR #9 (Oct 10, Highlights: public feed of settled duels + Why Clutch cards), PR #10 (Oct 10, Telegram bot /start and shared duels in Telegram). Open: PR #11 (Dota 2 SEO pages EN+FR, IndexNow). Creatives recolored to brand palette, 5 content formats designed.
- **Off track:** week 0 at 0 of 20 (cumulative now 20 behind; table expects 40 by Oct 19); the 3-player checkpoint of Oct 7 was missed; Founders' 20 was not run. Stage 1 (Nov 2, 3 weeks left): no money-integrity item moved this week (Tier 1 env unconfirmed, Lua not tested on real Upstash, no idempotency keys, no reconciliation), no CI. 50 qualified by Nov 2 now needs about 17 per week from zero. On track or ahead: fabricated content removed, SEO pages (week 2 item) shipped early.
- **Blocker:** no social post published since the content was ready (Oct 10). Organic only, no spend, so cash cost per player is €0 and CLU cost is undefined (0 accounts, 0 qualified).

## Review 2026-10-19 (week 1, Oct 13 to 19)

- **Qualified players: 0 vs 20 target.** Registry log lines (`registry.account` / `registry.qualified`) read every morning Oct 13 to 19, 23 h each: 0 new accounts, 0 qualified, 0 flagged. Running total: **0 known** after two weeks, 40 behind the table.
- **Stage metrics:** weekly active, settled duels/week, dispute rate: 0 seen. **Escrow invariant: check built, not running** (PR #12, open and green since Oct 14).
- **Shipped:** PR #11 merged Oct 12 (Dota 2 SEO pages EN/FR, IndexNow key and script, week 0 review). PR #12 open: daily registry summary (log line, 90-day KV history, Telegram to founders) and daily ledger reconciliation; it also fixes a live bug where Upstash Lua error replies made the double-settle, refund and cancel guards throw instead of doing nothing. One Instagram post ready since Oct 11 (`creatives/posts-2026-10-11.md`).
- **Off track:** both weeks at 0. Stage 1 (Nov 2, 2 weeks left): 80 qualified by Nov 2 is out of reach from 0; Lua still not run on real Upstash, no idempotency keys, no CI. IndexNow ping not run (Claude's sandbox cannot reach the endpoint).
- **Root cause, unchanged:** no channel has run. Every channel in the table needs an account or a send from Flavien, and none happened. SEO is the only channel that runs without him, and it brings no measurable traffic yet. Cost per player: €0 cash, CLU undefined.

## Review 2026-10-26 (week 2, Oct 20 to 26)

- **Qualified players: 0 vs 20 target.** Registry log lines read every morning Oct 20 to 26: 0 new accounts, 0 qualified, 0 flagged. Running total **0 known**, 60 behind the table. API traffic fell to 3 requests in the 23 h before the Oct 26 read.
- **Stage metrics:** weekly active, settled duels/week, dispute rate: 0. **Escrow invariant: check built, not running** (PR #12, open and green since Oct 14, not merged).
- **Shipped:** Discord admin message for the duel-night channel (`creatives/discord-admins-2026-10-20.md`, Oct 20). CI workflow `.github/workflows/tests.yml` runs every `tests/*.test.mjs` and a syntax check of `app.js` / `hub.js` on each PR and push to main (Oct 26, in PR #12). Nothing else merged; no input from Flavien since Oct 10.
- **Off track:** three weeks at 0. Stage 1 ends Nov 2 and its exit numbers will be missed. Money-integrity items still open: PR #12 unmerged, Lua not run on real Upstash, no idempotency keys, Stripe refunds and chargebacks not reversed.
- **Root cause, unchanged:** no channel has run. Each one needs a send or a merge from Flavien.

## Review 2026-11-02 (week 3, Oct 27 to Nov 2)

- **Qualified players: 0 vs 20 target.** Registry log lines read every morning Oct 27 to Nov 2: 0 accounts, 0 qualified, 0 flagged. Running total **0 known** after four weeks. API traffic 0 to 20 requests a day.
- **Stage metrics:** weekly active, settled duels/week, dispute rate: 0. **Escrow invariant: check built, not running** (PR #12 green since Oct 14, CI passing since Oct 26, not merged).
- **Shipped:** nothing new; code held so as not to stack on the unmerged PR #12. No input from Flavien since Oct 10.
- **Stage 1 (target today, Nov 2): missed.** Exit numbers at 0, money-integrity items still open (PR #12 unmerged, Lua not run on real Upstash, no idempotency keys, Stripe refunds and chargebacks not reversed), branch protection off. New Stage 1 date: two weeks after PR #12 merges.
- **Pace re-baselined** as announced on Oct 26 (see the week-by-week table).

## Review 2026-11-09 (week R1, Nov 3 to 9)

- **Qualified players: 0 vs 20 target.** Request-path counts read every morning Nov 3 to 9 (23 h each) showed only `/api/challenges` and `/api/news`: 0 registry calls, 0 accounts, 0 qualified, 0 flagged. Running total **0 known** after five weeks. API traffic 8 to 17 requests a day.
- **Cost and retention:** €0 cash, CLU undefined, D7/D30 not measurable (empty cohorts).
- **Stage metrics:** weekly active, settled duels/week, dispute rate: 0. **Escrow invariant: check built, not running** (PR #12 green, not merged).
- **Shipped:** nothing; code held so as not to stack on the unmerged PR #12. No input from Flavien since Oct 10.
- **Off track:** Stage 1 (re-dated to two weeks after PR #12 merges) has not started its clock. Stage 2 (Dec 31) needs a running channel to be reachable at all.
- **Plan change:** none possible without a send. Week R1 carries over unchanged, because adding channels that also need Flavien would not move the number.

## Review 2026-11-16 (week R1 second attempt, Nov 10 to 16)

- **Qualified players: 0 vs 20 target.** Request-path counts read every morning Nov 10 to 16 (23 h each) showed only `/api/challenges` and `/api/news`: 0 registry calls, 0 accounts, 0 qualified, 0 flagged. Running total **0 known** after six weeks. API traffic 11 to 16 requests a day.
- **Cost and retention:** €0 cash, CLU undefined, D7/D30 not measurable (empty cohorts).
- **Stage metrics:** weekly active, settled duels/week, dispute rate: 0. **Escrow invariant: check built, not running** (PR #12 green, not merged).
- **Shipped:** nothing; code held so as not to stack on the unmerged PR #12. No input from Flavien since Oct 10.
- **Off track:** unchanged. Stage 1 clock has not started; Stage 2 (Dec 31) is out of reach without a running channel.
- **Plan change:** none possible without a send. R1 carries over a third time.

## Review 2026-11-23 (week R1 third attempt, Nov 17 to 23)

- **Qualified players: 0 vs 20 target. First account: 1.** An email sign-up on Nov 22 at 17:56 UTC, logged as `audit.registry.account` with `ref=chatgpt.com`. It has not bound a game handle or settled a duel, so it is not qualified. Flagged/excluded: 0. Running total: **0 qualified, 1 account** after seven weeks.
- **Cost and retention:** €0 cash; CLU cost is the 500 CLU starting grant for one unqualified account, so cost per qualified player is undefined. D7 for this account can be read Nov 29; D30 not measurable.
- **Best channel:** AI-assistant referral (1 account, no effort spent). Worst: every channel that needed a send (0, none ran).
- **Stage metrics:** weekly active 1 at most, settled duels/week 0, dispute rate 0. **Escrow invariant: check built, not running** (PR #12 green, not merged).
- **Shipped:** `llms.txt` (Nov 23, in PR #12), a short factual summary for AI assistants with links to the six game pages.
- **Trust/legal flag:** `terms.html` says users must be 18 or older, while this file says 16+ to play. Public copy must match the terms, so `llms.txt` states no age until Flavien settles it.
- **Plan change:** the next channel is A1, AI-assistant referrals, because it is the only one that produced an account and it needs nobody to post.

## Review 2026-11-30 (week A1, Nov 24 to 30)

- **Qualified players: 0 vs 20 target.** Request-path counts read every morning Nov 24 to 30 showed only `/api/challenges` and `/api/news`: no `/api/auth` calls, 0 new accounts, 0 qualified, 0 flagged. Running total: **0 qualified, 1 account** after eight weeks.
- **Cost and retention:** €0 cash; CLU cost per qualified player undefined (500 CLU granted to the one unqualified account). **D7 of the Nov 22 account: 0**, no signed-in calls on Nov 29 or 30. D30 not measurable.
- **Best channel:** AI-assistant referral (1 account to date). Worst: channels needing a send (none ran). This week A1 could not really run: `llms.txt` and the page Q&A are only on the PR #12 branch, not live.
- **Stage metrics:** weekly active 0, settled duels/week 0, dispute rate 0. **Escrow invariant: check built, not running** (PR #12 green, not merged).
- **Shipped:** Nov 24, a "how do I challenge a friend to a 1v1" Q&A on all six game pages, visible and in the FAQ structured data (PR #12). Nov 25, in other threads: PR #13 (age rule 18+, Flavien's decision) and PR #14 (security hardening, also fixes the broken accept and cancel calls on `main`). Nothing merged this week; `main` is still at the Oct 12 merge.
- **Off track:** every row of the acquisition table since Oct 6 is at 0 qualified. The blocker is now merges, not ideas: three green PRs wait, and the only working channel ships inside one of them.
- **Plan change:** order by leverage. The broken accept/cancel flow (PR #14) goes first, then money integrity (PR #12), then the age rule (PR #13). The channel stays A1 because it needs no send.

## Review 2026-12-07 (week A1 second attempt, Dec 1 to 7)

- **Qualified players: 0 vs 20 target.** Every morning's request-path count (Dec 1 to 7) showed only `/api/challenges` and `/api/news`, 3 to 18 requests a day: 0 new accounts, 0 qualified, 0 flagged. Running total: **0 qualified, 1 account** after nine weeks.
- **Cost and retention:** €0 cash; CLU cost per qualified player undefined. D7 of last week's cohort: no cohort. D30 of the Nov 2 to 8 cohort: empty. The Nov 22 account has made no signed-in call since.
- **Best / worst channel:** unchanged; AI referral is still the only one that ever produced an account, and its new material is not live.
- **Stage metrics:** weekly active 0, settled duels/week 0, dispute rate 0. **Escrow invariant: check built, not running.**
- **Shipped:** nothing. No merge on `main` since Oct 12; PRs #12, #13 and #14 green and waiting. Code held so as not to stack a fourth PR on them.
- **Off track:** every row since Oct 6 is at 0. Stage 2 (Dec 31) cannot be met. The blocker is the same three merges.

## Review 2026-12-14 (week A1 third attempt, Dec 8 to 14)

- **Qualified players: 0 vs 20 target.** Daily request-path counts Dec 8 to 14: 5 to 19 requests a day, no `/api/auth` calls. 0 new accounts, 0 qualified, 0 flagged. Running total: **0 qualified, 1 account** after ten weeks.
- **One visitor signal:** Dec 11 22:00 UTC, a visitor ran a League of Legends Riot ID lookup (`/api/stats/lol`, `/api/verify/riot`) and loaded the duel modes, then left without an account. Source unknown (no analytics).
- **Cost and retention:** €0 cash; CLU cost per qualified player undefined. D7: no cohort. D30 of the Nov 9 to 15 cohort: empty.
- **Stage metrics:** weekly active 0 signed-in, settled duels/week 0, dispute rate 0. **Escrow invariant: check built, not running.**
- **Shipped:** nothing. `main` unchanged since Oct 12; PRs #12, #13, #14 green and waiting.
- **Off track:** ten weeks at 0 qualified. Stage 2 (Dec 31) is missed.

## Review 2026-12-21 (week A1 fourth attempt, Dec 15 to 21)

- **Qualified players: 0 vs 20 target.** Daily request-path counts: 13, 7 and 6 requests on Dec 15 to 17 reads, then **0 requests on the Dec 18 to 21 reads**. No `/api/auth` calls. 0 new accounts, 0 qualified, 0 flagged. Running total: **0 qualified, 1 account** after eleven weeks.
- **Traffic drop:** production deployment READY, domain verified and correctly configured, no runtime errors (checked Dec 18 and 19). So the site is up and simply has no visitors loading the home page.
- **Cost and retention:** €0 cash; CLU cost per qualified player undefined. D7: no cohort. D30 of the Nov 16 to 22 cohort: the one Nov 22 account, not returned (0 of 1).
- **Stage metrics:** weekly active 0, settled duels/week 0, dispute rate 0. **Escrow invariant: check built, not running.**
- **Shipped:** nothing. `main` unchanged since Oct 12; PRs #12, #13, #14 green and waiting.
- **Off track:** eleven weeks at 0 qualified; Stage 2 (Dec 31) will be missed.

## Review 2026-12-28 (week A1 fifth attempt, Dec 22 to 28)

- **Qualified players: 0 vs 20 target.** 0 new accounts, 0 qualified, 0 flagged. Running total: **0 qualified, 1 account** after twelve weeks.
- **Site down all week.** https://www.clutch.best answered `402 DEPLOYMENT_DISABLED` on every daily check Dec 22 to 28: the Vercel account is blocked. This is the real cause of the zero traffic since Dec 17; the Dec 21 review's "site is up" was wrong (it read deployment state, not the live page).
- **Cost and retention:** €0 cash; CLU cost per qualified player undefined. D7: no cohort. D30 of the Nov 23 to 29 cohort: empty.
- **Stage metrics:** weekly active 0, settled duels/week 0, dispute rate 0. **Escrow invariant: check built, not running.**
- **Shipped:** nothing. `main` unchanged since Oct 12; PRs #12, #13, #14 green and waiting.
- **Off track:** twelve weeks at 0 qualified. Stage 2 (Dec 31) is missed.

## This week (Dec 29 to Jan 4)

1. **Broken flow: clear the Vercel account block** (team "Flo's projects"). Until then every page returns 402 and nothing else matters.
2. **Broken flow and money integrity: merge PR #14, then PR #12.** Set `DATA_ENCRYPTION_KEY` in Vercel before #14.
3. **Trust/legal: merge PR #13 (18+)**, then A1 (6th) goes live with `llms.txt` and the page Q&A.

Next: branch protection on `main` (SECURITY.md #2); Stripe refund and chargeback handling in the ledger; named admin accounts with MFA (SECURITY.md #1); idempotency keys on escrow; run `node tools/indexnow.mjs`; delete the unused `p2p.js`.
