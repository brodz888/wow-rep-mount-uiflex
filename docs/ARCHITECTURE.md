# Architecture

## Purpose

A World of Warcraft companion app with one job: enter a character, realm
and region, and see which reputation-vendor mounts that character can buy
today. The result has two groups:

- **Available now:** the character meets the vendor's requirement.
- **Almost there:** one rank short, or within two renown levels.

Mounts the character already owns are dimmed, badged "Owned" and sorted
last. Each mount links to its Wowhead item page, and each vendor to its
Wowhead NPC page.

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS plus CSS variables for theme tokens (`app/globals.css`) |
| Animation | Framer Motion; respects `prefers-reduced-motion` |
| Fonts | `next/font`: Barlow (display) and Inter (body) |
| Data | Blizzard Profile and Game Data APIs, plus a curated JSON dataset |
| Auth | Client credentials only (an app-level token, no user login yet) |
| Tests | Node's built-in `node:test` |
| Deployment target | Vercel |

## How a lookup works

The whole lookup runs on the server, inside one React Server Component.
The browser never calls Blizzard and never sees the API credentials.

```
Browser: LookupForm  ──►  /?character=…&realm=…&region=…
                                   │
app/page.tsx (server component)    ▼
  parseRegion()               bad or missing region → BLIZZARD_REGION
  lookupCharacter()           lib/lookup.ts
    resolveRealmSlug()        "Mal'Ganis" → "malganis" via the realm index
    Promise.all
      getCharacter            required
      getReputations          required
      getCharacterMedia       optional: failure → no portrait
      getMountCollection      optional: failure → nothing marked owned
    crossReferenceMounts()    lib/reputations.ts (pure function)
                                   │
                                   ▼
  HeroCard + ReputationMountGrid   client components (animation, tabs)
```

### Error handling

| Failure | What the user sees |
|---|---|
| Unknown realm, character not found (404), rate limited (429), Blizzard down (5xx), bad credentials (401/403) | A specific message, with the search form prefilled. These are `LookupError`s, built in `lib/lookup.ts`. |
| Portrait or mount collection unavailable | The results still show, without a portrait or owned badges. |
| Anything unexpected, including a Blizzard request stalling past the 10-second timeout | `app/error.tsx`: "Something went wrong! Try searching again." |
| The root layout itself fails | `app/global-error.tsx`, with the same message. |

### Caching

- **App token:** cached in memory until shortly before it expires. One
  token works for all four regions.
- **Character data:** Next.js fetch cache, `revalidate: 300` (5 minutes).
- **Realm index:** `revalidate: 86400` (one day).

## Folder structure

```
app/
  layout.tsx            Root layout: fonts, metadata, global CSS
  page.tsx              Lookup form, or results for the URL's query
  error.tsx             Catch-all error page
  global-error.tsx      Fallback if the root layout fails
  globals.css           Tailwind layers and theme variables
components/ui/
  LookupForm.tsx        Character, realm and region inputs → query string
  HeroCard.tsx          Portrait, name, class, race and realm, with a class-color glow
  ReputationMountGrid.tsx  Expansion tabs, mount cards, progress display
lib/
  blizzard.ts           Server only: token, fetch helper, response types, realm resolution
  lookup.ts             Server only: one lookup end to end, plus friendly errors
  reputations.ts        Pure matching logic: standings + dataset → results
  regions.ts            Region list and parser (safe to import from client code)
  types.ts              Shared types (dataset, standings, results)
  classColors.ts        Class → color table
data/
  reputation-mounts.json   Curated faction → mount dataset (see DATASET.md)
tests/
  reputations.test.mjs     Tests for the matching logic
```

`regions.ts` is separate from `blizzard.ts` on purpose. `LookupForm` is a
client component, and importing anything from `blizzard.ts` would pull
server-only code into the browser bundle.

## Design direction

**Audience and job:** you, your guildmates, or anyone curious which mounts
they could already buy. The page should answer "what can I buy right now?"
in five seconds.

**Look:** WoW's own UI language (dark panels, glowing accents) done with
dashboard restraint: no scrollwork, no textures.

- `--bg-void: #0A0B0F`: a near-black, slightly blue base
- `--surface-raised: #14161D`: cards and panels
- Class color: the hero card glows in the looked-up character's class color
- `--accent-gold: #C8AA6E`: used sparingly for labels and links
- Each expansion tab has its own color, which carries through to its
  mount cards
- The "Almost there" heading uses the in-game Revered color

**Layout:** mobile first. Cards stack in one column and become two from
the `sm` breakpoint. The form is centered and minimal.

## Design principles

1. **Restraint over density.** Answer one question well.
2. **Motion with intent.** Animate to guide attention, and respect reduced motion.
3. **One typographic voice.** Two font families, no more.
4. **Consistent spacing.** Tailwind's default scale, no one-off pixel values.
5. **Performance is part of the craft.** Cache server-side and keep the client JS light.
