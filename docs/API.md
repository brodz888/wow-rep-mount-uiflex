# Blizzard Battle.net API: integration notes

All calls live in `lib/blizzard.ts`, which is server only. The response
types there describe only the fields the app reads.

## Auth: client credentials

```
POST https://oauth.battle.net/token
  grant_type=client_credentials
  (client ID and secret as HTTP Basic auth)
→ { access_token, expires_in }
```

- One token works for US, EU, KR and TW.
- It's cached in memory until 60 seconds before it expires.

## Request conventions

```
GET https://{region}.api.blizzard.com{path}?namespace={namespace}&locale=en_US
Authorization: Bearer {token}
```

- `{region}` is `us`, `eu`, `kr` or `tw`. The UI offers all four.
- **Namespace:**
  - `profile-{region}` for character data.
  - `dynamic-{region}` for the realm index.
  - `static-{region}` for faction and reputation-tier reference data. The app doesn't call these at runtime; they're only used for dataset maintenance.
- **Locale:** `en_US` works in every region. Leaving it out returns every
  localized name as an object, which is what realm matching wants.
- **Timeout:** every request has a 10-second timeout.
- **Rate limits:** 36,000 requests an hour and 100 a second per client.
  The fetch cache (5 minutes for characters) keeps repeat lookups free.

## Endpoints used

### Realm index: resolving what the user typed

```
GET /data/wow/realm/index        namespace=dynamic-{region}, no locale, cached 1 day
```

Realm slugs follow no single rule: Azjol-Nerub is `azjolnerub`, Grizzly
Hills is `grizzly-hills`, and La Croisade écarlate is
`la-croisade-écarlate`. So `resolveRealmSlug` normalizes the input
(lowercase, accents and punctuation removed) and compares it with each
realm's slug and its names in every language. If nothing matches, the user
sees "No realm called…".

Our own `GET /api/realms?region=us` (`app/api/realms/route.ts`) serves
the same index to the autocomplete as `[{ name, slug }]`, using English
names sorted A to Z. It sends `Cache-Control: s-maxage=86400`, so Vercel's
CDN answers repeat requests. It's the app's only API route, and it returns
public realm names only, never character data.

### Character summary

```
GET /profile/wow/character/{realmSlug}/{name}
```

The app reads:
- `name`, `character_class.name`, `race.name` and `realm.name` for the hero card.
- `faction.type` (`ALLIANCE` or `HORDE`) to hide the other faction's mounts.
- `covenant_progress.chosen_covenant.id` and `renown_level`. Shadowlands
  covenant renown is **not** in the reputations response, so the app takes
  it from here, and only for the chosen covenant.

### Reputations

```
GET /profile/wow/character/{realmSlug}/{name}/reputations
```

`standing` comes in two shapes:

```jsonc
// Rank ladder (classic, friendship, paragon)
{ "raw": 20999, "value": 5999, "max": 6000, "tier": 7, "name": "Exalted" }
// Renown
{ "renown_level": 23, "name": "Renown 23" }
```

`tier` is an index into **that faction's** ladder, so it can't be compared
across factions:
- Classic: Hated is 0 and Exalted is 7.
- Court of Night: Neutral is 0.
- The Weaver: Collaborator is 4 and Mastermind is 8.

**Warband (account-wide) reputation.** Tested in November 2026 with two
characters on the same account: their results were nearly identical, and
the main character had slightly more mounts in some expansions. So the
response reflects warband-shared standings where a faction is
account-wide, while factions that are still per character can differ
between characters.

The matching logic therefore compares by rank name first and uses `tier`
only as a fallback (see DATASET.md). To look up a faction's ladder:
`/data/wow/reputation-faction/{id}` → `reputation_tiers.id` →
`/data/wow/reputation-tiers/{id}`.

### Character media (optional)

```
GET /profile/wow/character/{realmSlug}/{name}/character-media
```

The portrait is the `avatar` asset, falling back to `main-raw`. URLs are
only used if they're on `render.worldofwarcraft.com`, the one image host
allowed in `next.config.js`. If this call fails, the hero card shows the
character's initial instead.

### Mount collection (optional)

```
GET /profile/wow/character/{realmSlug}/{name}/collections/mounts
```

`mounts[].mount.id` is matched against each dataset mount's `mountId` to
mark it **Owned**. This endpoint is public and needs no user login. The
collection is account-wide, so every character on an account shows the
same owned mounts; this was confirmed with two characters. If the call
fails, nothing is marked owned and the expansion tabs show only their total.

## What the API can't tell us

| Data | Source |
|---|---|
| Which mounts a reputation vendor sells, and at what rank | Not in the API. Hand-curated in `data/reputation-mounts.json`. |
| Vendor NPC, zone and cost | Same: curated, from Wowhead. |
| A list of the user's own characters | Needs user OAuth (planned; see ROADMAP.md). |

## Environment variables

```
BLIZZARD_CLIENT_ID=...
BLIZZARD_CLIENT_SECRET=...
BLIZZARD_REGION=us        # default region when a URL doesn't give a valid one
```

`.env.local.example` also lists the variables planned for sign-in and
comments, commented out.
