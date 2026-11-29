"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
// Same types the cross-reference logic produces, so the two can't drift apart.
import type { AlmostThereMount, EnrichedMount as Mount } from "@/lib/types";

interface Props {
  available: Mount[];
  almostThere: AlmostThereMount[];
  /** Whether the character's mount collection loaded. If not, tabs show only the total. */
  ownedKnown: boolean;
}

interface ExpansionTheme {
  /** Brand color: fills, borders and progress bars */
  fill: string;
  /** Lighter variant with at least 4.5:1 contrast on cards, for text */
  text: string;
  /** Text color on top of `fill` (dark or white, whichever reads better) */
  onFill: string;
}

const DARK = "#0A0B0F";
const WHITE = "#FFFFFF";

// Listed in display order, newest expansion first.
const EXPANSIONS: [string, ExpansionTheme][] = [
  ["Midnight",               { fill: "#6B3FA0", text: "#9779BC", onFill: WHITE }],
  ["The War Within",         { fill: "#C4762A", text: "#C4762A", onFill: DARK }],
  ["Dragonflight",           { fill: "#1BA8A0", text: "#1BA8A0", onFill: DARK }],
  ["Shadowlands",            { fill: "#5C6BC0", text: "#7683CA", onFill: WHITE }],
  ["Battle for Azeroth",     { fill: "#1A6B9A", text: "#4F8DB1", onFill: WHITE }],
  ["Legion",                 { fill: "#7DB249", text: "#7DB249", onFill: DARK }],
  ["Warlords of Draenor",    { fill: "#B5471B", text: "#C56F4D", onFill: WHITE }],
  ["Mists of Pandaria",      { fill: "#4E9A51", text: "#4E9A51", onFill: DARK }],
  ["Cataclysm",              { fill: "#C41E1E", text: "#D66262", onFill: WHITE }],
  ["Wrath of the Lich King", { fill: "#2A7FBF", text: "#3F8CC5", onFill: DARK }],
  ["The Burning Crusade",    { fill: "#8B5DB5", text: "#9E77C1", onFill: WHITE }],
  ["Other",                  { fill: "#C8AA6E", text: "#C8AA6E", onFill: DARK }],
];
const THEMES = new Map(EXPANSIONS);
const FALLBACK_THEME = THEMES.get("Other")!;
const ALMOST_THERE_THEME: ExpansionTheme = { fill: "var(--rep-revered)", text: "var(--rep-revered)", onFill: DARK };

// Stable ids so each tab and its panel can point at each other (aria-controls / aria-labelledby).
const slug = (exp: string) => exp.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const tabId = (exp: string) => `tab-${slug(exp)}`;
const panelId = (exp: string) => `panel-${slug(exp)}`;

/** One segment per rank/level; `filled` segments are ones already reached. */
function TierBar({ filled, total, label, color }: { filled: number; total: number; label: string; color: string }) {
  return (
    <div role="img" aria-label={label} title={label} className="flex gap-0.5 mt-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="h-1 flex-1 rounded-full"
          style={{ background: i < filled ? color : "var(--surface-border)" }}
        />
      ))}
    </div>
  );
}

function Progress({ mount, theme }: { mount: AlmostThereMount; theme: ExpansionTheme }) {
  if (mount.kind === "standing") {
    const reached = mount.tier + 1; // tier is a 0-based index into the ladder
    return <TierBar filled={reached} total={mount.tierCount} label={`Rank ${reached} of ${mount.tierCount}`} color={theme.fill} />;
  }
  const required = mount.currentLevel + mount.levelsToGo;
  return (
    <p className="text-xs font-display font-semibold mt-2" style={{ color: theme.text }}>
      Requires Renown {required} · Currently at {mount.currentLevel}
    </p>
  );
}

/** Link to Wowhead in a new tab, announced as such to screen readers. */
function ExternalLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens Wowhead in a new tab)</span>
    </a>
  );
}

function MountCard({ mount, theme, index }: { mount: Mount | AlmostThereMount; theme: ExpansionTheme; index: number }) {
  const reduced = useReducedMotion();

  return (
    <motion.li
      // Owned mounts get a flat, borderless-accent card instead of fading out:
      // fading drops text below readable contrast, this keeps it at full strength.
      className={`rounded-xl border px-5 py-4 flex flex-col gap-1 border-l-2 ${
        mount.owned ? "border-border bg-transparent" : "border-border bg-surface"
      }`}
      style={{ borderLeftColor: mount.owned ? "var(--surface-border)" : theme.fill }}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduced ? {} : { y: -2, transition: { duration: 0.15 } }}
    >
      <div className="flex items-center justify-between gap-2">
        {/* h3 so screen-reader users can jump between mounts by heading */}
        <h3 className="font-display font-semibold text-primary">
          {mount.itemId ? (
            <ExternalLink href={`https://www.wowhead.com/item=${mount.itemId}`} className="hover:text-gold transition-colors">
              {mount.name}
            </ExternalLink>
          ) : (
            mount.name
          )}
        </h3>
        {mount.owned && (
          <span
            className="text-[10px] font-display font-semibold uppercase tracking-widest px-2 py-0.5 rounded-full shrink-0"
            style={{ background: "#16a34a33", color: "#4ade80", border: "1px solid #16a34a" }}
          >
            <span aria-hidden="true">✓ </span>Owned
          </span>
        )}
      </div>
      <p className="text-sm text-muted">{mount.factionName}</p>
      {mount.cost && <p className="text-sm text-gold mt-1">{mount.cost}</p>}
      {mount.vendorId ? (
        <ExternalLink
          href={`https://www.wowhead.com/npc=${mount.vendorId}`}
          className="text-xs text-muted hover:text-primary transition-colors mt-1 self-start"
        >
          {mount.vendorName} · {mount.vendorZone}
        </ExternalLink>
      ) : (
        <p className="text-xs text-muted mt-1">{mount.vendorName} · {mount.vendorZone}</p>
      )}
      {"kind" in mount && <Progress mount={mount} theme={theme} />}
    </motion.li>
  );
}

function Section({
  title,
  titleColor,
  mounts,
  theme,
  sortOwnedLast = false,
}: {
  title: string;
  titleColor: string;
  mounts: (Mount | AlmostThereMount)[];
  theme: ExpansionTheme;
  sortOwnedLast?: boolean;
}) {
  if (mounts.length === 0) return null;
  const sorted = sortOwnedLast ? [...mounts].sort((a, b) => Number(a.owned) - Number(b.owned)) : mounts;
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <div className="flex items-center gap-3">
        <h2 className="text-xs font-display font-semibold uppercase tracking-widest" style={{ color: titleColor }}>
          {title}
        </h2>
        <span className="text-xs text-muted">
          {mounts.length} mount{mounts.length !== 1 ? "s" : ""}
        </span>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {sorted.map((m, i) => (
          <MountCard key={`${m.factionName}-${m.mountId}-${m.name}`} mount={m} theme={theme} index={i} />
        ))}
      </ul>
    </section>
  );
}

export default function ReputationMountGrid({ available, almostThere, ownedKnown }: Props) {
  const reduced = useReducedMotion();
  const all = [...available, ...almostThere];
  const expansions = EXPANSIONS.map(([name]) => name).filter((exp) => all.some((m) => m.expansion === exp));

  const [activeTab, setActiveTab] = useState(expansions[0] ?? "");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  if (all.length === 0) {
    return <p className="text-sm text-muted text-center">No reputation vendor mounts found for this character.</p>;
  }

  /**
   * Standard tab-list keyboard pattern: arrow keys move between tabs (and select them),
   * Home/End jump to the ends. Tab itself moves on into the panel, not through every tab.
   */
  function onTabKeyDown(e: KeyboardEvent, index: number) {
    const last = expansions.length - 1;
    const next =
      e.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setActiveTab(expansions[next]);
    tabRefs.current[next]?.focus();
  }

  const theme = THEMES.get(activeTab) ?? FALLBACK_THEME;
  const tabAvailable = available.filter((m) => m.expansion === activeTab);
  const tabAlmostThere = almostThere.filter((m) => m.expansion === activeTab);

  return (
    <div className="flex flex-col gap-6 w-full">
      <div role="tablist" aria-label="Expansions" className="flex flex-wrap gap-2">
        {expansions.map((exp, i) => {
          const t = THEMES.get(exp) ?? FALLBACK_THEME;
          const isActive = exp === activeTab;
          const expMounts = all.filter((m) => m.expansion === exp);
          // Counts both sections: an "almost there" mount can already be owned (the collection is account-wide).
          const owned = expMounts.filter((m) => m.owned).length;
          // Without the collection, owned counts are unknown, so show just the total.
          const count = ownedKnown ? `${owned}/${expMounts.length}` : `${expMounts.length}`;
          return (
            <button
              key={exp}
              ref={(el) => { tabRefs.current[i] = el; }}
              id={tabId(exp)}
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId(exp)}
              // Only the selected tab is in the Tab order; arrow keys reach the others.
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTab(exp)}
              onKeyDown={(e) => onTabKeyDown(e, i)}
              className="relative px-3 py-1.5 rounded-lg text-xs font-display font-semibold transition-colors duration-200"
              style={{
                color: isActive ? t.onFill : t.text,
                background: isActive ? t.fill : `${t.fill}18`,
                border: `1px solid ${t.fill}${isActive ? "ff" : "40"}`,
              }}
            >
              {exp}
              {/* Screen readers would read "3/5" as "three slash five", so give them words instead */}
              {/* No opacity here: fading the count dropped some expansion colors below 4.5:1 contrast */}
              <span className="ml-1.5" aria-hidden="true">{count}</span>
              <span className="sr-only">
                {ownedKnown ? `, ${owned} of ${expMounts.length} owned` : `, ${expMounts.length} mounts`}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          id={panelId(activeTab)}
          role="tabpanel"
          aria-labelledby={tabId(activeTab)}
          tabIndex={0}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
          transition={{ duration: reduced ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-6 rounded-lg"
        >
          <Section title="Available Now" titleColor={theme.text} mounts={tabAvailable} theme={theme} sortOwnedLast />
          <Section title="Almost There" titleColor={ALMOST_THERE_THEME.text} mounts={tabAlmostThere} theme={ALMOST_THERE_THEME} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
