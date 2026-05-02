import { handleSttToken } from "./routes/sttToken";
import { handleSession, handleSessionInput, handleSessionFeedback } from "./routes/session";

export { SessionDO } from "./durable/SessionDO";

export interface Env {
  DEEPGRAM_API_KEY: string;
  ANTHROPIC_API_KEY: string;
  SESSION: DurableObjectNamespace;
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);

    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    try {
      let res: Response;
      if (url.pathname === "/v1/stt-token" && req.method === "POST") {
        res = await handleSttToken(req, env);
      } else if (url.pathname === "/v1/session/stream" && req.method === "GET") {
        res = await handleSession(req, env);
      } else if (url.pathname === "/v1/session/input" && req.method === "POST") {
        res = await handleSessionInput(req, env);
      } else if (url.pathname === "/v1/session/feedback" && req.method === "POST") {
        res = await handleSessionFeedback(req, env);
      } else if (url.pathname === "/health") {
        res = new Response("ok");
      } else {
        res = new Response("not found", { status: 404 });
      }
      return withCors(res);
    } catch (err) {
      console.error("worker error", err);
      return withCors(
        new Response(JSON.stringify({ error: (err as Error).message }), {
          status: 500,
          headers: { "content-type": "application/json" },
        })
      );
    }
  },
};

function corsHeaders(): HeadersInit {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization",
  };
}

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(corsHeaders())) headers.set(k, v as string);
  return new Response(res.body, { status: res.status, headers });
}
