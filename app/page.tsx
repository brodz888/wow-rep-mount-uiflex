import { Suspense } from "react";
import type { Metadata } from "next";
import LookupForm from "@/components/ui/LookupForm";
import HeroCard from "@/components/ui/HeroCard";
import ReputationMountGrid from "@/components/ui/ReputationMountGrid";
import ResultsSkeleton from "@/components/ui/ResultsSkeleton";
import { DEFAULT_REGION } from "@/lib/blizzard";
import { parseRegion, type Region } from "@/lib/regions";
import { lookupCharacter, LookupError, type LookupResult } from "@/lib/lookup";

type SearchParams = Promise<{ character?: string; realm?: string; region?: string }>;

async function readQuery(searchParams: SearchParams) {
  const params = await searchParams;
  return {
    character: params.character?.trim() || undefined,
    realm: params.realm?.trim() || undefined,
    region: parseRegion(params.region, DEFAULT_REGION),
  };
}

/** Tab title per lookup ("Slippysnek – RepMount"): screen readers announce it, and it helps with many tabs open. */
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { character } = await readQuery(searchParams);
  return character ? { title: `${character} – RepMount` } : {};
}

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const { character, realm, region } = await readQuery(searchParams);

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-16">
      {character && realm ? (
        // A new key per search makes React show the skeleton again on every lookup, not just the first.
        // (Without it, Next keeps the previous page on screen until the new one is fully ready.)
        <Suspense key={`${region}/${realm}/${character}`} fallback={<ResultsSkeleton />}>
          <Results character={character} realm={realm} region={region} />
        </Suspense>
      ) : (
        <>
          <div className="mb-8 text-center">
            <h1 className="font-display text-3xl font-semibold text-primary">RepMount</h1>
            <p className="mt-1 text-sm text-muted">Find every mount you can buy right now.</p>
          </div>
          <LookupForm defaultValues={{ character, realm, region }} />
        </>
      )}
    </main>
  );
}

/** Does the slow part (the Blizzard lookup), so it can stream in behind the Suspense skeleton. */
async function Results({ character, realm, region }: { character: string; realm: string; region: Region }) {
  let result: LookupResult;
  try {
    result = await lookupCharacter(region, realm, character);
  } catch (e) {
    // LookupError messages are written for users ("no realm called…"), so show them inline.
    // Anything else is unexpected: rethrow so app/error.tsx shows the catch-all page.
    if (!(e instanceof LookupError)) throw e;
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-sm">
        <h1 className="sr-only">Lookup failed</h1>
        {/* role="alert" makes screen readers announce the message as soon as it appears */}
        <p role="alert" className="text-red-400 text-sm text-center">{e.message}</p>
        {/* Prefilled so a typo can be fixed without retyping everything */}
        <LookupForm defaultValues={{ character, realm, region }} />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-2xl">
      <div className="flex items-center justify-between w-full">
        <a href="/" className="text-sm text-muted hover:text-primary transition-colors">← New search</a>
      </div>
      <HeroCard
        name={result.summary.name ?? character}
        className={result.summary.character_class?.name ?? ""}
        realm={result.summary.realm?.name ?? realm}
        race={result.summary.race?.name ?? ""}
        avatarUrl={result.avatarUrl}
      />
      <ReputationMountGrid
        available={result.mounts.available}
        almostThere={result.mounts.almostThere}
        ownedKnown={result.ownedKnown}
      />
    </div>
  );
}
