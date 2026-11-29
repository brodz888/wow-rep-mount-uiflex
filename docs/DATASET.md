# Mount dataset and matching rules

The Blizzard API can't say which mounts a reputation vendor sells, so the
app uses a curated file, `data/reputation-mounts.json`. It covers 89
factions and 175 mounts, from The Burning Crusade to Midnight.

**Scope:** mounts bought from a vendor once you reach a reputation,
friendship or renown requirement. Boss drops, achievements, rares and
currency-only vendors are out of scope.

## Schema

One entry per faction:

```jsonc
{
  "factionId": 2601,                  // Blizzard faction ID, null for covenants
  "covenantId": 1,                    // covenants only: 1 Kyrian, 2 Venthyr, 3 Night Fae, 4 Necrolord
  "factionName": "The Weaver",
  "expansion": "The War Within",      // which tab it appears under; missing → "Other"
  "faction": "horde",                 // optional: whole faction is Alliance- or Horde-only
  "ranks": ["Stranger", "…", "Mastermind"], // optional: custom ladder, lowest first
  "mounts": [ { /* see below */ } ]
}
```

One entry per mount:

| Field | Required | Meaning |
|---|---|---|
| `mountId` | yes | Blizzard **mount** ID, matched against the character's mount collection for "Owned" |
| `itemId` | no | Wowhead/Blizzard **item** ID of the item that teaches the mount; makes the name a Wowhead link |
| `name` | yes | Display name |
| `cost` | no | Free text, e.g. `"2,020 Kej"`, `"5,000g"` |
| `requiredStanding` | no | Rank name from the faction's ladder (case-insensitive). Missing → the top rank. |
| `requiredRenown` | no | Renown level needed (renown factions and covenants) |
| `faction` | no | `"alliance"` or `"horde"` if only that side can buy it; overrides the faction entry |
| `vendorName`, `vendorId`, `vendorZone` | yes | The main vendor. `vendorId` is the Wowhead NPC ID, used only for the link. The zone is whatever Wowhead's NPC page says the vendor "can be found in". |

`mountId` and `itemId` are different numbers for the same mount. For
example, Widow's Undercrawler is mount `2171` and item `223276`.

## Matching rules (`lib/reputations.ts`)

`crossReferenceMounts(reputations, dataset, { playerFaction, covenant, ownedMountIds })`
is a pure function: it makes no network calls, which keeps it easy to
test. For each faction in the dataset:

1. **Find the standing.**
   - For covenants, use the character summary's covenant progress, and
     only for the covenant the character chose.
   - Otherwise, look up `factionId` in the reputations response.
   - No standing means the faction is skipped.
2. **Drop the other side's mounts**, using `playerFaction`.
3. **Renown standings:**
   - Available if `renown_level >= requiredRenown`.
   - Almost there if it's at most `RENOWN_ALMOST_THERE_LEVELS` (2) short.
4. **Rank standings:**
   - The ladder is the faction's `ranks` if it has them, otherwise the
     classic Hated → Exalted.
   - The current rank is found by **name** in that ladder, falling back to
     `tier`.
   - Available if current ≥ required. Almost there if exactly one rank short.
   - Paragon counts as the top rank, because its name is still "Exalted".
5. **Owned:** a mount is marked owned if its `mountId` is in `ownedMountIds`.

"Almost there" results also carry their progress, as a
discriminated union:
- `{ kind: "standing", tier, tierCount }`: drawn as a segmented bar.
- `{ kind: "renown", currentLevel, levelsToGo }`: shown as "Requires Renown 25 · Currently at 24".

The tests in `tests/reputations.test.mjs` cover each rule above. Run them
with `npm test`.

## Maintaining the dataset

- **New faction or mount:**
  1. Find the vendor's Wowhead page (the item's "Sold by" tab).
  2. Read the requirement from the item tooltip: "Requires {Faction} - {Rank}".
  3. Copy the zone the NPC page gives.
- **Faction IDs:** check with
  `GET /data/wow/reputation-faction/{id}?namespace=static-us`.
- **Ladders:** if a faction doesn't use Hated → Exalted, add its `ranks`,
  taken from the faction's `reputation_tiers` (see API.md). If you leave
  them out, friendship standings are matched against the wrong ladder.
- **Wowhead links:** use `item=` URLs. Wowhead has no `mount=` URLs.
- The file is static JSON, with no build step. Run `npm test` after editing.

## Known gaps

- **Single vendor per mount.** Domesticated Razorback, Grand Ice Mammoth
  and Ice Mammoth each have a second vendor. Only the main one is listed.
- **Marasmius** isn't in Blizzard's faction index, so its ladder can't be
  checked against the API.
- **Unverified requirements:**
  - Bristling Hellboar is listed under The Saberstalkers, but Wowhead's
    requirement for it is ambiguous.
  - Corrupted Swarmer's Exalted requirement hasn't been confirmed.
- **Unaudited entries.** About 137 of the older entries haven't been fully
  re-checked against Wowhead.
- **Void-Touched Hawkstrider** uses item `268578`, whose item teaches
  "Void-Corrupted Hawkstrider". This is intentional.
