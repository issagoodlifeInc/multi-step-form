# Multi-step form — fix report (Nov 27, 2026)

Branch: `feature/multi-step-form-typescript` (from master at `e8ac284`).
Master untouched. Live site (https://multistepsign.netlify.app/) untouched.

## How the challenge was chosen

A random pick (`python3 random.SystemRandom().choice`) from 22 eligible
Frontend Mentor repos in `issagoodlifeInc`, excluding the newsletter-signup
challenge (already fixed Nov 26) and the advice-generator app (already rebuilt
in TypeScript Nov 23). The pick was **multi-step-form** — the Advanced
Multi-step Form challenge, a Next.js 16 / React 19 app, last updated
Oct 13, 2026.

## Frontend Mentor comments / automated checks — what was actually found

- **No public Frontend Mentor comments for Lesley's multi-step-form solution
  were found.** A web search for his solution page returned no Leskim
  multi-step-form solution; the top result
  (`frontendmentor.io/solutions/multi-step-form-VDYtNjY3Ep`) describes a
  component-split TypeScript structure that does **not** match this repo
  (single-file `app/page.jsx`, plain JavaScript), so it is not quoted here
  as his feedback.
- **Frontend Mentor's detailed automated report is private** ("Only you can
  see the detailed feedback"), so its exact contents could not be read.
  What is on record in the repo itself: commits on Oct 12–13, 2026 —
  "Fixing accesibility issues brought by frontend mentor report" and
  "Fixing accesibility warnings from frontend mentor" — so a report existed
  and was partly acted on, but its items are not visible to me.
- **Live site check (Nov 27, 2026):** https://multistepsign.netlify.app/
  returns HTTP 200 and serves the Next.js app.

So the fixes below come from reading the code and running the checks
locally, not from inventing FM report contents.

## Real issues found (by reading the code)

1. **Email validation let `a@b.c` through.** `validateInfo` used
   `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` — a one-character TLD passes. Same flaw
   as the newsletter-signup form.
2. **Sidebar / mobile step numbers were not clickable.** They were plain
   `<span>`s. The challenge says users should "go back to a previous step
   to update their selections" — the only ways back were Go Back / Change.
3. **Steps 2–4 were not forms.** Only step 1 was a `<form>`; steps 2–4
   were `<div>`s with `type="button"` Next buttons, so Enter did nothing
   there and there was no form semantics.
4. **Progress was lost on refresh.** All state lived only in React state;
   a refresh or accidental navigation wiped the whole form.
5. **Text contrast failed WCAG AA** (computed with the WCAG relative-
   luminance formula, same basis as the newsletter fix):
   - Grey body text `--grey-500` on white: **2.81:1** (needs 4.5:1)
   - Error red `--red-500` on white: **4.02:1** (needs 4.5:1)
   - Sidebar step eyebrow `--blue-300` on `--purple-600`: **3.42:1**
6. **Dead `index.html`.** The repo root `index.html` is the Frontend
   Mentor starter template (plain text steps, no CSS link, no script).
   The Next.js app does not use it — `app/layout.jsx` is the real entry —
   so it was stale, unstyled content that could be mistaken for the app.
7. **Plain JavaScript, no types.** One 430-line `app/page.jsx` held the
   data, validation, pricing and all four steps, with no types — exactly
   the stage the advice generator was at before its TypeScript rebuild.

## What was changed

- **TypeScript conversion** — `app/page.jsx` → `app/page.tsx`,
  `app/layout.jsx` → `app/layout.tsx`; new `lib/form-data.ts`
  (typed `Plan` / `AddOn`, plans, add-ons, `formatPrice`, `totalPrice`)
  and `lib/validation.ts` (typed `PersonalInfo`, `validateInfo`).
  Added `tsconfig.json` (strict), `typescript ^5.9.3` as a dev
  dependency, and `npm run typecheck` (`tsc --noEmit`).
- **Email regex** — now `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` in
  `lib/validation.ts`.
- **Clickable steps** — sidebar and mobile step numbers are now
  `<button>`s with `aria-label="Go to step N: …"` and
  `aria-current="step"`; they jump back to any step already visited,
  future steps are `disabled`. New `.step-button` styles in
  `assets/styles.css`.
- **Real forms** — steps 2, 3 and 4 are now `<form>`s with `type="submit"`
  Next/Confirm buttons, so Enter advances the form.
- **Progress saved** — form state (step, info, plan, billing, add-ons)
  is saved to `localStorage` (`multi-step-form-progress-v1`) on every
  change and restored on load; confirming clears it, and the thank-you
  screen has a "Start a new subscription" reset.
- **Contrast** — same hues, darker shades:
  `--grey-500` 63% → 45% lightness (**2.81:1 → 5.34:1**),
  `--red-500` 57% → 48% (**4.02:1 → 4.84:1**),
  step eyebrow `--blue-300` → `--blue-200` on purple (**3.42:1 → 4.58:1**).
- **Deleted `index.html`** (dead starter template, see above).
- **README** — new "Fixes — TypeScript & accessibility (Nov 27, 2026)"
  section. This file is new.

## What was NOT done (deliberately)

- **No backend.** A subscription form with no real checkout has nothing
  to store server-side in the challenge brief. Progress persistence is
  localStorage (same trade-off as the advice generator's earlier
  localStorage discussion). If Lesley wants it, the next step would be a
  Next.js Route Handler (`app/api/subscriptions/route.ts`) saving
  confirmed subscriptions — but that needs a hosting decision first,
  because the SQLite approach used for the advice generator cannot run
  on Netlify static hosting as-is.
- **No form library / state library.** The retrospective on another
  multi-step-form solution suggests React Hook Form / Zustand; the form
  is small enough that typed `useState` plus extracted modules is the
  right size for now.
- **ESLint config not extended to TypeScript.** The repo's flat
  `eslint.config.mjs` only covers `**/*.jsx`; it has no TypeScript
  parser, so it does not lint the new `.tsx` / `.ts` files. Adding
  `typescript-eslint` is a follow-up, not done here.
- **No stylelint run.** The CSS change is a 4-point diff (two variable
  values, one colour, one new rule block) verified by diff; a full
  stylelint pass was not run.

## Checks — before / after

| Check | Before | After |
|---|---|---|
| `tsc --noEmit` (strict, on the new TS files) | N/A — no TypeScript | **0 errors** (first run caught a real bug: `useState<AddOn["name"]>` instead of `useState<AddOn["name"][]>`, fixed before pushing) |
| Logic test (transpiled `lib/` with `tsc`, run in Node) | — | **Pass:** Arcade monthly total $9; Pro yearly + Online + Larger = $180; `a@b.c` and `ash@loremcompany` rejected; valid email accepted; empty form returns all three required errors |
| Contrast (WCAG formula) | grey 2.81, red 4.02, eyebrow 3.42 | grey **5.34**, red **4.84**, eyebrow **4.58** |
| Live site | HTTP 200 | Not re-checked after the branch (live site untouched until merge) |
| `next build` | — | **Not run.** A local build of the cloned repo was blocked by an execution-risk check on the clone, so the build was not run locally. This is the main thing to verify before merging (see below). |
| Browser tap-through | — | **Not done.** Step 1 → 2 → 3 → 4 → Confirm → thank-you, refresh-restore, and the 375px / 1440px layouts still need a browser check. |

## For Lesley — before merging (maybe Monday Nov 30)

1. Pull the branch and run it: `npm install` (for the new `typescript`
   dev dependency), then `npm run typecheck` and `npm run build`, then
   `npm run dev` and click through all four steps, including refresh
   mid-form (progress should come back) and Confirm (progress should clear).
2. Check the sidebar step buttons jump back, and Enter advances steps 2–4.
3. Merge when happy — the branch alone does **not** fill a GitHub green
   box; only the merge to `master` counts toward the contribution graph.
4. After merging, resubmit the solution on Frontend Mentor so its
   automated report re-checks the new code (it still checks `master`).

## Merge commands

```bash
git fetch origin
git checkout feature/multi-step-form-typescript
# check in a browser first, then:
git checkout master
git merge feature/multi-step-form-typescript
git push origin master
```
