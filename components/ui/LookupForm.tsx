"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { REGIONS } from "@/lib/regions";

interface Props {
  defaultValues?: { character?: string; realm?: string; region?: string };
}

const fieldClass =
  "bg-surface border border-border rounded-lg px-4 py-3 text-primary placeholder:text-muted focus:border-gold transition-colors";
const labelClass = "text-xs font-display font-semibold uppercase tracking-widest text-muted";

export default function LookupForm({ defaultValues }: Props) {
  const router = useRouter();
  const [character, setCharacter] = useState(defaultValues?.character ?? "");
  const [realm, setRealm] = useState(defaultValues?.realm ?? "");
  const [region, setRegion] = useState(defaultValues?.region ?? "us");
  // True from the click until the next page starts rendering, so the button can react instantly.
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!character.trim() || !realm.trim()) return;
    // URLSearchParams encodes spaces, apostrophes and accents ("Mal'Ganis", "Ëlf") safely.
    // The realm is sent as typed; the server matches it against Blizzard's realm list.
    const query = new URLSearchParams({ character: character.trim(), realm: realm.trim(), region });
    startTransition(() => router.push(`/?${query}`));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full max-w-sm">
      {/* Real <label>s: placeholders disappear while typing and aren't reliably read by screen readers */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="character" className={labelClass}>Character</label>
        <input
          id="character"
          type="text"
          required
          autoComplete="off"
          spellCheck={false}
          value={character}
          onChange={(e) => setCharacter(e.target.value)}
          className={fieldClass}
        />
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="realm" className={labelClass}>Realm</label>
          <input
            id="realm"
            type="text"
            required
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. Area 52"
            value={realm}
            onChange={(e) => setRealm(e.target.value)}
            className={`${fieldClass} min-w-0`}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="region" className={labelClass}>Region</label>
          <select id="region" value={region} onChange={(e) => setRegion(e.target.value)} className={fieldClass}>
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r.toUpperCase()}</option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="bg-gold text-void font-display font-semibold rounded-lg px-4 py-3 hover:opacity-90 transition-opacity disabled:opacity-70 disabled:cursor-wait"
      >
        {isPending ? "Looking up…" : "Look up"}
      </button>
    </form>
  );
}
