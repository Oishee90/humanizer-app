# Humanizer

A small React + TypeScript app that drafts emails, cover letters, essays, research papers and paragraphs, then rewrites them in plain, natural English.

**Live app:** https://devauni.github.io/humanizer-app/

## What it does

- **Write a draft** from your own points. Anything you did not provide is left as a `[bracketed prompt]`; facts and sources are never invented.
- **Humanize** a draft or pasted text: removes stock phrases, simplifies wordy language, adds contractions where the tone allows and varies sentence length. Quotations, links and citations are left untouched.
- **Pattern score** before and after, with the reasons behind it.
- **Real detector links** that copy your text and open GPTZero, ZeroGPT or QuillBot.
- **Optional Claude AI mode** with your own Anthropic API key, for deeper rewrites. The key stays in the browser tab.

## About the score

The percentage is a transparent estimate based on stock phrases, sentence rhythm, repeated openers and stiff wording. It is not a trained AI detector. Commercial detectors use different methods, disagree with each other and make mistakes, so no tool can guarantee a given result. Follow your school's or employer's rules on AI use.

**Measured on 31 December 2026:** the app's built-in sample dropped from 74% to 16% on the pattern score after rewriting, but ZeroGPT and QuillBot both still rated the rewritten text 100% AI. Swapping words and sentence shapes does not hide generic content. Specific details in your own words matter far more.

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
| `src/lib/score.ts` | The pattern score |
| `src/lib/drafts.ts` | Form fields and draft templates |
| `src/lib/claude.ts` | Optional Claude AI mode |
| `src/App.tsx` | The interface |

Every push to `main` is tested, built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.
