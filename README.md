# Commentator

An active listener that feeds insightful comments and questions in relation to the ongoing conversation in real time.

A mobile app that listens to a live conversation, transcribes it, and uses Claude to surface short, glanceable prompts the user could say or ask in the next ten seconds.

## Status

This is a personal-tool, iOS-first scaffold. End-to-end signal:

```
iPhone mic → custom Expo PCM module (16 kHz / mono / linear16)
           → Deepgram Nova-3 streaming (cloud) OR Apple SFSpeechRecognizer (local)
           → Cloudflare Worker + Durable Object (rolling transcript, debounced Claude calls,
                                                 prompt caching, SSE fan-out)
           → Claude Sonnet 4.6 (structured suggestions: question | comment | fact)
           → SSE → Card stack on the phone (swipe-right "used", swipe-left dismiss)
```

## Layout

```
app/                 Expo Router screens (listening, consent, settings)
src/
  audio/             Recorder + permissions + LocalSTT bridge
  stt/               DeepgramClient, transcript buffer
  suggestions/       SSE consumer hook, Worker client, types
  components/        Card stack, suggestion card, live transcript, recording indicator
  state/             Zustand session store
  privacy/           Transcript retention manager
  theme/             Design tokens
modules/
  expo-pcm-audio/    Custom Expo native module: AVAudioEngine → 16 kHz PCM frames
workers/
  src/               Cloudflare Worker: STT token route, SessionDO, Claude prompt builder
```

## Setup

Prereqs: Node 20+, Xcode (for iOS builds), an Anthropic API key, a Deepgram API key, Wrangler.

### App

```bash
npm install
npx expo prebuild --platform ios
npx expo run:ios   # on a real device — Expo Go can't load the custom PCM module
```

Set the worker base URL before building:

```bash
export EXPO_PUBLIC_WORKER_URL="https://commentator-worker.<your-subdomain>.workers.dev"
```

### Worker

```bash
cd workers
npm install
wrangler secret put DEEPGRAM_API_KEY
wrangler secret put ANTHROPIC_API_KEY
wrangler deploy
```

Local dev: `npm run worker:dev` (from repo root) starts wrangler on `:8787`. The default `EXPO_PUBLIC_WORKER_URL` falls back to that when unset.

## Verification milestones

1. **Audio capture** — `npx expo run:ios`, tap record, console logs ~10 PCM frames/sec with non-zero RMS.
2. **STT** — Deepgram captions appear within ~1 s of speaking; flip Settings → captions still appear via on-device speech.
3. **Claude** — `wrangler tail` shows calls firing on speech triggers; `cache_read_input_tokens` climbs after the first call.
4. **Card UX** — Hold the phone at conversation distance; cards age out after 25 s, swipe right marks "used", swipe left dismisses.
5. **Privacy** — Consent flow blocks recording until accepted; Local Mode + airplane mode = transcript still works, suggestions correctly disabled.

## Privacy posture

- Cloud is the default for transcription quality. Audio bytes go directly from the phone to Deepgram (the Worker mints a short-lived token; audio never sits on our backend).
- Local Mode swaps to Apple's on-device recognizer and disables Claude entirely.
- Transcripts default to memory-only. Disk retention is opt-in in Settings.
- Consent must be re-acknowledged on first launch.

## What's not built yet

- Android (deferred)
- Multi-user accounts, billing
- SFSpeechRecognizer native bridge (JS surface stubbed in `src/audio/LocalSTT.ts`)
- Persistent transcript browser
- Voice output (suggestions read into an earpiece)
