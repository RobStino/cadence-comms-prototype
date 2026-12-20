# Cadence — internal comms UX prototype

Client-only SvelteKit 2 + Svelte 5 (runes) + Tailwind v4 prototype. No backend; all state is seeded mock data held in reactive stores.

```bash
npm install
npm run dev          # http://localhost:5173
npm run check
npm run build        # static site in build/ (404.html SPA fallback + index.html)
BASE_PATH=/cadence-comms-prototype npm run build   # GitHub Pages
```

## Layout

- `src/lib/types.ts` — domain types (Employee, Audience, Message, blocks, tiers, moments…)
- `src/lib/data/` — pure data and logic
  - `employees.ts` — seeded 652-person Northstar Labs directory + hierarchy helpers
  - `audience-engine.ts` — AND/OR/NOT rule evaluation (three-valued for missing HRIS data), combined audiences, suppression, channel reachability
  - `audiences.ts` — the 9 pre-built approved audiences
  - `messages.ts` — messages, company moments and placeholders (Dec 2026 – Jan 2027)
  - `comms-logic.ts` — recurrence expansion, confirmation tiers, collision/fatigue, holiday & working-hours checks, at-risk detection
  - `meta.ts` — shared labels/colours (status, tiers, formats, moments)
  - `clock.ts` — fixed "today" (Sun Dec 20, 2026, 10:30 ET) so the seed data always looks current
- `src/lib/stores/` — `audiences.svelte.ts`, `comms.svelte.ts`, `ui.svelte.ts`
- `src/lib/components/ui/` — shadcn-style primitives (bits-ui based)
- `src/lib/components/shell/` — sidebar, mobile drawer, toaster

## Conventions

- Internal links: always prefix with `base` from `$app/paths`.
- Naive datetimes (`YYYY-MM-DDTHH:mm`) are HQ time (America/New_York). Use helpers in `data/dates.ts`, not `new Date(string)`.
- Svelte 5.57+ deprecates `{@const}`: use `{const x = $derived(...)}` declaration tags.
- Keyboard: `N` new message, `[` toggle sidebar.
