import crypto from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

const ALLOWED_TAGS = new Set([
  "products",
  "schools",
  "categories",
  "banners",
  "bundles",
  "settings",
]);

function secretsMatch(provided, expected) {
  const a = Buffer.from(String(provided || ""), "utf8");
  const b = Buffer.from(String(expected || ""), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request) {
  const expected = process.env.STOREFRONT_REVALIDATE_SECRET?.trim();
  if (!expected) {
    return NextResponse.json(
      { code: "SERVICE_UNAVAILABLE", message: "Revalidation secret is not configured" },
      { status: 503 }
    );
  }

  const provided = request.headers.get("x-revalidate-secret") || "";
  if (!secretsMatch(provided, expected)) {
    return NextResponse.json(
      { code: "UNAUTHENTICATED", message: "Invalid revalidation secret" },
      { status: 401 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const tags = Array.isArray(body?.tags)
    ? body.tags.filter((t) => typeof t === "string" && ALLOWED_TAGS.has(t))
    : [];

  if (tags.length === 0) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: "No valid cache tags provided" },
      { status: 400 }
    );
  }

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  return NextResponse.json({ revalidated: true, tags });
}
