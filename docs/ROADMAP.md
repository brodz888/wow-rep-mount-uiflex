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

- [ ] Show-owned toggle, or an "X of Y owned" count per tab
- [ ] `app/loading.tsx`: a loading state while a lookup runs
- [ ] Accessibility pass:
  - [ ] Tab bar as a proper tablist with keyboard support
  - [ ] Form labels (placeholders aren't labels)
  - [ ] Contrast check on the dimmed owned cards
- [ ] Performance check (Lighthouse)
- [ ] Deploy to Vercel and set the production environment variables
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

- **Warband reputation.** Does the reputations endpoint report
  account-wide (warband) standing for every character? Check this with
  two characters on one account.
- **"Almost there" visibility.** Should it be shown by default, as now, or
  behind a toggle?
- **Comparison view.** Compare more than one character at a time?

## Not in scope

- Mounts from drops, achievements, rares or currency-only vendors
- Live scraping of Wowhead or other third-party sites at runtime
- Analytics or tracking

---
Revisit and reorder freely: this is a plan, not a contract.
