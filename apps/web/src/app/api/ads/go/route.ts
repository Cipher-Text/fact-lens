import { NextRequest, NextResponse } from "next/server";

import { apiBase } from "@/lib/api/client";
import { clientAddressHeaders, siteClientAddress } from "@/lib/client-address";

export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };

/**
 * A reader's click on an ad (ADR-070). The API is not reachable from the browser, so the site forwards the signed
 * link and passes on only the reader's address. The API decides; this route only relays its answer: a 302 to the
 * ad's stored target, or a 404 / 429 / 503 with nothing else.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("t");
  const base = apiBase();
  if (!token || !base) return new NextResponse(null, { status: 404, headers: noStore });

  const address = siteClientAddress(request.headers);
  let upstream: Response;
  try {
    upstream = await fetch(`${base}/ads/go?t=${encodeURIComponent(token)}`, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: { ...clientAddressHeaders(address) },
    });
  } catch {
    return new NextResponse(null, { status: 503, headers: noStore });
  }

  const location = upstream.headers.get("location");
  if (upstream.status === 302 && location) {
    return NextResponse.redirect(location, { status: 302, headers: noStore });
  }
  const status = upstream.status === 429 || upstream.status === 503 ? upstream.status : 404;
  return new NextResponse(null, { status, headers: noStore });
}
