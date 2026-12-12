import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const base = process.env.BC_BACKEND_URL || "http://127.0.0.1:8000";
  const url =
    base.replace(/\/$/, "") +
    "/api/" +
    path.map(encodeURIComponent).join("/") +
    "/" +
    request.nextUrl.search;
  const headers = new Headers();
  for (const name of [
    "content-type",
    "cookie",
    "x-csrftoken",
    "origin",
    "referer",
    "authorization",
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    const response = await fetch(url, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method)
        ? undefined
        : request.headers.get("content-type")?.startsWith("multipart/form-data")
          ? await request.arrayBuffer()
          : await request.text(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(
        path.at(-1) === "explain" ? 25000 : path[0] === "documents" ? 60000 : 15000,
      ),
    });
    const output = new Headers({ "Cache-Control": "no-store" });
    if (path.join("/") === "auth/google/callback") {
      const location = response.headers.get("location");
      if (
        location &&
        /^\/(?:login\?google=(?:invalid|cancelled|existing|unavailable)|dashboard\?google=success)$/.test(
          location,
        )
      )
        output.set("Location", location);
    }
    const type = response.headers.get("content-type");
    if (type) output.set("content-type", type);
    const disposition = response.headers.get("content-disposition");
    if (disposition) output.set("content-disposition", disposition);
    for (const cookie of response.headers.getSetCookie()) output.append("Set-Cookie", cookie);
    return new Response(response.status === 204 ? null : await response.arrayBuffer(), {
      status: response.status,
      headers: output,
    });
  } catch {
    return Response.json(
      { detail: "Cannot connect to Django. Start the backend and try again." },
      { status: 503 },
    );
  }
}

export { proxy as GET, proxy as POST, proxy as DELETE };
