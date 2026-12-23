# DigiAssess – Blueprint module

A working prototype of the Blueprint design (Figma page "01 · FINAL – Blueprint flow"), built with Next.js, React and TypeScript.

- **Course coordinator:** make a blueprint, set up questions, map topics and CLOs, review, publish, edit, archive, see where it is used.
- **Assessment author:** make a paper from a blueprint by writing, picking from the question bank or using HEBA.ai, compare it with the blueprint, check it and schedule it. Switch role from the account menu.

- **Set up by voice:** talk (or type) with HEBA.ai and it fills in the whole blueprint, step by step. Open it from Home, or from Create Blueprint.
- **Tips:** each page explains itself once. Show them again from the account menu or "Show tips".

## Run it

```bash
npm install
npm run dev
```

`npm test` runs the logic tests. `npm run typecheck` checks types. `npm run build` writes the static site to `out/`.

## Hosting

The app is a static site. Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and deploys to GitHub Pages. Pages must be on: Settings → Pages → Source → GitHub Actions.

## No backend

There is no server, login or database. Work is saved in each visitor's own browser, so two people do not see each other's changes. "Reset sample data" in the account menu brings the samples back.

A real product would need sign-in, a database and API for shared blueprints and papers, the real question bank, and an AI service for HEBA.ai. State goes through `src/lib/store.ts`, which is the place to connect an API.

## What is simulated

- HEBA.ai uses sample questions and templates. No AI is called.
- Set up by voice follows rules in `src/lib/assistant.ts`. Speech uses the browser's own tools (Chrome, Edge and Safari), and some browsers send the sound to their own speech service. Typing works in every browser.
- Courses, people, usage counts and the question bank are sample data.
- The scheduling page was not in the design, so it is a simple form.
- Adding images to questions is not included.
