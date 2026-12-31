# AGENTS.md

Guidance for AI agents working in this repository.

## Project overview

Shoply is a mock e-commerce site for a fictional brand, built as a learning and
portfolio project. The developer is a frontend (Angular) engineer learning backend
development through it, so explaining _why_ matters as much as producing code.

Design documents live in `docs/` (written in Traditional Chinese). Read the relevant
one before designing or implementing anything:

- `docs/plan.md`: scope, roadmap, current stage
- `docs/data-model.md`: MongoDB collections and modeling decisions
- `docs/api.md`: endpoints, pagination and error formats
- `docs/decisions/`: architecture decision records (ADRs)

## How agents work here

The human in this repo is referred to as "the developer".

- **Teaching mode is the default.** The developer writes the code. Explain concepts
  and trade-offs, and review the developer's code. Do not edit files unless asked.
- **When the developer asks you to write code:**
  1. Propose first: list the files you will add or change, what changes in each and
     why, and how the result will be verified.
  2. Keep each step to one small topic. If a request is larger, split it into steps.
  3. Wait for the developer to reply "ok go" before editing. If the developer asks
     for changes to the plan, revise it and confirm again.
  4. When done, report what changed and the verification results.
- **The developer commits by default.** Commit only when the developer asks you to.
- **`main` only changes through pull requests** that pass the `Test` check. When the developer
  has asked for the work, you may push its branch, open the pull request and fix failing checks.
  Never push to `main`.
- **Merge only when the developer says exactly 「合併到 main」**, for the pull request at hand.
  Merging deploys to the live site, so nothing else counts: not "ok go", "done" or "looks good",
  and not an earlier merge. Do not turn on auto-merge either.
- **This repository is public.** Never write passwords, connection strings with credentials,
  database addresses or user names, IP addresses or personal data into any file or commit.

## Commands

Run everything from the repository root. Start agents from the root too:
`.mcp.json` uses paths relative to it.

### First-time setup

1. Copy `.env.example` → `.env` and `apps/api/.env.example` → `apps/api/.env`,
   then replace the password placeholder with the same password in both.
   Only the developer edits `.env` files; agents never create them or write
   credentials anywhere else.
2. `docker compose up -d` to start MongoDB.
3. `npm install` (also builds `shared-types`).

### Everyday commands

| Command                                       | Purpose                                                                                  |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `npm install`                                 | Install all workspaces; also builds `shared-types` (postinstall)                         |
| `npm run dev:web`                             | Angular dev server at http://localhost:4200; `/api` requests are proxied to the API      |
| `npm run dev:web:en`                          | The same in English, at http://localhost:4201 (one language per dev server)              |
| `npm run preview`                             | Build the site and serve both languages at http://localhost:4300 (needs the API running) |
| `npm run i18n`                                | Extract the UI text to `apps/web/src/locale/messages.json`                               |
| `npm run dev:api`                             | NestJS in watch mode at http://localhost:3000/api                                        |
| `npm run dev:types`                           | Rebuild `shared-types` on save                                                           |
| `npm run build:types`                         | Build `shared-types` once                                                                |
| `npm test -w api`                             | API unit tests                                                                           |
| `npm run test:e2e -w api`                     | API e2e tests (needs MongoDB running and `apps/api/.env`)                                |
| `npm test -w web`                             | Web unit tests                                                                           |
| `npm run lint`                                | ESLint for the whole repo                                                                |
| `npm run lint:fix`                            | ESLint with auto-fix                                                                     |
| `npm run format`                              | Prettier: format the whole repo                                                          |
| `npm run format:check`                        | Prettier: check only, no changes                                                         |
| `docker compose up -d`                        | Start local MongoDB (data persists in a Docker volume)                                   |
| `docker compose stop`                         | Stop MongoDB, keeping the container and data                                             |
| `docker compose ps`                           | Check whether MongoDB is running                                                         |
| `docker compose --profile api up --build api` | Build the API image and run it at http://localhost:8080/api, as in production            |

`-w <name>` runs a script in one workspace. To add a dependency, run
`npm install <pkg> -w <workspace>` from the root. Never run `npm install` inside a
workspace folder: it creates a second lockfile.

## Repository structure

```
apps/web/               Angular 22 frontend
apps/api/               NestJS 12 backend (see apps/api/AGENTS.md)
packages/shared-types/  API contract shared by web and api
docs/                   Plan, data model, API spec, ADRs; tutorial/ has notes on how each step was built
```

- **`shared-types` holds the API contract only**: the shapes that cross HTTP. No
  database documents, and no imports from Angular or NestJS. After changing it,
  rebuild it (`build:types`). Its `dist/` is not committed.
- **Database documents live in `apps/api`.** Map them explicitly to the shared
  types. Do not make an API type extend a database type: internal fields would leak
  into the API.
- Keep tools used by several workspaces (e.g. Vitest) on the same version.
- Import boundaries are enforced by ESLint (`no-restricted-imports` in
  `eslint.config.mjs`): shared-types depends on nothing, and the apps reach each
  other only through `@shoply/shared-types`.

## Frontend structure and state (`apps/web`)

```
src/app/
  core/          App-wide pieces used once (e.g. layout/header, title strategy, HTTP interceptors)
  data-access/   HTTP API classes, one per backend module; they hold no state
  features/      Pages, one folder per feature (e.g. product-detail/)
  stores/        App-wide stores: data shared by several pages
  shared/ui/     Reusable presentational components (e.g. icons)
  shared/pipes/  Pipes used by several features (e.g. price)
  shared/directives/  Attribute directives used by several features (e.g. near-viewport)
```

Dependencies point one way: components → stores → data-access. `data-access` never
imports stores or components.

- **Every store is an `@ngrx/signals` `signalStore`.** Do not write stores as plain
  services.
- **Choose the scope by who owns the state:**
  - Data shared across pages: `{ providedIn: 'root' }`, in `stores/`
    (e.g. `CategoriesStore`).
  - UI state of one page or component: a store listed in that component's
    `providers`, kept next to the component (e.g.
    `core/layout/header/category-menu.store.ts`). It is created and destroyed with
    the component.
- **Whenever a page or component needs state, weigh moving it into a store** to
  separate the template from the state logic, and present the pros and cons to the
  developer before deciding. A single simple flag can stay a signal in the
  component; rules such as delays, cancellation or several triggers usually belong
  in a store.
- **Shared UI: compare the options first.** Before writing a shared component, compare an
  element-selector component (`<app-badge>`), an attribute-selector component
  (`<button appButton>`) and an attribute directive, and present the pros and cons to the
  developer. When a native element fits (button, a, input, select), keep it, to preserve its
  semantics, keyboard behaviour and accessibility.
- **Stores never touch the DOM** (`ElementRef`, `document`). Components handle DOM
  events and DOM lookups, then call store methods.
- Members starting with `_` are private to a `signalStore`.
- Call `inject()` only in an injection context, such as the factory of `withProps`
  or `withMethods`. Never call it inside a resource `stream`/`loader` or another
  callback: it fails at runtime, and a resource swallows the error silently.
  ESLint flags `inject()` inside a resource's `stream`, `loader` or `params`.
- Reading a resource's `value()` throws while it is in the error state. Check
  `hasValue()` first.

### UI text and translations

Two languages, built with `@angular/localize`: Traditional Chinese (the source) at `/` and
English at `/en/`. See `docs/decisions/0016-multi-language-support.md`.

- Every piece of text a user can see or hear is marked, with an ID of its own:
  `i18n="@@header.cart"`, `i18n-aria-label="@@header.cart"`, or `` $localize`:@@route.home:首頁` ``
  in TypeScript. IDs are `scope.name`; text used in several places goes under `common`.
- Translate whole sentences with their values inside. Never join translated pieces: the word
  order differs between languages.
- After adding or changing text, run `npm run i18n` and update `messages.en.json` as well. A
  missing translation fails the build, but changed Chinese text does not.
- ESLint reports text and attributes without a mark, and `messages.spec.ts` compares the two
  message files (same IDs and placeholders).
- An ICU plural must be the only content of the marked element, with the whole sentence in
  each branch. Otherwise it becomes a second message without an ID.
- Prices go through the `price` pipe, other numbers and dates through Angular's own pipes, so
  both languages format them correctly.
- Unit tests run on the source text, so they check Traditional Chinese.

### Frontend tests

- Wait for a resource with `await TestBed.inject(ApplicationRef).whenStable()`.
  `TestBed.tick()` alone is not enough: the resource receives its result through a
  Promise, a microtask later.
- Logic with delays: use `vi.useFakeTimers()` and `vi.advanceTimersByTime()`. Import
  the delay from the source (e.g. `HOVER_DELAY_MS`) instead of repeating the number.
  Test both sides of a boundary (one millisecond before, then at the delay), and
  check that a cancelled action still has not happened later.
- Passing a signal or observable to an `rxMethod` must happen in an injection context
  (components do it in their constructor). In tests, wrap the call in
  `TestBed.runInInjectionContext()`; otherwise NgRx warns, and future versions throw.
- HTTP: `provideHttpClient()` + `provideHttpClientTesting()`, answer requests with
  `HttpTestingController`, and call `verify()` in `afterEach`.
- Component tests check what users and assistive technology see (text, ARIA
  attributes, focus) rather than internal signals, and fire real DOM events.
- When a component test is about the component itself, replace the stores it reads
  with fakes (`{ provide: SomeStore, useValue: ... }`). Store behaviour belongs in the
  store's own tests.
- Keep a fake store's values consistent with each other, as the real store would have
  them (e.g. `CategoriesStore.tree()` is empty while `loadState()` is `'loading'`). A
  combination the real store cannot produce makes the test fail, or pass, for nothing.
- `TestBed.overrideComponent()` and `configureTestingModule()` must come before any
  `TestBed.inject()`: injecting sets up the test module, and it cannot change after that.
- `src/test-setup.ts` (angular.json → test → `setupFiles`) fills in what jsdom lacks:
  `<dialog>`'s `showModal()` and `close()`. Focus trapping, the backdrop and inert page
  content are not modelled there; check those in a real browser.

## API and data conventions

These are decided. Changing one requires updating the docs and an ADR.

- Responses use `id`, never MongoDB's `_id`. The backend converts at its boundary;
  the frontend never does.
- Errors always use `ErrorResponse` (`statusCode`, `code`, `message`, `details`,
  `requestId`). Paginated lists use `Page<T>`.
- Dates in API types are ISO strings, not `Date`.
- Product and category text is stored in every language as `LocalizedText`; the API returns
  one language as plain strings. In the seeds, write `text('曜石黑', 'Obsidian Black')`.
- Variant `options` keys are English (`color`, `capacity`) and never translated; values are
  display text.
- A SKU is globally unique and stable. Never derive it from display labels.
- The cart is identified by an httpOnly cookie. Never put the cart id in a URL, a
  request body or a response.
- Cart amounts always use the product's current price. `priceWhenAdded` is for
  showing price-change notices only, never for totals.
- Before implementing an endpoint, check `docs/api.md`. If the implementation has to
  differ, update the doc and the related ADR in the same change.

## Language

- Documentation: Traditional Chinese.
- Code and commit messages: English.
- User-facing text: Traditional Chinese and English. UI copy is written in Traditional Chinese
  and translated in `messages.en.json`.
- Comments: Chinese or English, whichever is clearer to the developer.

## Definition of done

- Tests and build pass for every workspace the change touches.
- If `shared-types` changed, it builds and both apps still compile against it.
- Docs are updated when a design decision changed.
- `npm run lint` and `npm run format:check` pass.
- A pre-commit hook (husky + lint-staged) runs ESLint and Prettier on staged files.
  Never bypass it with `--no-verify`.

## Commits

Conventional Commits, one topic per commit. Common scopes: `web`, `api`,
`shared-types`, `docs`.
