# Roadmap

## Done ✅

**Foundation and UI**
- [x] Next.js 15 App Router scaffold, Tailwind theme tokens, fonts, class colors
- [x] Lookup form → shareable URL (`/?character=&realm=&region=`)
- [x] Hero card with a class-color glow, falling back to the character's initial when there's no portrait
- [x] Mount grid with expansion tabs, "Available now" and "Almost there" sections, and Framer Motion entrances (reduced-motion aware)
- [x] Links to Wowhead for each mount (item page) and vendor (NPC page)

**Data**
- [x] Dataset: 89 factions and 175 mounts, each with a Blizzard mount ID, item ID, main vendor, zone and cost
- [x] Owned-mount detection from the public mount collection (no login needed)
- [x] Standing logic:
  - [x] Classic, friendship and custom ladders, matched by rank name
  - [x] Renown, including covenant renown from the character summary
  - [x] Alliance- and Horde-only mounts
- [x] "Almost there": one rank short, or within 2 renown levels, with progress shown
- [x] Unit tests for the matching logic (`npm test`)

**Lookup robustness**
- [x] All four regions (US, EU, KR, TW) work end to end
- [x] Realm names resolved through Blizzard's realm index, so spaces, apostrophes, accents and localized names work
- [x] Readable errors with the form prefilled; a catch-all error page for anything unexpected
- [x] 10-second request timeout; portrait and collection treated as optional
- [x] Typed Blizzard responses; dead routes, preview page and unused packages removed

## Next: polish and ship

- [x] Owned count on each expansion tab, e.g. "Midnight 3/5" (just the total if the mount collection didn't load)
- [x] Loading state:
  - [x] A skeleton of the results streams in behind a keyed `<Suspense>`, so it shows on every lookup
  - [x] The button changes to "Looking up…" as soon as it's clicked
- [x] Accessibility pass:
  - [x] Tab bar is a proper tablist: arrow keys, Home and End, and tabs linked to their panel
  - [x] Visible form labels and required fields
  - [x] WCAG AA contrast:
    - [x] Muted text lightened
    - [x] Text-safe variants of each expansion color
    - [x] Owned cards restyled instead of faded
  - [x] Headings for screen-reader navigation (h1 character, h2 sections, h3 mounts), `role="alert"` on lookup errors, "opens in a new tab" on Wowhead links
  - [x] Visible keyboard focus ring; reduced motion respected for CSS and Framer Motion
  - [x] Page title per lookup
- [ ] Set up ESLint (`npm run lint` currently opens a setup prompt)
- [ ] Manual check with a screen reader (VoiceOver: Cmd+F5) and keyboard only
- [x] Lighthouse check, mobile simulation on the local production build:
  - [x] Home page: 100 in every category
  - [x] Results page: Performance 97 (held back by the hero card's JavaScript-driven fade-in), 100 in everything else
- [x] Realm autocomplete: a suggestion dropdown plus grey inline completion (Tab or → to accept), keyboard and screen-reader friendly
- [x] Deployed on Vercel at https://wow-rep-mount-uiflex.vercel.app, redeployed automatically on every push to `main`
- [ ] Custom domain (optional)

## Future: Battle.net sign-in and mount comments

**Battle.net sign-in (OAuth authorization-code flow)**
- [ ] A "Sign in with Battle.net" button. The app redirects to
      `oauth.battle.net/authorize` with scope `wow.profile`, then exchanges
      the code for a user token.
- [ ] Session cookie, signed with `SESSION_SECRET`. `iron-session` was in
      the original plan and was removed while unused; re-add it, or use
      Auth.js, when this starts.
- [ ] A character picker from `/profile/user/wow`, so the user chooses
      their own characters instead of typing name and realm
- [ ] The public lookup keeps working without signing in

**Mount comments (database)**
- [ ] Postgres (for example Vercel Postgres or Neon), connected through
      `DATABASE_URL`
- [ ] Comments keyed by `mountId`; reading is public, posting requires sign-in
- [ ] Rough table: `comments(id, mount_id, battle_tag, body, created_at)`
- [ ] Moderation basics: delete your own comment, a length limit and rate limiting

`.env.local.example` already lists `BLIZZARD_REDIRECT_URI`,
`SESSION_SECRET` and `DATABASE_URL`, commented out.

## Data follow-ups

See the "Known gaps" section in [DATASET.md](DATASET.md). In short:
second vendors, a few unverified requirements, and auditing the older
entries against Wowhead.

## Open questions

- **"Almost there" visibility.** Should it be shown by default, as now, or
  behind a toggle?
- **Comparison view.** Compare more than one character at a time?

## Not in scope

- Mounts from drops, achievements, rares or currency-only vendors
- Live scraping of Wowhead or other third-party sites at runtime
- Analytics or tracking

---
Revisit and reorder freely: this is a plan, not a contract.
