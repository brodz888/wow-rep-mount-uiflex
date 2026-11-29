"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ghostSuffix, suggestRealms, type RealmOption } from "@/lib/realmSearch";

interface Props {
  id: string;
  value: string;
  onChange: (value: string) => void;
  region: string;
  placeholder?: string;
  required?: boolean;
  /** id of an error message about this field; marks the field invalid and links the message to it */
  errorId?: string;
}

/**
 * Realm text field with suggestions, following the ARIA combobox pattern
 * (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/):
 *   - a dropdown of matching realms below the field
 *   - the rest of the best match shown greyed out after the typed text
 *     (Tab or → accepts it, ↓/↑ move through the list, Enter picks, Esc closes)
 *
 * The region's whole realm list (~15 KB) is fetched once, on first focus, and filtered
 * locally, so suggestions appear instantly with no request per keystroke. If it can't
 * be loaded, this behaves like a plain text field; the server still matches whatever is typed.
 */
export default function RealmCombobox({ id, value, onChange, region, placeholder, required, errorId }: Props) {
  const listId = useId();
  const optionId = (i: number) => `${listId}-option-${i}`;

  // Realm lists by region, kept for the life of the page so switching back is free.
  const cache = useRef(new Map<string, RealmOption[]>());
  const [realms, setRealms] = useState<RealmOption[]>([]);
  const [wanted, setWanted] = useState(false); // becomes true on first focus: don't fetch for visitors who never type a realm
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); // highlighted option, -1 = none

  useEffect(() => {
    if (!wanted) return;
    const cached = cache.current.get(region);
    if (cached) {
      setRealms(cached);
      return;
    }
    setRealms([]);
    // Abort if the region changes again before this answer arrives, so a slow
    // response for the old region can't overwrite the new one.
    const controller = new AbortController();
    fetch(`/api/realms?region=${encodeURIComponent(region)}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((list: RealmOption[]) => {
        cache.current.set(region, list);
        setRealms(list);
      })
      .catch(() => {}); // no suggestions; the field still works as plain text
    return () => controller.abort();
  }, [region, wanted]);

  // useMemo: like caching a computed value in Java, recomputed only when its inputs change.
  const suggestions = useMemo(() => suggestRealms(realms, value), [realms, value]);
  // Once the field already holds exactly the only suggestion, there's nothing left to suggest.
  const exactOnly = suggestions.length === 1 && suggestions[0].name.toLowerCase() === value.trim().toLowerCase();
  const showList = open && suggestions.length > 0 && !exactOnly;

  const highlighted = showList ? suggestions[active === -1 ? 0 : active] : undefined;
  const ghost = highlighted ? ghostSuffix(value, highlighted.name) : "";

  // Keep the highlighted option visible when arrowing through a scrolled list.
  useEffect(() => {
    if (active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

  function choose(realm: RealmOption) {
    onChange(realm.name); // the official spelling, e.g. "storm" → "Stormrage"
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const atEnd = e.currentTarget.selectionStart === value.length;
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (suggestions.length === 0) return;
        e.preventDefault();
        setOpen(true);
        const n = suggestions.length;
        setActive((i) => (e.key === "ArrowDown" ? (i + 1) % n : i <= 0 ? n - 1 : i - 1));
        return;
      }
      case "Tab":
      case "ArrowRight":
        // Accept the grey ending. With nothing to accept, Tab moves focus as usual.
        if (ghost && atEnd && !e.shiftKey && highlighted) {
          e.preventDefault();
          choose(highlighted);
        }
        return;
      case "Enter":
        // Pick the highlighted realm; with nothing highlighted, Enter submits the form as usual.
        if (showList && active >= 0) {
          e.preventDefault();
          choose(suggestions[active]);
        }
        return;
      case "Escape":
        if (showList) {
          e.preventDefault();
          setOpen(false);
          setActive(-1);
        }
        return;
    }
  }

  return (
    <div className="relative">
      {/*
        The grey ending: a layer behind the input with the same font, padding and border width.
        The typed text is drawn invisible (to take up the same width), then the suggested rest in grey.
        The input on top has a transparent background so this shows through.
      */}
      <div
        aria-hidden="true"
        className="absolute inset-0 px-4 py-3 border border-transparent rounded-lg bg-surface whitespace-pre overflow-hidden pointer-events-none"
      >
        <span className="invisible">{value}</span>
        <span className="text-muted">{ghost}</span>
      </div>

      <input
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="both" // both a list and inline (grey) completion
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        required={required}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        autoComplete="off" // the browser's own suggestions would cover ours
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        onFocus={() => {
          setWanted(true);
          setOpen(true);
        }}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
        className={`relative w-full min-w-0 bg-transparent border ${errorId ? "border-red-400" : "border-border"} rounded-lg px-4 py-3 text-primary placeholder:text-muted focus:border-gold transition-colors`}
      />

      <ul
        id={listId}
        role="listbox"
        aria-label="Matching realms"
        hidden={!showList}
        className="absolute left-0 right-0 top-full mt-1 z-20 max-h-64 overflow-y-auto rounded-lg border border-border bg-surface py-1 shadow-lg shadow-black/40"
      >
        {suggestions.map((realm, i) => (
          <li
            key={realm.slug}
            id={optionId(i)}
            role="option"
            aria-selected={i === active}
            // mousedown (not click) with preventDefault: picks the realm before the input
            // loses focus, which would otherwise close the list first.
            onMouseDown={(e) => {
              e.preventDefault();
              choose(realm);
            }}
            onMouseEnter={() => setActive(i)}
            className={`cursor-pointer px-4 py-2.5 text-sm ${i === active ? "bg-border text-primary" : "text-primary/90"}`}
          >
            {realm.name}
          </li>
        ))}
      </ul>

      {/* Announced by screen readers when the number of matches changes */}
      <span className="sr-only" aria-live="polite">
        {showList ? `${suggestions.length} realm${suggestions.length === 1 ? "" : "s"} available` : ""}
      </span>
    </div>
  );
}
