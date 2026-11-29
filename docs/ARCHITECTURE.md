# Architecture

## Purpose

A World of Warcraft companion app with one job: enter a character, realm
and region, and see which reputation-vendor mounts that character can buy
today. The result has two groups:

- **Available now:** the character meets the vendor's requirement.
- **Almost there:** one rank short, or within two renown levels.

Mounts the character already owns get a flat card style, an "Owned" badge, and are sorted "Owned" and sorted
last. Each expansion tab shows owned/total, e.g. "Midnight 3/5". Each mount links to its Wowhead item page, and each vendor to its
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
| Unknown realm | The normal search page, with the Realm field outlined in red and the message under it. |
| Character not found (404), rate limited (429), Blizzard down (5xx), bad credentials (401/403) | The normal search page, with an error box above the prefilled form: a bold title saying what happened and a hint saying what to try. |
| Portrait or mount collection unavailable | The results still show, without a portrait or owned badges. |
| Anything unexpected, including a Blizzard request stalling past the 10-second timeout | `app/error.tsx`: "Something went wrong! Try searching again." |
| The root layout itself fails | `app/global-error.tsx`, with the same message. |

The first two rows are `LookupError`s, built in `lib/lookup.ts`. Each carries a
`FormError` (`title`, `hint` and an optional `field`), which `LookupForm`
uses to decide where to show the message. In both cases the error is
announced to screen readers with `role="alert"`, and the realm message is
linked to its field with `aria-describedby`.

### Loading

`page.tsx` reads the query, then renders the lookup (`Results`) inside a
`<Suspense>` boundary keyed by region, realm and character. The skeleton
streams to the browser immediately and the results replace it when the
lookup finishes. The key matters: without it, Next.js keeps the previous
page on screen until the new one is fully ready, so the skeleton would
only appear on the first search.

### Accessibility

- **Contrast:** all text meets WCAG AA (4.5:1). Each expansion has
  `fill` (brand color), `text` (a lighter, text-safe variant) and `onFill`
  (dark or white text on the fill), defined in `ReputationMountGrid.tsx`.
- **Expansion tabs:** follow the ARIA tablist pattern. Arrow keys,
  Home and End move between tabs, and only the selected tab is in the Tab
  order.
- **Headings:** the character's name is the h1, the sections are h2 and
  each mount is an h3.
- **Errors and links:** lookup errors use `role="alert"`, and external
  links say they open in a new tab.
- **Reduced motion:** respected by Framer Motion (`useReducedMotion`) and
  in CSS.

### Realm autocomplete

`RealmCombobox` fetches `/api/realms?region=…` the first time the field is
focused. That's the whole region list, about 15 KB for US and EU. From
then on it filters in the browser on every keystroke, with no request per
key.

- **Matching** (`suggestRealms` in `lib/realmSearch.ts`): exact match
  first, then names that start with the typed text, then names with a
  later word that starts with it ("52" → Area 52). Punctuation and accents
  are ignored, and there are at most 8 results.
- **Grey ending:** the rest of the highlighted (or top) suggestion, drawn
  on a layer behind a transparent input. It only shows when the name
  literally continues what was typed, ignoring capitals.
- **Keys:**
  - Tab or → accepts the grey ending.
  - ↓/↑ move through the list and Enter picks the highlighted realm.
  - Esc closes the list.
  - Clicking or tapping picks a realm.
- **Accessibility:** follows the ARIA combobox pattern, and a polite live
  region announces how many realms match.
- **If the list fails to load,** it's a plain text field. The server's
  realm matching still accepts anything typed.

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
  icon.svg              Favicon (placeholder)
  api/realms/route.ts   Realm names for the autocomplete (CDN-cached for a day)
  globals.css           Tailwind layers and theme variables
components/ui/
  LookupForm.tsx        Character, realm and region inputs → query string
  RealmCombobox.tsx     Realm field with a suggestion list and grey inline completion
  HeroCard.tsx          Portrait, name, class, race and realm, with a class-color glow
  ResultsSkeleton.tsx   Placeholder shown while a lookup is loading
  ReputationMountGrid.tsx  Expansion tabs, mount cards, progress display
lib/
  blizzard.ts           Server only: token, fetch helper, response types, realm resolution
  lookup.ts             Server only: one lookup end to end, plus friendly errors
  reputations.ts        Pure matching logic: standings + dataset → results
  regions.ts            Region list and parser (safe to import from client code)
  realmSearch.ts        Realm matching: normalize, suggestRealms, ghostSuffix (client-safe, shared with the server)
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
