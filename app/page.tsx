import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import LookupForm from "@/components/ui/LookupForm";
import HeroCard from "@/components/ui/HeroCard";
import ReputationMountGrid from "@/components/ui/ReputationMountGrid";
import ResultsSkeleton from "@/components/ui/ResultsSkeleton";
import { DEFAULT_REGION } from "@/lib/blizzard";
import { parseRegion, type Region } from "@/lib/regions";
import { lookupCharacter, LookupError, type FormError, type LookupResult } from "@/lib/lookup";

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
        <SearchView defaultValues={{ character, realm, region }} />
      )}
    </main>
  );
}

/** The title and form. Used for the start page and, with an error, when a lookup fails. */
function SearchView({ defaultValues, error }: { defaultValues: { character?: string; realm?: string; region?: string }; error?: FormError }) {
  return (
    <>
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-semibold text-primary">RepMount</h1>
        <p className="mt-1 text-sm text-muted">Find every mount you can buy right now.</p>
      </div>
      <LookupForm defaultValues={defaultValues} error={error} />
    </>
  );
}

/** Does the slow part (the Blizzard lookup), so it can stream in behind the Suspense skeleton. */
async function Results({ character, realm, region }: { character: string; realm: string; region: Region }) {
  let result: LookupResult;
  try {
    result = await lookupCharacter(region, realm, character);
  } catch (e) {
    // LookupError messages are written for users ("no realm called…"): show the normal search page
    // with the message in the form, prefilled so a typo can be fixed without retyping everything.
    // Anything else is unexpected: rethrow so app/error.tsx shows the catch-all page.
    if (!(e instanceof LookupError)) throw e;
    return <SearchView defaultValues={{ character, realm, region }} error={e.details} />;
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-2xl">
      <div className="flex items-center justify-between w-full">
        <Link href="/" className="text-sm text-muted hover:text-primary transition-colors">← New search</Link>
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
