# Clutch — Growth: unit economics, retention, playbook, tracking

_Set 2026-10-06 · companion to [STRATEGY.md](STRATEGY.md) · rules: organic only, GDPR-compliant, fun bold tone_

## 1. Cost to acquire a player (CAC)

Two costs, tracked per week and per channel, always divided by **qualified** players (see STRATEGY.md), never by sign-ups.

| Metric | Formula | Target (starting hypothesis) |
|---|---|---|
| **CLU cost per player** | CLU granted to all new accounts that week (500 each, incl. ones that never qualify) + referral play credit (100 each side, per released referral) ÷ new qualified players | ≤ 750 CLU (means ≥ 2 of 3 sign-ups qualify) |
| **Cash cost per player** | ad spend + ambassador cash rewards + paid tools ÷ new qualified players | €0 in weeks 0 to 2; ≤ €5 in the first ad test, stop any channel above €10 |
| **Qualify rate** | new qualified ÷ new accounts | ≥ 66% |
| **First verified duelists** (primary, 2026-12-29) | accounts with at least one API-verified duel, flagged excluded | 20 (stage target) |
| **Duel activation rate** (primary, 2026-12-29) | accounts with a verified duel within 7 days of sign-up ÷ accounts at least 7 days old | 30% starting threshold, re-baseline after the first 20 to 30 accounts |

Why CLU counts as a cost even though it is free: the 500 CLU is never cashable (withdrawals are capped at net deposits), so it costs no cash today, but every farmed or abandoned account inflates it. A rising CLU cost per player is the first sign of fraud or a leaky onboarding.

Once real money opens (Stage 3), add **payback**: fee revenue per player over their lifetime (LTV) ÷ cash CAC, target **≥ 3**.

## 2. How long players stay (retention)

Measured by cohort (week of first duel) and by channel.

| Metric | Definition | Target |
|---|---|---|
| **D7 return** | played another duel in the 7 days after their first | ≥ 40% |
| **D30 active** | played a duel between day 23 and day 30 | ≥ 20% |
| **Player lifetime** | days between first and last duel (median) | grows every month |
| **Duels per active player per week** | settled duels ÷ weekly active players | ≥ 2 |

A channel that brings players who don't come back is cut, even if its CAC is low.

## 3. Growth playbook (proven techniques, applied ethically)

Each item names the principle it uses. None of them may use fake data, fake urgency, or gambling-style hooks.

1. **Every duel is a referral** (viral loop, the Dropbox/PayPal model). A duel needs two people, so "Challenge a friend" is the core action, not an extra. Reward both players with a **badge** when the invited friend qualifies; badges already exist (`api/_badges.js`). **Referral play credit (adopted 2026-12-29):** +100 CLU each side, released only after the referred player's first API-verified duel, never on sign-up; capped at 5 per account; no credit for flagged, banned or same-network accounts. Non-cashable in-app credit, worded as credit to keep playing, never as a payout or earnings. Amount and cap are starting values, tuned after the first cohort. Counted in the CLU cost per player above.
2. **Founders' 50** (scarcity, reciprocity): the first 50 qualified players get a permanent Founder badge. True scarcity, stated honestly.
3. **First duel in 10 minutes** (commitment and consistency, activation): sign up, pick a game, link the Riot ID, challenge a friend, in one guided flow. Measure time from sign-up to first duel.
4. **Rivalry and status** (competence, social identity): rematch button, head-to-head record, Clutch Score and cohorts (already built). People come back to beat a specific person, not a platform.
5. **Peak-end share card** (peak-end rule, social proof): after a win, a bold auto-generated card ("Took down @rival 2-0 on CLUTCH") to post. Only real results.
6. **Real social proof only**: live counters ("142 duels settled this week") switched on only when numbers are real and decent. Never seeded.
7. **Rituals** (habit loop): a weekly Duel Night per partner community, same day and time.
8. **Opt-in reminders** (re-engagement): "your rival wants a rematch" via email or Telegram, only for people who opted in.

Never: near-miss effects, loss-chasing prompts, streak pressure tied to spending, countdowns that aren't real, targeting anyone under 18 with ads.

## 4. Tracking and data (what is allowed under GDPR)

| Allowed without consent | Needs opt-in consent first | Not allowed |
|---|---|---|
| Our own product events stored server-side: sign-up, game ID linked, duel created, duel settled (this is the service itself) | Meta / TikTok / Google ad pixels and retargeting | Hidden pixels in images or emails without consent |
| Cookieless audience measurement (Vercel Web Analytics, or self-hosted Plausible/Umami) | Email open-tracking pixels | Device fingerprinting for marketing |
| Campaign links (`?utm_source=`, `?ref=`) saved on the account at sign-up for attribution | Server-side conversions API (only for consenting users) | Pinpointing a person's location, buying or scraping data |
| Hashed IP for fraud detection only, short retention, documented | | Any account, profiling or ad targeting of anyone under 18 |

To build: a consent banner (accept and reject equally visible), the CSP updated for any third party, a privacy policy listing every tool, and a retention rule per data type.

## 5. Weekly growth numbers (reported in the Monday review)

First verified duelists vs 20 · duel activation rate (7 days) · new qualified players vs 20 · qualify rate · CLU and cash cost per player, by channel · D7 return of last week's cohort · D30 of the cohort a month ago · best and worst channel, and what to change.

### Week 0 (Oct 6 to 12), reviewed 2026-10-12

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0 known** vs 20 | registry log lines on Oct 10, 11, 12 (23 h each): 0 accounts. Oct 6 to 9 not readable (prod logs keep about 1 day) |
| Accounts flagged / excluded | 0 seen | same reads |
| Running total qualified | **0 known** | no evidence of any qualified player |
| Qualify rate | not measurable | 0 new accounts seen, nothing to divide |
| Cash cost per qualified player | €0 spent, per-player cost undefined | no ad spend, no paid tools, no ambassador rewards |
| CLU cost per qualified player | undefined | 500 CLU grant per account, but 0 accounts seen and 0 qualified |
| D7 return (last week's cohort) | not measurable | no cohort yet |
| D30 | not measurable | no cohort a month old |
| Best / worst channel | none | no channel ran: nothing published on social, Founders' 20 not run, SEO pages live but no sign-up traced to `ref=seo-*` on the days read |
| Visitors | not measurable | Vercel Web Analytics is off; API traffic on Oct 12 was about 20 log lines |

What to change: get one channel actually running (publishing is the blocker, see STRATEGY.md "This week"), and send a daily registry summary so the weekly numbers no longer depend on 1-day log retention.

### Week 1 (Oct 13 to 19), reviewed 2026-10-19

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | registry log lines read every morning Oct 13 to 19 (23 h each): 0 accounts, 0 qualified |
| Accounts flagged / excluded | 0 | same reads |
| Running total qualified | **0 known** | |
| Qualify rate | not measurable | 0 new accounts |
| Cash cost per qualified player | €0 spent, per-player cost undefined | organic only |
| CLU cost per qualified player | undefined | 0 accounts granted |
| D7 return (week 0 cohort) | not measurable | empty cohort |
| D30 | not measurable | no cohort a month old |
| Best / worst channel | none ran | no post published, no rival links sent; SEO pages live with no `ref=seo-*` sign-up |
| Visitors | not measurable | Web Analytics off; API traffic about 15 to 20 log lines a day |

What to change: stop adding channels that need Flavien's accounts until one has run. This week is one post plus three Discord admin messages, and the SEO pages get indexed (Search Console, IndexNow).

### Week 2 (Oct 20 to 26), reviewed 2026-10-26

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | registry log lines read every morning Oct 20 to 26: 0 accounts, 0 qualified |
| Accounts flagged / excluded | 0 | same reads |
| Running total qualified | **0 known** | |
| Qualify rate, CLU and cash cost per player | not measurable; €0 spent | 0 accounts |
| D7 / D30 retention | not measurable | empty cohorts |
| Best / worst channel | none ran | post not published, Discord admin message not sent |
| Visitors | not measurable | Web Analytics off; 3 API requests in the 23 h before the Oct 26 read |

What to change: ask for the smallest possible send (one post, 5 duel links) instead of new channels.

### Week 3 (Oct 27 to Nov 2), reviewed 2026-11-02

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | registry log lines read every morning Oct 27 to Nov 2 |
| Accounts flagged / excluded | 0 | same reads |
| Running total qualified | **0 known** | four weeks |
| Qualify rate, CLU and cash cost per player | not measurable; €0 spent | 0 accounts |
| D7 / D30 retention | not measurable | empty cohorts |
| Best / worst channel | none ran | |
| Visitors | not measurable | Web Analytics off; 0 to 20 API requests a day |

What to change: nothing new to try without a send; the table is re-baselined from the first week a channel runs (STRATEGY.md).

### Week R1 (Nov 3 to 9), reviewed 2026-11-09

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | request-path counts read every morning Nov 3 to 9: no registry calls |
| Accounts flagged / excluded | 0 | same reads |
| Running total qualified | **0 known** | five weeks |
| Qualify rate, CLU and cash cost per player | not measurable; €0 spent | 0 accounts |
| D7 / D30 retention | not measurable | empty cohorts |
| Best / worst channel | none ran | |
| Visitors | not measurable | Web Analytics off; 8 to 17 API requests a day |

What to change: nothing until the first send; R1 carries over.

### Week R1 second attempt (Nov 10 to 16), reviewed 2026-11-16

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | request-path counts read every morning Nov 10 to 16: no registry calls |
| Accounts flagged / excluded | 0 | same reads |
| Running total qualified | **0 known** | six weeks |
| Qualify rate, CLU and cash cost per player | not measurable; €0 spent | 0 accounts |
| D7 / D30 retention | not measurable | empty cohorts |
| Best / worst channel | none ran | |
| Visitors | not measurable | Web Analytics off; 11 to 16 API requests a day |

What to change: nothing until the first send; R1 carries over.

### Week R1 third attempt (Nov 17 to 23), reviewed 2026-11-23

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | registry logs; the one account has no settled duel |
| New accounts | **1** | `audit.registry.account` Nov 22 17:56 UTC, via email, `ref=chatgpt.com` |
| Accounts flagged / excluded | 0 | same logs |
| Running total | **0 qualified, 1 account** | seven weeks |
| Qualify rate | 0 of 1 | |
| CLU and cash cost per qualified player | undefined; €0 cash, 500 CLU granted to 1 unqualified account | |
| D7 / D30 retention | D7 readable Nov 29; D30 not measurable | |
| Best / worst channel | best: AI-assistant referral (1); worst: channels needing a send (none ran) | |
| Visitors | not measurable | Web Analytics off; 3 to 19 API requests a day |

What to change: make AI-assistant referrals the week's channel (A1). `llms.txt` shipped Nov 23; next, citable Q&A on the game pages.

### Week A1 (Nov 24 to 30), reviewed 2026-11-30

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | request-path counts read every morning Nov 24 to 30: no `/api/auth` calls |
| New accounts | 0 | same reads |
| Accounts flagged / excluded | 0 | same reads |
| Running total | **0 qualified, 1 account** | eight weeks |
| Qualify rate | 0 of 1 (all time) | |
| CLU and cash cost per qualified player | undefined; €0 cash | |
| D7 of the Nov 22 cohort | **0 of 1** | no signed-in calls Nov 29 or 30 |
| D30 | not measurable | no cohort a month ago |
| Best / worst channel | best: AI-assistant referral (1 account to date); worst: channels needing a send (none ran) | |
| Visitors | not measurable | Web Analytics off; 0 to 15 API requests a day |

What to change: nothing in the channel. A1 could not run because `llms.txt` and the page Q&A are unmerged (PR #12). Keep A1 for Dec 1 to 7 and get the merges done.

### Week A1 second attempt (Dec 1 to 7), reviewed 2026-12-07

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | daily request-path counts Dec 1 to 7: no `/api/auth` calls |
| New accounts / flagged | 0 / 0 | same reads |
| Running total | **0 qualified, 1 account** | nine weeks |
| CLU and cash cost per qualified player | undefined; €0 cash | |
| D7 / D30 | no cohort / empty cohort | |
| Visitors | not measurable | Web Analytics off; 3 to 18 API requests a day |

What to change: nothing new can reach players until PR #12 is merged; keep A1.

### Week A1 third attempt (Dec 8 to 14), reviewed 2026-12-14

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | daily request-path counts Dec 8 to 14: no `/api/auth` calls |
| New accounts / flagged | 0 / 0 | same reads |
| Running total | **0 qualified, 1 account** | ten weeks |
| CLU and cash cost per qualified player | undefined; €0 cash | |
| D7 / D30 | no cohort / empty cohort | |
| Visitors | not measurable | Web Analytics off; 5 to 19 API requests a day; one LoL Riot ID lookup on Dec 11 |

What to change: nothing can reach players until PR #12 is merged; keep A1.

### Week A1 fourth attempt (Dec 15 to 21), reviewed 2026-12-21

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | daily request-path counts Dec 15 to 21: no `/api/auth` calls |
| New accounts / flagged | 0 / 0 | same reads |
| Running total | **0 qualified, 1 account** | eleven weeks |
| CLU and cash cost per qualified player | undefined; €0 cash | |
| D7 / D30 | no cohort / 0 of 1 (Nov 22 account) | |
| Visitors | not measurable | Web Analytics off; 6 to 13 API requests a day, then 0 from Dec 17 |

What to change: nothing can reach players until PR #12 is merged; keep A1.

### Week A1 fifth attempt (Dec 22 to 28), reviewed 2026-12-28

| Number | Value | How measured |
|---|---|---|
| New qualified players | **0** vs 20 | site returned 402 on every daily check |
| New accounts / flagged | 0 / 0 | same |
| Running total | **0 qualified, 1 account** | twelve weeks |
| CLU and cash cost per qualified player | undefined; €0 cash | |
| D7 / D30 | no cohort / empty | |
| Visitors | 0 | production disabled by Vercel (402) since about Dec 17 |

What to change: clear the Vercel block first; no channel can run while the site is down.
