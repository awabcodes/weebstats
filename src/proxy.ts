import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Optional password for the whole app, using the browser's own prompt. Any username works. */
export function proxy(request: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();
  const [scheme, encoded = ""] = (request.headers.get("authorization") ?? "").split(" ");
  const given = Buffer.from(encoded, "base64").toString().split(":").slice(1).join(":");
  if (scheme === "Basic" && timingSafeEqual(digest(given), digest(password))) return NextResponse.next();
  return new NextResponse("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="weebstats", charset="UTF-8"' },
  });
}
