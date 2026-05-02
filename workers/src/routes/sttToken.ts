import type { Env } from "../index";

// Mints a short-lived Deepgram key the phone uses to open a streaming
// websocket directly. Audio bytes never pass through this Worker.
export async function handleSttToken(_req: Request, env: Env): Promise<Response> {
  const ttlSeconds = 600;

  const res = await fetch("https://api.deepgram.com/v1/auth/grant", {
    method: "POST",
    headers: {
      authorization: `Token ${env.DEEPGRAM_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ ttl_seconds: ttlSeconds }),
  });

  if (!res.ok) {
    const body = await res.text();
    return new Response(
      JSON.stringify({ error: "deepgram_grant_failed", detail: body }),
      { status: 502, headers: { "content-type": "application/json" } }
    );
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  return new Response(
    JSON.stringify({
      token: data.access_token,
      expiresIn: data.expires_in ?? ttlSeconds,
    }),
    { headers: { "content-type": "application/json" } }
  );
}
