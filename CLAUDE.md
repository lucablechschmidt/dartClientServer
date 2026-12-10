# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

GitHub repo `lucablechschmidt/dartClientServer` (moved from GitLab, E15): a web port ("Darts Scorer Web", Next.js + SQLite on a
Raspberry Pi) of an earlier iOS dart-scoring app whose Swift source lives in
`Legacy/Dart/` (read-only reference, never edit). The owner wrote the Swift app
and is the end user. Read the docs before touching anything:

- `docs/architecture.md`: stack, network path, data model (§6), security (§10), decisions (§11)
- `docs/project.md`: milestones M0–M12 in execution order, with checklists and DoD (old numbers mapped at the top); tick items off
- `docs/legacy-analysis.md`: the Swift rules, screens and stats the port must match
- `docs/m*-plan.md`: step-by-step plan per milestone (every milestone gets one before code), finished plans move to `docs/archive/`; numbered in execution order: M4 devices → M5 X01 complete → M6 robustness → M7 other modes → M8 statistics → M9 tournaments → M10 achievements → M11 sound, comfort → M12 operations incl. ingress/Caddy check (deliberately last)
- `docs/test-pi.md`: open board acceptance (DoD on the Pi) of milestones whose plans are already archived; tick items off there
- `docs/theme.md`: color tokens (light/dark) from the legacy assets and the layout rules
- `Legacy/Screenshots/`: photos of the Swift app; the web screens are built to match these

Code conventions (layering, game-mode interface, repository injection, reusable
components) are in `architecture.md` §9 and are not optional.

Decisions already made (do not re-open without being asked): storage is per
visit with three dart slots (mirrors `DartThrow`), input is per dart via the
legacy keypad, X01 first and the other three modes later, free games have 2–n
players with placements, tournaments are 1 vs 1, Pi 3 B+ so builds happen only
on the dev machine. Docs in `docs/` and UI texts (`src/i18n/de.ts`) are German; everything else is English, including `README.md`: identifiers, comments, JSDoc, test names, log and error messages, script output, config comments and commit messages.

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) in English, one commit
per coherent change (not per file, not a whole day in one): `type(scope): summary` in the imperative,
lower case, no period, at most ~72 characters, details in the body. Types: `feat`, `fix`, `refactor`,
`test`, `docs`, `style` (formatting only), `perf`, `build`, `ci`, `chore`. Scopes are the area touched,
e.g. `x01`, `cricket`, `elimination`, `splitscore`, `game`, `setup`, `scoreboard`, `server`, `db`,
`auth`, `ui`, `theme`, `smoke`, `architecture`. Breaking changes get `!` and a `BREAKING CHANGE:` footer. `commitlint`
(`commitlint.config.mjs`) checks every message in a `commit-msg` hook, and a `pre-commit` hook runs Prettier
and ESLint on the staged files (`lefthook.yml`, installed by `npm install`; skip once with `LEFTHOOK=0`).

The repository is public (portfolio for job applications). Never commit the Pi's Tailscale
hostname, IP addresses, e-mail addresses or other personal data: use placeholders such as
`https://<pi>.<tailnet>.ts.net`; machine-specific values belong in the untracked `.env`.

Note: `/Users/utrapp/repos/CLAUDE.md` (one directory up) belongs to a different
project, the HCI/Flutter course material. Its rules about labs, personas and
anchor validation do not apply here.

## Build / test

```
npm run dev                      # http://localhost:3000; /dev/theme and /dev/tokens only in dev
npm test                         # Vitest once; projects: domain (node, *.test.ts) and ui (jsdom, *.test.tsx)
npx vitest run src/domain/x01    # one folder or file
npm run format                   # Prettier (printWidth 140, Tailwind class order); format:check in CI
npm run lint                     # ESLint: next presets, typescript-eslint strict + stylistic (type-checked), layering rule,
                                 # Tailwind classes against the theme (better-tailwindcss: known classes, tokens only)
npm run typecheck                # tsc; run `npm run build` first if .next/types is stale
npm run build                    # production build, output: standalone
npm run db:generate              # drizzle-kit migration after editing src/db/schema.ts
npm run test:e2e                 # Playwright tests in e2e/ against the last build (standalone on :3100; BASE_URL/BASIC_AUTH for the container)
./scripts/smoke.sh               # production build + test:e2e, screenshots → docs/screenshots
./scripts/ci.sh                  # everything the CI runs (install, lint, typecheck, test, smoke); .github/workflows/ci.yml only calls this
node scripts/make-icons.mjs      # redraw the PWA icon (dartboard SVG → PNGs in public/icons, src/app/icon.png, apple-icon.png)
./scripts/deploy.sh              # buildx arm64 → ssh pi docker load → compose up (see README), only when asked
```

Stack: Next 16 (App Router, Cache Components on: pages that read SQLite
call `connection()` inside a Suspense boundary, see `src/server/request.ts`),
Tailwind 4 (tokens in `globals.css`, no tailwind.config), Drizzle + better-sqlite3
(pinned to 12, v13 segfaults on Node 22.13 darwin-arm64), react-markdown (server-rendered only: the
rules per mode in `src/domain/<mode>/regeln.md`, see `src/server/rules.ts`), dnd-kit (hold and drag to reorder
players before the first dart, `src/components/darts/sortable.tsx`, lazy-loaded), Vitest, Playwright
(browser tests in `e2e/` since M6, texts from `de`). npm install scripts are gated: `allowScripts` in
package.json lists the approved packages. The machine's `~/.npm` cache has
root-owned files; use `npm install --cache <tmpdir>` until it is chowned.

Routes: `/` game menu (one row to the last games), `/history` (last games, `?mode=`, `?n=` in steps of 25; a game opened there is `/history/match/[id]` and `/history/match/[id]/stats`, carrying the filter so back leads to the list), `/new/[mode]` setup, `/players`, `/account` (own name, password, logout, rows to the
pages below; the same for everyone), `/account/rankings` (per mode), `/account/stats` (own, `?range=`),
`/account/achievements` (own), `/match/[id]/stats` (match page of X01 and SplitScore, its players only), `/admin` (tab "Verwaltung", admins only: invites, players, guests, deleting games and tournaments), `/match/[id]` scoreboard, `/tournaments`,
`/tournaments/new`, `/tournaments/[id]` (M9), `/training` (choose a variant), `/training/checkouts`, `/training/random-player` (setup) and `/training/random-player/play` (M15; nothing is stored on the server, E19: the state is in localStorage, `src/components/training/`), `/login`, `/einladung/[token]` (public). Auth (M3, E10): a player with `password_hash` is a login,
`is_admin` is a column; `requireSession()` in every page and action, `src/proxy.ts` only
checks the cookie. Env: `ADMIN_USER`, `ADMIN_PASSWORD_HASH` (bcrypt, first admin bootstrap),
`APP_URL`, `COOKIE_SECURE=false` for local http. Input rights (E13, M4): `match.input_mode` and
`host_player_id`, pure checks in `src/domain/x01/permissions.ts`, enforced in `match-service.ts`;
live updates via SSE at `/api/match/[id]/events` (`src/server/match-events.ts`). On the Pi there is no reverse proxy since E18: Funnel → app on 127.0.0.1:8080, the rate limit keys on the last `X-Forwarded-For` entry.
Sync (E11, M6): `src/components/darts/use-visit-sync.ts` plays a queue kept in localStorage
(`sync-queue.ts`); commit and undo are safe to send twice (`undoStep`). Shared UI
building blocks (tab bar, screen header, option pills, card lists, icons) live in
`src/components/ui/`; new screens compose those instead of adding one-off classes.

Player names are unique across regular players and guests (case-insensitive).
Guests (E12): `player.guest_until` set = guest, listed 24 h, their matches are deleted daily by
`src/server/guest-cleanup.ts` (started from `instrumentation.ts`) after saving regular players'
field hits to `player_field_hits`. Cancelled matches count nowhere and are deleted 24 h after their start
(`cleanupAbandoned`, same file); a cancelled guest match saves nothing. Statistics (M8): `src/domain/stats/` (pure figures, Elo per mode),
`src/server/stats-service.ts`, charts are own SVG (`Dartboard`, `TrendChart` behind `AverageChart` and the rankings' Elo history), no chart library.
Achievements (M10): `src/domain/achievements/`, `src/server/achievement-service.ts`; computed from the finished
games, only guest-game ones are saved at clean-up (`player_achievement`). 180 sound (M11): `completesMaximum`
(`src/domain/game/maximum.ts`) → `use-maximum-sound.ts`, files in `public/sounds/`; per-device settings (Darstellung,
Ton) share the localStorage store `src/components/ui/local-setting.ts`.

Writes: every service that writes more than once wraps them in `deps.transaction(() => …)`
(synchronous; bcrypt before it). Service tests build deps with `memoryDeps()`; atomicity is
tested against SQLite with `sqliteDeps()` (both in `src/server/testing.ts`).

Layering is enforced by ESLint: `src/domain` (pure) ← `src/db` ← `src/server`
← `src/components` ← `src/app`; `src/i18n` holds every visible text.
Components never import db/server; pages pass server actions as props.

`Legacy/Dart/` cannot be built here: Swift sources only, no `.xcodeproj`, no
`Package.swift`, depends on `OrderedCollections` and on sound/color assets that
are not in the repo.

## Architecture of the legacy Swift app

**Domain model** (`Legacy/Dart/Classes/GeneralClasses/`)
- `SingleDartsScore` = one dart (field 0–20/bull, `ScoreType` normal/double/
  triple/overthrown/unset, precomputed `totalScoreOfDart`).
- `DartThrow` = one visit of up to three darts, backed by `FixedSizeArray`
  (max 3). A visit can be marked `faulty` (bust): the remaining slots are
  filled with `.overthrown` darts so undo can pop the whole bust at once.
- `Game` (`ObservableObject`) is the base class: players, per-player score
  dictionary, per-player visit history, current player, current visit, undo
  (`removeDartThrow` walks back across the player switch), averages, and the
  "180" sound. Base `Game` *adds* points; subclasses override `addDart` /
  `addDartThrow` / `switchPlayers` to change the rules.
- `Player` is the only SwiftData `@Model` (persisted); everything else is
  in-memory per game. Equality/hash use object identity, not `playerId`.

**Game variants**, each a `Game` subclass in its own folder under `Classes/`:
- `ClassicGame` (x01): subtracts points, enforces `GameType` in/out
  constraints (single/double/triple in and out) via `isValidDartScore`, busts
  the visit on an invalid dart, tracks `Leg`s, and `Checkouts.swift` is a
  lookup table of finishing combinations.
- `CricketGame`: `Field` objects per cricket number tracking hits/closed state.
- `EliminationGame`: scores count *up* toward `finishPoints` with an out
  constraint; overshooting busts the dart, and landing exactly on another
  player's score resets that player to 0 (tracked in `Elimination`).
- `SplitScoreGame`: everyone starts at 40; each round targets the next field
  in `fieldToHit` (15, 16, any double, 17, 18, any triple, 19, 20, bull). A
  hit adds the visit's points, a miss halves the score (`recalculateScores`
  rebuilds the score from history, which is how undo works here).

Each variant also has a `createDummy…Game()` helper used by SwiftUI previews.

**View layer** (`Legacy/Dart/Views/`), one folder per variant, each following
the same four-file pattern:
- `…ManagerView` owns the `GameViewStates` state machine (gameSetUp →
  gameInProgress → gameVictory/gameEnded), builds the game object and injects
  it via `.environmentObject`.
- `…SetUpView` (player selection, options), `…InProgressView`, `…VictoryView`,
  wrapped by `…GameView`.
- `NewGameView` switches between variants using the `GameViews` enum;
  `HomeView` is the app root (tabs: New Game, Players). `RootView`,
  `ContentView`, `Item`, `TestingView`, `TextTestView` and `CustomTabBar` are
  Xcode-template or experimental leftovers that the app does not navigate to.
- Shared in-game widgets live in `Views/GeneralViews/GameInProgress/`
  (`ScoreInputView` with the `InputButtons` enum for the keypad, player detail
  panels, leg victory). Game-specific logic should stay in the model classes,
  not in these views.
