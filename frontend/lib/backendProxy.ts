import { NextRequest, NextResponse } from "next/server";
import { tryOfflineFallback } from "@/lib/offlineCheckIn";

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

export function backendOrigin(): string {
  const fromEnv = (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    ""
  ).replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "development") return "http://127.0.0.1:8000";
  return "https://trustmind-ai.onrender.com";
}

function isPausedHost(status: number, body: string): boolean {
  return (
    status === 503 &&
    /service has been suspended|service suspended/i.test(body)
  );
}

function parseJsonBody(bytes?: Uint8Array): Record<string, unknown> | null {
  if (!bytes?.length) return null;
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

export async function proxyToBackend(
  req: NextRequest,
  backendPath: string,
): Promise<NextResponse> {
  const target = `${backendOrigin()}${backendPath}${req.nextUrl.search}`;
  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  });

  let body: Uint8Array | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    body = new Uint8Array(await req.arrayBuffer());
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(target, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: controller.signal,
    });
    const bytes = new Uint8Array(await response.arrayBuffer());
    const text = new TextDecoder().decode(bytes);

    if (isPausedHost(response.status, text) || response.status >= 500) {
      const fallback = tryOfflineFallback(
        req.method,
        backendPath,
        parseJsonBody(body),
      );
      if (fallback) return fallback;
    }

    const out = new Headers();
    const contentType = response.headers.get("content-type");
    if (contentType) out.set("content-type", contentType);
    return new NextResponse(bytes, {
      status: response.status,
      headers: out,
    });
  } catch {
    const fallback = tryOfflineFallback(
      req.method,
      backendPath,
      parseJsonBody(body),
    );
    if (fallback) return fallback;
    return NextResponse.json(
      {
        detail:
          "Unable to reach the check-in service. Get help now is still available.",
      },
      { status: 503 },
    );
  } finally {
    clearTimeout(timer);
  }
}
