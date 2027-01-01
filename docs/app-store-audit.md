# App Store pre-submission audit — Huddle v1.0.0

Audited the codebase + config against the common rejection causes. Ranked below.
Most things are already correct — there are no hard blocks in the code.

## 🟥 Hard Block
_None found._ The usual code-level blockers (no Apple sign-in, no account deletion,
no report/block) are all already handled.

## 🟧 Likely Rejection
1. **No Terms/EULA acceptance at sign-up** — Guideline 1.2 (user-generated content).
   Apple expects UGC apps to show terms with a **zero-tolerance policy for objectionable
   content** that the user agrees to. You have report + block + contact, but not this.
   **This is the single biggest approval risk.** ~15 min: a Terms screen + an "I agree"
   checkbox/line on the sign-up screen, and link it in the review notes.
2. **"Huddle Pro" paywall is reachable and says "coming soon"** — Guideline 2.1 (features
   not yet available). A reviewer opening You › Huddle Pro sees *"Pro is almost ready —
   subscriptions aren't switched on yet."* No price/buy button (good), but some reviewers
   reject "coming soon" surfaces. **Safest fix: hide the Huddle Pro entry point for v1**
   (the code stays dormant, just not linked). Quick.

## 🟨 Risk Flags
3. **`supportsTablet: true`** — Apple will test on iPad. If you haven't checked the layout
   there, set it to `false` for v1 to avoid an iPad-only layout rejection.
4. **App Store Connect fields (not in code) — fill these before submit:**
   - **App Privacy labels:** declare what you collect — email, name, photos, app usage,
     and coarse location *if* a crew turns on steps. (See privacy.tsx for the list.)
   - **Support URL:** required. Use gymhud.app (or a support page/email page).
   - **Age rating:** complete the questionnaire honestly — UGC + user photos usually lands
     at 17+ unless you add content filtering.
5. **Demo account for review:** fill the demo email/password + seeded "Review Crew" invite
   code into `docs/app-review-notes.md` and App Store Connect, or the reviewer can't test
   Report/Block (→ 1.2 rejection).
6. **Android `RECORD_AUDIO` permission** (app.json) — looks unused; matters for Google Play
   later, not for the iOS App Store. Revisit before an Android launch.

## ✅ Verified clean
- **Delete Account** — You › Delete account → `delete_own_account` RPC (Guideline 5.1.1(v)). ✓
- **Sign in with Apple** on iOS (Guideline 4.8). ✓
- **Report + Block** on user content (Guideline 1.2). ✓
- **Privacy policy** present, linked in-app, and public at gymhud.app/privacy. ✓
- **Export compliance** — `ITSAppUsesNonExemptEncryption: false` (no per-submit prompt). ✓
- **Version/build** — 1.0.0, buildNumber auto-incremented remotely via EAS. ✓
- **App icon / splash** present; icon is fully opaque (EAS flattens alpha at build). ✓
- **Usage strings** — camera, photo library, and motion/steps all have purpose strings. ✓
- **Privacy manifests** — react-native-view-shot ships `PrivacyInfo.xcprivacy`; Expo modules
  are covered by the aggregated manifest (no ITMS-91053 "missing API declaration"). ✓
- **No required-reason HealthKit** — steps come from `expo-sensors` (Motion), not HealthKit,
  so no HealthKit transparency review. ✓
- **No hardcoded prices / non-functional purchase** — the paywall is gracefully dormant. ✓
- **No staging endpoints, localhost, test keys, or placeholder content** in the app code. ✓
- **Supabase** uses only the RLS-protected publishable key; no secrets in the client. ✓

## Recommended before you submit
1. (Strongly) add the Terms/EULA gate — closes the #1 risk.
2. Hide the Huddle Pro entry point for v1.
3. Set `supportsTablet: false` unless you've tested iPad.
4. Fill the App Store Connect fields (#4) + demo account (#5).
5. Smoke-test on a small (iPhone SE) and large (Pro Max) simulator.
