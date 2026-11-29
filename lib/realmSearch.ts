// Realm-name matching shared by the server (resolving what was typed) and the browser
// (autocomplete). No server-only imports, so it's safe to use from client components.

export interface RealmOption {
  name: string; // display name, e.g. "Mal'Ganis"
  slug: string; // Blizzard's id, e.g. "malganis"
}

/** Lowercase, strip accents and everything that isn't a letter or digit: "Mal'Ganis" → "malganis". */
export const normalize = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]/gu, "");

/** "Area 52" → ["area", "52"]; "Mal'Ganis" → ["mal", "ganis"]; "Azjol-Nerub" → ["azjol", "nerub"] */
const words = (name: string) => name.split(/[\s'\-]+/).map(normalize).filter(Boolean);

/**
 * Realms matching what the user has typed so far, best first:
 *   1. exact match
 *   2. name starts with it ("storm" → Stormrage)
 *   3. a later word starts with it ("52" → Area 52, "hollow" → Bleeding Hollow)
 * Ties are alphabetical. Returns at most `limit` realms.
 */
export function suggestRealms(realms: RealmOption[], typed: string, limit = 8): RealmOption[] {
  const q = normalize(typed);
  if (!q) return [];

  const scored: { realm: RealmOption; rank: number }[] = [];
  for (const realm of realms) {
    const n = normalize(realm.name);
    const rank = n === q ? 0 : n.startsWith(q) ? 1 : words(realm.name).slice(1).some((w) => w.startsWith(q)) ? 2 : -1;
    if (rank !== -1) scored.push({ realm, rank });
  }

  return scored
    .sort((a, b) => a.rank - b.rank || a.realm.name.localeCompare(b.realm.name))
    .slice(0, limit)
    .map((s) => s.realm);
}

/**
 * The rest of `name` to show greyed out after what the user typed, or "" if the name doesn't
 * literally continue the typed text. "storm" + "Stormrage" → "rage", but "malg" + "Mal'Ganis" → "",
 * because showing "anis" after "malg" would spell a name that doesn't exist.
 */
export function ghostSuffix(typed: string, name: string): string {
  if (!typed || typed.length >= name.length) return "";
  return name.slice(0, typed.length).toLowerCase() === typed.toLowerCase() ? name.slice(typed.length) : "";
}
