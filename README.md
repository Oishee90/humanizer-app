# Humanizer

A small React + TypeScript app that drafts emails, cover letters, essays, research papers and paragraphs, then rewrites them in plain, natural English.

**Live app:** https://devauni.github.io/humanizer-app/

## What it does

- **Write a draft** from your own points. Anything you did not provide is left as a `[bracketed prompt]`; facts and sources are never invented.
- **Humanize** a draft or pasted text: removes stock phrases, simplifies wordy language, adds contractions where the tone allows and varies sentence length. Quotations, links and citations are left untouched.
- **Make it yours**: finds sentences that could be in anyone's text and asks a question about each. Your answer goes in exactly as you type it.
- **Pattern score** before and after, with the reasons behind it.
- **Real detector links** that copy your text and open GPTZero, ZeroGPT or QuillBot.
- **Optional Claude AI mode** with your own Anthropic API key, for deeper rewrites that use your own details and follow a sample of your writing. The key stays in the browser tab.

## About the score

The percentage is a transparent estimate based on sentences with no specific detail, stock phrases, sentence rhythm, repeated openers and stiff wording. It is not a trained AI detector. Commercial detectors use different methods, disagree with each other and make mistakes, so no tool can guarantee a given result. Follow your school's or employer's rules on AI use.

### What real detectors say

One run each on 31 December 2026. This is a small check, not a benchmark.

| Text | ZeroGPT | QuillBot |
| --- | --- | --- |
| Built-in sample after the local rewrite | 100% AI | 100% AI |
| Same topic with specific details, written by an AI for this test | 100% AI | 0% AI |
| Opening of Darwin's *Voyage of the Beagle* (human, 1839) | 0% AI | not tested |

Rewording alone changed nothing. Specific details changed QuillBot's result but not ZeroGPT's, which still recognised AI-written sentences. That is why the app asks you to write the replacement sentences yourself.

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
| `src/lib/humanize.ts` | The rewriting engine |
| `src/lib/review.ts` | Generic-sentence finder and questions |
| `src/lib/score.ts` | The pattern score |
| `src/lib/drafts.ts` | Form fields and draft templates |
| `src/lib/claude.ts` | Optional Claude AI mode |
| `src/App.tsx` | The interface |

Every push to `main` is tested, built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.
