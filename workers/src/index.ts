import { handleSttToken } from "./routes/sttToken";
import { handleSession, handleSessionInput, handleSessionFeedback } from "./routes/session";

export { SessionDO } from "./durable/SessionDO";

export interface Env {
  DEEPGRAM_API_KEY: string;
  ANTHROPIC_API_KEY: string;
  // Shared password the web client must present. Set with:
  //   wrangler secret put SHARED_PASSWORD
  SHARED_PASSWORD: string;
  // Comma-separated list of allowed origins for CORS, e.g.
  //   "https://commentator.pages.dev,http://localhost:5173"
  // If unset, falls back to "*" (only sensible during local dev).
  ALLOWED_ORIGINS?: string;
  SESSION: DurableObjectNamespace;
}

export default {
  async fetch(req: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const origin = req.headers.get("origin");

    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(env, origin) });
    }

    try {
      if (url.pathname === "/health") {
        return withCors(new Response("ok"), env, origin);
      }

      if (!isAuthorized(req, env)) {
        return withCors(
          new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          }),
          env,
          origin
        );
      }

      let res: Response;
      if (url.pathname === "/v1/stt-token" && req.method === "POST") {
        res = await handleSttToken(req, env);
      } else if (url.pathname === "/v1/session/stream" && req.method === "GET") {
        res = await handleSession(req, env);
      } else if (url.pathname === "/v1/session/input" && req.method === "POST") {
        res = await handleSessionInput(req, env);
      } else if (url.pathname === "/v1/session/feedback" && req.method === "POST") {
        res = await handleSessionFeedback(req, env);
      } else {
        res = new Response("not found", { status: 404 });
      }
      return withCors(res, env, origin);
    } catch (err) {
      console.error("worker error", err);
      return withCors(
        new Response(JSON.stringify({ error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        }),
        env,
        origin
      );
    }
  },
};

function isAuthorized(req: Request, env: Env): boolean {
  // Without a configured password the API is wide open. Loud-fail in logs so
  // a missing secret is obvious during deploy.
  if (!env.SHARED_PASSWORD) {
    console.warn("SHARED_PASSWORD not set — API is unauthenticated");
    return true;
  }
  const headerToken = req.headers.get("x-commentator-auth");
  if (headerToken && headerToken === env.SHARED_PASSWORD) return true;
  // EventSource can't set headers, so allow ?auth= for the SSE endpoint.
  const url = new URL(req.url);
  const queryToken = url.searchParams.get("auth");
  if (queryToken && queryToken === env.SHARED_PASSWORD) return true;
  return false;
}

function corsHeaders(env: Env, origin: string | null): HeadersInit {
  const allowed = (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  let allowOrigin = "*";
  if (allowed.length > 0) {
    allowOrigin = origin && allowed.includes(origin) ? origin : allowed[0];
  }
  return {
    "access-control-allow-origin": allowOrigin,
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization,x-commentator-auth",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

function withCors(res: Response, env: Env, origin: string | null): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(corsHeaders(env, origin))) {
    headers.set(k, v as string);
  }
  return new Response(res.body, { status: res.status, headers });
}
