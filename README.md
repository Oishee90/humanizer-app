<img src="public/favicon.svg" alt="" width="64">

# Plainly

A small React + TypeScript app that drafts emails, cover letters, essays, research papers and paragraphs, then rewrites them in plain, natural English.

**Live app:** https://oishee90.github.io/humanizer-app/

## What it does

- **Write a draft** from your own points. Anything you did not provide is left as a `[bracketed prompt]`; facts and sources are never invented.
- **Humanize** with a free AI model (Llama 3.3 70B) that runs on Cloudflare Workers AI. Visitors need no account, key or download. Every paragraph is checked, and a rewrite that loses a number, quotation, citation or link is thrown away.
- **Pattern score** before and after, with the reasons behind it.
- **Real detector links** that copy your text and open Paperpal, Winston AI or QuillBot.
- **Optional Claude mode** under More options, with your own paid Anthropic API key. The key stays in the browser tab.

## About the score

The percentage is a transparent estimate based on sentences with no specific detail, stock phrases, sentence rhythm, repeated openers and stiff wording. It is not a trained AI detector. Commercial detectors use different methods, disagree with each other and make mistakes, so no tool can guarantee a given result. Follow your school's or employer's rules on AI use.

### What real detectors say

One run each on 31 December 2026. This is a small check, not a benchmark.

| Text | ZeroGPT | QuillBot |
| --- | --- | --- |
| Built-in sample after the local rewrite | 100% AI | 100% AI |
| Same sample rewritten from scratch by Claude Opus (outside the app, same style rules) | 100% AI | 0% AI |
| Same topic with specific details, written by an AI for this test | 100% AI | 0% AI |
| AI essay paragraph rewritten by the app's free AI (Llama 3.3 70B) | 100% AI | 100% AI |
| Opening of Darwin's *Voyage of the Beagle* (human, 1839) | 0% AI | not tested |

The local rewrite changed neither result. The free AI's rewrite did not either. A rewrite by Claude Opus and a version with specific details got past QuillBot but not ZeroGPT. Only the human text passed ZeroGPT.

## Run it locally

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run the unit tests |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |

## Code map

| File | Role |
| --- | --- |
| `src/lib/rules.ts` | Phrase replacements and contractions |
| `src/lib/onlineAi.ts` | Sends paragraphs to the AI service |
| `server/` | The AI service (a Cloudflare Worker) |
| `src/lib/chunks.ts` | Paragraph splitting and fact checks |
| `src/lib/humanize.ts` | Rule-based cleanup |
| `src/lib/review.ts` | Generic-sentence check used by the score |
| `src/lib/score.ts` | The pattern score |
| `src/lib/drafts.ts` | Form fields and draft templates |
| `src/lib/claude.ts` | Optional Claude AI mode |
| `src/App.tsx` | The interface |

Every push to `main` is tested, built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## The AI service

`server/` is a small Cloudflare Worker, so no key is ever in the page. It accepts requests from this site only, limits how fast one visitor can send them, and does not store or log text. Cloudflare's free plan allows 10,000 units of AI use a day, shared by all visitors. When they run out, the app says so and nothing is charged.

```bash
npx wrangler login
npm run deploy:api
```

Put the address it prints in `.env.production` as `VITE_API_URL`.

Built with Llama. Llama 3.3 is licensed under the [Llama 3.3 Community License](https://www.llama.com/llama3_3/license/).
