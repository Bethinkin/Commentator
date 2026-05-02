# Commentator

An active listener that feeds insightful comments and questions in relation to the ongoing conversation in real time.

A web app you open on your phone (or laptop) that listens to a live conversation, transcribes it, and uses Claude to surface short, glanceable prompts you could say or ask in the next ten seconds.

## Status

Two implementations live in this repo:

- **`web/`** — **Active.** Vite + React single-page app. Hosted on Cloudflare Pages, free for personal use. Works on iPhone / Android / desktop browsers. **This is the path to use.**
- **`app/` + `modules/`** — Archived iOS-native scaffold (Expo + custom AVAudioEngine module). Kept for reference; not actively developed.

Both share the same `workers/` backend.

## Architecture

```
Browser (web/)
  ├── getUserMedia → AudioWorklet → 16 kHz Int16 PCM
  ├── WebSocket → Deepgram Nova-3 streaming  (interim + final + diarization)
  └── EventSource → Cloudflare Worker SSE

Cloudflare Worker (workers/)
  ├── /v1/stt-token       → mints a short-lived Deepgram token
  ├── /v1/session/input   → POSTs final transcript segments into the Durable Object
  ├── /v1/session/stream  → SSE stream of suggestion events
  └── /v1/session/feedback → records "used" / "dismissed"

Durable Object (one per session)
  ├── Rolling transcript (200 segments / 5 min retention)
  ├── Debounced Claude calls (every 6 s of new text or 2 s silence; max 1 / 4 s)
  └── Claude Sonnet 4.6 with prompt caching:
        [cached: system + few-shot] + [cached: stable transcript prefix] + [fresh: tail + recent suggestions]
```

## Setup

You need three accounts and a Cloudflare API token. None require credit cards to start.

1. **Anthropic** (`console.anthropic.com`) — copy your API key.
2. **Deepgram** (`deepgram.com`) — sign up, copy your API key. $200 free credit.
3. **Cloudflare** (`cloudflare.com`) — free account; install Wrangler with `npm i -g wrangler` and run `wrangler login`.

### 1. Deploy the Worker

```bash
cd workers
npm install
wrangler secret put DEEPGRAM_API_KEY
wrangler secret put ANTHROPIC_API_KEY
wrangler secret put SHARED_PASSWORD     # any password you'll use to log in to the web app
wrangler deploy
```

Wrangler will print your Worker URL (something like `https://commentator-worker.<you>.workers.dev`). Copy it.

Edit `workers/wrangler.toml` and add your eventual web app URL to `ALLOWED_ORIGINS`:
```toml
[vars]
ALLOWED_ORIGINS = "https://commentator.pages.dev,http://localhost:5173"
```
Then re-deploy: `wrangler deploy`.

### 2. Run the web app locally

```bash
cd web
npm install
cp .env.example .env.local
# Edit .env.local: set VITE_WORKER_URL to your Worker URL.
npm run dev
```

Open `http://localhost:5173`. Enter the password you set as `SHARED_PASSWORD`. Accept consent. Tap **Start listening**.

### 3. Deploy the web app

Easiest: Cloudflare Pages.
```bash
cd web
npm run build
npx wrangler pages deploy dist --project-name=commentator
```
On the first run, Wrangler will create the Pages project and give you a URL like `https://commentator.pages.dev`. In the Pages dashboard set `VITE_WORKER_URL` as a build-time environment variable, then redeploy.

## Privacy posture

- Audio bytes go directly from the browser to Deepgram. Our Worker only sees the resulting text.
- The Worker forwards transcripts to Anthropic to generate suggestions.
- Transcripts live in memory only — wiped when the session stops.
- The shared password gates access; rotate it by re-running `wrangler secret put SHARED_PASSWORD`.

## What works on which device

| Device | Works? | Notes |
| --- | --- | --- |
| iPhone Safari | ✅ | Best mic quality; keep the screen on or it pauses. Add to Home Screen for app-like UX. |
| Android Chrome | ✅ | Same as above. |
| Mac/Windows/Linux Chrome / Edge / Safari | ✅ | Good for video-call use cases. |
| Older iOS Safari (< 16) | ⚠️ | AudioWorklet support is patchy; upgrade if possible. |

## What's not built yet

- Voice output (suggestions read into an earpiece)
- Transcript export / history browser
- Multi-user accounts (the shared password is intentionally simple)
- A real PWA manifest + offline fallback
