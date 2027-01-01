# Huddle — Monetization plan

_Last updated: Jan 2027. This is the plan to have "ready when you start it up."_

## TL;DR
- **Launch 100% free.** Get users and word-of-mouth first. A paywall before you
  have active crews earns nothing and just adds friction.
- **No ads.** They'd wreck the clean UI and barely earn at your size. Skip them.
- **Monetize later** by switching on **Huddle Pro** (the plumbing already exists,
  dormant) once you have real, retained crews.
- **Keep it halal.** No interest (riba), no gambling (maisir). Stakes stay social
  — never a real-money pot you lose if you skip.

## Is it bad to stay free at first? No — it's the right call.
Your competitive edge is the accountability loop (crews, check-ins, streaks,
leaderboard, nudges). That has to stay free so crews form and stick. Revenue
comes from people who already love it wanting *more*, not from gating the core.
Sequence: **free → traction → Pro.** Charging early kills the growth you need.

## What stays free, forever
The entire loop: create/join crews, daily check-ins (photo + note), streaks,
the weekly leaderboard, nudges, the panda, basic stats, 1–2 crews.

## Huddle Pro (what you flip on later)
All cosmetic or "more of a good thing" — nothing that blocks accountability:
- **Pet outfits & extra themes** (cosmetic)
- **Unlimited crews** (free tier = a couple)
- **Full stats history** (beyond the last few weeks)
- **Steps leaderboard history**
- **Custom reminder times**

Suggested pricing: **$3.99/mo or $19.99/yr** (push annual — better LTV, fewer
churn decisions). Offer a **7-day free trial** on the annual plan.

## When to flip Pro on
Not by a date — by a signal. Turn it on once you see **retention**, e.g.:
- ~20–50 active crews, and
- a meaningful share still checking in after week 2–3.
Until then, every feature free = maximum growth.

## Halal guardrails (non-negotiable)
- **No riba:** no interest, no financing, no "lending" mechanics.
- **No maisir (gambling):** **no real-money wagers or pots.** This is exactly
  SweatMates' "Wager Balance" (bet cash, lose it if you skip) — we do **not**
  copy it, on values, on App Store gambling rules, and as a differentiator.
- **Stakes feature = social only:** "loser buys the crew food," "winner picks
  next workout," "bragging rights." Fun dares, never a cash forfeit Huddle holds
  or transfers.

## How it works technically
- Payments go through **RevenueCat + StoreKit** (App Store in-app purchase).
- RevenueCat's SDK needs React Native ≥ 0.88; Huddle is on RN 0.86 (Expo SDK 57).
  So: upgrade Expo/RN first, then re-add `react-native-purchases` and wire the
  existing `lib/purchases` provider (currently a no-op stub) to real offerings.
- Create the subscription products in App Store Connect, map them to a RevenueCat
  "pro" entitlement, and gate the Pro features off `usePro().isPro`.

## The competitor read
- **Strava** = core free, Premium gates advanced analytics/segments. That's our
  model: free loop, paid extras.
- **SweatMates / GymRats** = paywalls + (SweatMates) a cash wager. We beat them on
  a cleaner free experience and honest, halal mechanics — then market hard on IG.
