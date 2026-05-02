import type { Env } from "../index";

function getSessionStub(env: Env, sessionId: string): DurableObjectStub {
  const id = env.SESSION.idFromName(sessionId);
  return env.SESSION.get(id);
}

function requireSessionId(url: URL): string {
  const sid = url.searchParams.get("sessionId");
  if (!sid) throw new Error("sessionId required");
  return sid;
}

export async function handleSession(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const sessionId = requireSessionId(url);
  const stub = getSessionStub(env, sessionId);
  return stub.fetch(new Request("https://do/stream", { method: "GET" }));
}

export async function handleSessionInput(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const sessionId = requireSessionId(url);
  const stub = getSessionStub(env, sessionId);
  return stub.fetch(
    new Request("https://do/input", {
      method: "POST",
      headers: req.headers,
      body: await req.text(),
    })
  );
}

export async function handleSessionFeedback(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const sessionId = requireSessionId(url);
  const stub = getSessionStub(env, sessionId);
  return stub.fetch(
    new Request("https://do/feedback", {
      method: "POST",
      headers: req.headers,
      body: await req.text(),
    })
  );
}
