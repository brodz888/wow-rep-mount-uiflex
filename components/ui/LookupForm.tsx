"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { REGIONS } from "@/lib/regions";
import RealmCombobox from "./RealmCombobox";
// Type-only import: erased at compile time, so no server code reaches the browser.
import type { FormError } from "@/lib/lookup";

interface Props {
  defaultValues?: { character?: string; realm?: string; region?: string };
  /** From a failed lookup: shown in a box above the form, or under the field it's about */
  error?: FormError;
}

const fieldClass =
  "bg-surface border border-border rounded-lg px-4 py-3 text-primary placeholder:text-muted focus:border-gold transition-colors";
const labelClass = "text-xs font-display font-semibold uppercase tracking-widest text-muted";

/** Error box for problems not tied to one field (character not found, Blizzard down, …). */
function ErrorBox({ error }: { error: FormError }) {
  return (
    // role="alert": screen readers announce it as soon as it appears
    <div role="alert" className="flex gap-3 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3">
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 h-5 w-5 shrink-0 text-red-400">
        <path
          fillRule="evenodd"
          d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
          clipRule="evenodd"
        />
      </svg>
      <div className="flex flex-col gap-0.5 text-sm">
        <p className="font-semibold text-red-300">{error.title}</p>
        {error.hint && <p className="text-red-100/80">{error.hint}</p>}
      </div>
    </div>
  );
}

export default function LookupForm({ defaultValues, error }: Props) {
  const realmError = error?.field === "realm" ? error : undefined;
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
      {error && !realmError && <ErrorBox error={error} />}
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
        {/* min-w-0 lets this grid column shrink on narrow phones instead of pushing Region off-screen */}
        <div className="flex flex-col gap-1.5 min-w-0">
          <label htmlFor="realm" className={labelClass}>Realm</label>
          <RealmCombobox
            id="realm"
            required
            placeholder="e.g. Area 52"
            value={realm}
            onChange={setRealm}
            region={region}
            // Links the field to its error so screen readers read the message when the field is focused
            errorId={realmError ? "realm-error" : undefined}
          />
          {realmError && (
            <p id="realm-error" role="alert" className="text-xs text-red-400">
              {realmError.title}
            </p>
          )}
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
