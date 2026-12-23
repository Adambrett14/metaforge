# MetaForge

**Design an AI co-worker, test its instructions, and take the prompt with you.**

[**Try MetaForge**](https://metaforge-two.vercel.app/) · [Start with the LaunchOps demo](https://metaforge-two.vercel.app/intake?sample=launchops)

The demo opens with a sample brief. You can build and test an assistant without an account or API key while the shared daily allowance lasts.

Start with a task like “turn our launch notes into a 48-hour plan.” MetaForge builds a brief, identifies the skills the assistant needs, and produces a system prompt. Try it against messy notes in Test Bench, then export the result as Markdown or JSON.

Built with Next.js, React, TypeScript and Zod. The original project was created for the IBM Bob AI Builders Challenge.

## Try a project

1. Open **Intake** and choose **Load LaunchOps Demo**, **Surprise Me**, or write your own brief.
2. Choose **Continue to Forge**. Review what the assistant should do, which decisions need a human, and which assumptions still need checking.
3. Pick **Pipeline** for a repeatable process or **Persona** for a specific voice. Compile the system prompt.
4. Open **Test Bench** and try this example.

   > We launch Friday. Jamie owns the copy. Pricing still needs approval and nobody has tested checkout. What can we finish in 48 hours? Flag anything without an owner.

5. Check whether the answer keeps the missing owner visible. Export the blueprint and review any included conversation before sharing.

For a walkthrough without model calls, select **MeetingOps preview** in Intake. It uses a fixed example and simulated chat.

## Models and billing

| Selection | Model | Who pays |
| --- | --- | --- |
| Gemma, selected by default | [Gemma 4 31B on Ollama Cloud](https://ollama.com/library/gemma4:31b-cloud) | The site owner’s Ollama account |
| OpenAI, explicit opt-in | [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) | The visitor’s OpenAI API account |
| MeetingOps preview | Prewritten example | No inference charge |

The selection applies to scoping, compilation and chat. Each generation step can make one additional request to correct invalid JSON. A failed request never switches providers. On the direct Ollama Cloud API, the CLI model `gemma4:31b-cloud` is named `gemma4:31b`.

The host key stays on the server. For OpenAI, the browser holds the visitor’s key in memory and sends it to the MetaForge server in an Authorization header with each model request. The server forwards it to OpenAI. Only enter a key on a deployment you trust. Reloading, disconnecting or switching away clears the key. The provider choice, project and transcript use tab storage. The API key field is excluded from storage and exports.

## Run locally

Use Node.js 22 and npm.

```sh
git clone https://github.com/Adambrett14/metaforge.git
cd metaforge
npm ci
```

Copy [the environment template](.env.template) to `.env.local`. Set `OLLAMA_API_KEY` to an [Ollama API key](https://ollama.com/settings/keys) for hosted inference. OpenAI and the preview work without a host key. Leave credentials out of Git and all `NEXT_PUBLIC_` variables.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). The taxonomy is already included. Run `npm run build:taxonomy` only after editing the source data.

## Hosting your own copy

Use a Node.js host that supports Next.js API routes. To deploy a personal demo, [import the repository on Vercel](https://vercel.com/new), use the Next.js preset, and set `OLLAMA_API_KEY` as a production secret. Review the usage controls before sharing the production URL.

| Server setting | Default | Purpose |
| --- | --- | --- |
| `METAFORGE_CALLS_PER_MINUTE` | 12 | Limit bursts across all Gemma routes |
| `METAFORGE_CALLS_PER_DAY` | 100 | Limit Gemma attempts in a UTC day |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` | Empty | Share both limits across instances with an Upstash Redis database |

Each Gemma attempt counts, including corrections and upstream failures. Setting either limit to zero pauses hosted inference. The limits count requests. Token costs vary with request length.

By default, counters are local to a server process and reset on restart. **For a public serverless deployment, configure both Redis settings to enforce one shared allowance.** When connected through Vercel Marketplace, the app automatically recognizes the equivalent `KV_REST_API_URL` and `KV_REST_API_TOKEN` pair. If the configured counter is unavailable, hosted requests pause. The counter receives time windows and counts only. Consider a per-IP firewall rule for the three POST routes so a single person cannot easily exhaust the shared allowance.

## How it works

- **Scoper** ranks 2,553 disciplines locally, sends up to 120 matches to the chosen model, and validates the returned brief.
- **Compiler** loads full entries for the selected disciplines and builds a PIPEFORGE workflow or Lumina persona prompt. Diagnostics show the effective model, selected disciplines and template.
- **Test Bench** sends the compiled instructions and recent turns from the selected provider. Switching providers leaves earlier messages visible without forwarding the previous provider’s chat history.
- **Export** records the compiled model and per-message provider information. The full JSON file includes the original intake, brief and any saved test conversation.

## Verification

```sh
npm test
npm run lint
npm run build
```

Tests use simulated provider responses. They cover account isolation, routing, JSON repair, usage limits, error handling and preview behavior without spending credits.

## Project history

[Original challenge submission](https://github.com/Adambrett14/metaforge/blob/df9cd27a769293d6034b52ee3f1b32ab8c131b5b/README.md) · [IBM Bob development log](docs/bob/BOB_LOG.md) · [Milestone screenshots](docs/bob/screenshots/)

The challenge materials document earlier provider experiments. Current runtime instructions are above.
