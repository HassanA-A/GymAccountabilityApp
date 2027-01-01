# App Store — App Review notes (paste into App Store Connect)

Paste the block below into **App Store Connect → your app → App Review Information → Notes**,
and fill the demo account + invite code into the **Sign-In Information** fields.

> ⚠️ Before you submit: do the 3 setup steps at the bottom so the reviewer can actually
> reach a crew and test Report/Block. A reviewer who hits an empty app rejects the build.

---

## Reviewer notes (copy from here)

Huddle is a free gym-accountability app for small groups of friends ("crews") who set a
weekly check-in target and keep each other consistent. There are no active in-app
purchases in this version — the app is entirely free.

SIGN IN
- Use the demo account in the Sign-In Information fields (email + password), OR tap
  "Sign in with Apple" on the welcome screen. Either works.

MAIN REVIEW FLOW
1. After sign in, onboarding asks your weekly goal — pick any, tap continue.
2. You'll land in a pre-seeded demo crew ("Review Crew"). If prompted to join instead,
   tap "Join one" and enter invite code: REVIEW-CODE-HERE
3. Open the "Today" tab and tap "I showed up" to log a check-in. Adding a photo is
   optional (see Photo handling below).
4. Open the "Crew" tab to see the shared feed of everyone's check-ins.

SOCIAL FEATURE TEST (content moderation — Guideline 1.2)
The demo crew contains another member with an existing check-in so you can test moderation:
1. In the "Crew" tab, find a check-in that is NOT yours.
2. Tap the "···" button on that check-in.
3. Choose "Report" to file a content report, or "Block" to block that user.
   Blocking immediately hides that user's check-ins and removes them from your feed.
Objectionable content and abusive users can be reported and blocked as above, and a
zero-tolerance content policy applies. Reports are reviewed and acted on within 24 hours.

PHOTO HANDLING
- Check-in and profile photos are optional.
- Camera permission is requested only if you tap "Camera"; you can instead pick from your
  library. The app explains why before the first request.

ACCOUNT DELETION (Guideline 5.1.1(v))
- You can permanently delete the account and all its data in-app:
  "You" tab → "Delete account" → confirm.

Thanks for reviewing! Contact: CONTACT-EMAIL-HERE

---

## Setup before you submit (do these, then fill the placeholders above)

1. **Create the demo account.** In the app (or a simulator), sign up with email/password —
   e.g. `review@gymhud.app` / a strong password. Put these in App Store Connect's
   **Sign-In Information** fields AND replace nothing in the notes (the notes point at those
   fields).

2. **Seed a demo crew with activity.** Signed in as the demo account, create a crew named
   "Review Crew". Then, from a *second* account (your own, or a throwaway), join that crew
   and post one check-in (with or without a photo). This gives the reviewer another user's
   content to Report/Block. Copy the crew's invite code into `REVIEW-CODE-HERE` above.

3. **Set the contact email.** Replace `CONTACT-EMAIL-HERE` with your support email (the same
   one used for the privacy policy / support URL).

## Quick gate checklist (all ✅ in the current build)
- [x] Sign in with Apple present on iOS (Guideline 4.8)
- [x] Report + Block on user content (Guideline 1.2)
- [x] In-app account deletion (Guideline 5.1.1(v))
- [ ] ⚠️ **EULA / terms agreement at sign-up** — NOT yet in the app. Required for full
      App Store review under 1.2 (zero-tolerance policy users must accept). Fine to skip for
      the friends-TestFlight build; add before App Store submission. (~15 min: a Terms screen
      + an "I agree to the Terms" gate on sign-up.)
- [x] No active IAP — listed as free, no subscription to test
- [x] Camera permission purpose string explained before first use
