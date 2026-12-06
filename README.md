# KNOWITALL™ — Open-Source Developer Starter Kit

**Built to Help. Built to Last.** — DLB Labs

This public repository gives developers a hands-on introduction to reusable **KNOWITALL™ / KIA** concepts. It contains a small, **offline-only** example of task creation, sequential tool steps, explicit write approval and local execution receipts.

> **Scope:** This is a learning starter kit, not the production myAssistant/KNOWITALL app, a hosted KIA service, a live autonomous agent workforce or a copy of DLB Labs' private infrastructure.

## Jump in

Requires **Node.js 20+**. No API keys, paid API calls, database, or account needed.

```bash
git clone https://github.com/sinsir31-oss/KNOWITALL.git
cd KNOWITALL
npm test
npm run demo
```

The demo counts words, pauses for approval, then writes a mock note into local memory and prints a receipt. **It never calls an AI provider or production system.**

## Generate speech with ElevenLabs

The separate speech example sends the text you supply to ElevenLabs v4 and saves an MP3. It requires an internet connection and uses your ElevenLabs account credits.

Install the SDK and make `ELEVENLABS_API_KEY` available in your shell environment before running the example.

```bash
npm install --no-save --package-lock=false @elevenlabs/elevenlabs-js@2.81.0
npm run speak -- "Built to Help. Built to Last." knowitall-speech.mp3
```

The example uses the George voice by default. Set `ELEVENLABS_VOICE_ID` to select a different voice. Run `npm run speak -- --help` for the command syntax.

### Speak completed replies in a product

Use the same [server-side speech module](src/elevenlabs-speech.mjs) in a Node product. Call it after the product checks the user's speech preference, grants access to the completed reply, and reserves any applicable allowance. Pass the server's reply text and an abort signal when the client can cancel playback.

```js
import {generateElevenLabsSpeech} from './src/elevenlabs-speech.mjs';

export async function speakApprovedReply(approvedReplyText, signal) {
  const {audio, contentType} = await generateElevenLabsSpeech({
    text: approvedReplyText,
    signal
  });
  return new Response(audio, {
    headers: {'Content-Type': contentType, 'Cache-Control': 'private, no-store'}
  });
}
```

Products manage their own authentication, per-reply limits, budgets, and user opt-in for sending reply text to ElevenLabs. Keep the SDK and API key on the server. Each call makes one Eleven v4 request. Use the default MP3 for media players or `outputFormat: 'pcm_24000'` for clients that already play 24 kHz PCM. The module also returns `requestId` and `characterCount` when ElevenLabs supplies them. For automatic playback in a browser, enable audio during a user gesture before requesting speech.

## What developers can build on

| Component | Location | What it teaches |
| --- | --- | --- |
| KIA profile utility | [`src/profiles.mjs`](src/profiles.mjs) | Input validation and separating context from authority |
| Task runner | [`src/task-runner.mjs`](src/task-runner.mjs) | Scoped tasks, fixed adapters, approval gates and execution state |
| Runnable demonstration | [`examples/quickstart.mjs`](examples/quickstart.mjs) | End-to-end offline workflow with example receipts |
| Speech provider module | [`src/elevenlabs-speech.mjs`](src/elevenlabs-speech.mjs) | Streaming approved text as audio with ElevenLabs v4 |
| Speech example | [`examples/elevenlabs-speech.mjs`](examples/elevenlabs-speech.mjs) | Converting text to an MP3 with ElevenLabs v4 |
| Automated tests | [`test/`](test/) | Ownership separation, approval enforcement and failures |
| First-project tutorial | [`docs/QUICKSTART.md`](docs/QUICKSTART.md) | Clone, run and extend your first adapter |
| Architecture and limits | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Understand what is simulated versus what requires production systems |

## Starter workflow

```text
Create task -> run read step -> request write approval
                                    |
                                    v
                             developer approves
                                    |
                                    v
                           run mock write -> receipt
```

Receipts in this example describe **local execution only**. They are not signed or independently verified; `costUsd: null` means cost was not measured. Do not rely on demo principals, in-memory state or simulated approvals for real customer operations.

## Build with us

We welcome focused fixes, examples, tests and documentation. See [CONTRIBUTING.md](CONTRIBUTING.md), [public roadmap](docs/ROADMAP.md) and [public release policy](docs/PUBLIC_RELEASE_POLICY.md). Report vulnerabilities privately per [SECURITY.md](SECURITY.md).

## Licensing and identity

Code and documentation in this repository are provided under the [MIT License](LICENSE), unless otherwise stated. The MIT License does not grant trademark rights to KNOWITALL™, myAssistant or DLB Labs branding.

Project website: [knowitall.tech](https://knowitall.tech)
