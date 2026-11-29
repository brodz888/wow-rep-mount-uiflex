import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_REGION, getRealmList } from "@/lib/blizzard";
import { parseRegion } from "@/lib/regions";

/**
 * GET /api/realms?region=us → [{ name, slug }, …] for the realm autocomplete.
 *
 * Only public realm names, never character data. The Cache-Control header lets Vercel's CDN
 * answer repeat requests for a day, so this barely touches our server or Blizzard's API.
 */
export async function GET(request: NextRequest) {
  const region = parseRegion(request.nextUrl.searchParams.get("region"), DEFAULT_REGION);
  try {
    const realms = await getRealmList(region);
    return NextResponse.json(realms, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch (e) {
    console.error(e);
    // The form still works without suggestions, so a plain error status is enough.
    return NextResponse.json({ error: "Realm list unavailable" }, { status: 502 });
  }
}
