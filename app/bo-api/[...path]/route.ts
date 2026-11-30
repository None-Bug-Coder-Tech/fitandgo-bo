import { connection } from "next/server";
import { NextRequest, NextResponse } from "next/server";

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  await connection();
  const upstreamOrigin =
    process.env.BACKOFFICE_API_ORIGIN || "http://10.10.11.20:8086";
  const { path } = await context.params;
  const suffix = path?.join("/") ?? "";
  const target = new URL(`${upstreamOrigin}/api/v1/${suffix}`);
  target.search = request.nextUrl.search;

  const headers = new Headers();
  const pass = [
    "accept",
    "authorization",
    "content-type",
    "idempotency-key",
  ] as const;
  for (const name of pass) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Upstream connection failed";
    return NextResponse.json(
      {
        code: "UPSTREAM_UNAVAILABLE",
        message: `Cannot reach backoffice at ${upstreamOrigin} (${message})`,
      },
      { status: 502 }
    );
  }

  // Strip Basic challenge so the browser never shows the native auth dialog.
  // FitAndGo uses Bearer JWT, not HTTP Basic.
  const outHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (
      lower === "www-authenticate" ||
      lower === "transfer-encoding" ||
      lower === "connection" ||
      lower === "content-encoding"
    ) {
      return;
    }
    outHeaders.set(key, value);
  });

  return new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context);
}

export async function OPTIONS(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxy(request, context);
}
