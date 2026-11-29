// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { ghostSuffix, normalize, suggestRealms } from "../lib/realmSearch.ts";

const realms = ["Stormrage", "Stormreaver", "Stormscale", "Storm", "Area 52", "Mal'Ganis", "Bleeding Hollow", "Azjol-Nerub", "La Croisade écarlate", "Argent Dawn"]
  .map((name) => ({ name, slug: normalize(name) }));
const names = (typed, limit) => suggestRealms(realms, typed, limit).map((r) => r.name);

test("normalize drops case, accents and punctuation", () => {
  assert.equal(normalize("Mal'Ganis"), "malganis");
  assert.equal(normalize("  Area 52 "), "area52");
  assert.equal(normalize("La Croisade écarlate"), "lacroisadeecarlate");
});

test("prefix matches, exact match first, then alphabetical", () => {
  assert.deepEqual(names("storm"), ["Storm", "Stormrage", "Stormreaver", "Stormscale"]);
  assert.deepEqual(names("STORMR"), ["Stormrage", "Stormreaver"]);
});

test("ignores punctuation and accents in what's typed", () => {
  assert.deepEqual(names("malg"), ["Mal'Ganis"]);
  assert.deepEqual(names("mal'g"), ["Mal'Ganis"]);
  assert.deepEqual(names("la croisade e"), ["La Croisade écarlate"]);
  assert.deepEqual(names("azjoln"), ["Azjol-Nerub"]);
});

test("later words match after whole-name prefixes", () => {
  assert.deepEqual(names("52"), ["Area 52"]);
  assert.deepEqual(names("hollow"), ["Bleeding Hollow"]);
  assert.deepEqual(names("nerub"), ["Azjol-Nerub"]);
  // "a" starts Area 52, Argent Dawn and Azjol-Nerub; no later-word matches for "a"
  assert.deepEqual(names("a"), ["Area 52", "Argent Dawn", "Azjol-Nerub"]);
});

test("empty input and the limit", () => {
  assert.deepEqual(names(""), []);
  assert.deepEqual(names("  "), []);
  assert.equal(names("storm", 2).length, 2);
});

test("ghostSuffix only continues text the name literally starts with", () => {
  assert.equal(ghostSuffix("storm", "Stormrage"), "rage");
  assert.equal(ghostSuffix("STORM", "Stormrage"), "rage");
  assert.equal(ghostSuffix("Mal'G", "Mal'Ganis"), "anis");
  assert.equal(ghostSuffix("malg", "Mal'Ganis"), ""); // would misspell the name
  assert.equal(ghostSuffix("52", "Area 52"), ""); // word match, not a prefix
  assert.equal(ghostSuffix("Stormrage", "Stormrage"), "");
  assert.equal(ghostSuffix("", "Stormrage"), "");
});
