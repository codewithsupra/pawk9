import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { hasLifetimeAccessByClerkId } from "@/lib/purchases";

// Runs on Node.js (the default for route handlers): the proxy runs as an edge function on some hosts
// (Netlify), where the Prisma/pg driver can't load, so it asks this route instead. Reading the
// request headers makes it dynamic.

function authorized(req: NextRequest): boolean {
  const want = Buffer.from(process.env.INTERNAL_ACCESS_KEY ?? "");
  const got = Buffer.from(req.headers.get("x-internal-key") ?? "");
  return (
    want.length > 0 && want.length === got.length && timingSafeEqual(want, got)
  );
}

/** Does this Clerk user have lifetime access? Internal: called by src/proxy.ts with a shared key. */
export async function GET(req: NextRequest) {
  if (!authorized(req))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const clerkId = req.nextUrl.searchParams.get("clerkId");
  if (!clerkId)
    return NextResponse.json({ error: "clerkId required" }, { status: 400 });
  return NextResponse.json(
    { lifetime: await hasLifetimeAccessByClerkId(clerkId) },
    { headers: { "cache-control": "no-store" } },
  );
}
