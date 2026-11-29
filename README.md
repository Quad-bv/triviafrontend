# Trivia Frontend

A Vue 3 single-page quiz app built for the [Quad Solutions assignment](https://www.quad.team/assignment). It shows trivia questions from the companion backend, `triviaquestionservice`, checks each answer against the backend and shows a score at the end.

The backend gets its questions from the [Open Trivia Database](https://opentdb.com/) and never sends the correct answer to the browser. It sends a signed `verificationToken` per question instead, and this app sends the selected answer and that token to `/checkanswers`.

## Features

- Choose the number of questions (1 to 50), difficulty and question type (multiple choice or true/false).
- One question at a time with a progress bar and a progress circle.
- Immediate feedback after answering: the selected answer turns green or red, and a wrong answer also shows the correct one.
- Results screen with the score and a "Play again" button.
- Error messages when the backend cannot be reached or a check fails.

## Tech Stack

| Area | Choice |
|---|---|
| Framework | Vue 3 (Composition API, `<script setup>`), TypeScript, Vite |
| UI | Vuetify 4, Tailwind CSS |
| State | Pinia |
| Unit / component tests | Vitest, Vue Test Utils (jsdom) |
| End-to-end tests | Playwright |
| Quality | ESLint (`eslint-config-vuetify`), `vue-tsc` type-check |
| Delivery | Docker (multi-stage, nginx), GitHub Actions |

## Getting Started

**Requirements:** Node.js 22.12 or newer and a running backend (default `http://localhost:8080/api/v1`).

```bash
npm install
npm run dev        # http://localhost:3000
```

Start the backend first (see its README). Its default CORS setting allows any `http://localhost:*` origin, so the dev server and the Docker image can both talk to it.

### Environment Variables

Vite reads `.env.development` for `npm run dev` and `.env.production` for `npm run build` (including the Docker build). Only variables starting with `VITE_` reach the browser, so **never put secrets here**: the values end up in the public JavaScript bundle.

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080` | Base URL of the backend, without a trailing slash. Must be reachable from the **user's browser**. |
| `VITE_API_PATH` | `/api/v1` | API path prefix of the backend. |

`.env.example` documents these variables. These values are fixed at build time, so changing them means rebuilding.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server on port 3000. |
| `npm run build` | Type-check and build for production. |
| `npm run preview` | Serve the production build locally. |
| `npm test` | Run the Vitest suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run test:e2e` | Run the Playwright tests (see below). |
| `npm run test:e2e:ui` | Open Playwright's interactive UI. |
| `npm run test:e2e:report` | Open the last Playwright report. |
| `npm run lint` / `lint:fix` | Check / fix code style with ESLint. |
| `npm run type-check` | Run `vue-tsc`. |

## Docker

```bash
docker compose up --build        # http://localhost:3000
```

- The API URL comes from `.env.production` by default. Override it at build time:
  `VITE_API_BASE_URL=https://api.example.com docker compose up --build`
- The host port defaults to `3000`. Change it with `FRONTEND_PORT=8081 docker compose up --build`.
- Use `localhost` or a real domain for the backend URL. A Docker network name such as `http://backend:8080` does not work, because the browser, not the container, makes the API calls.

## Architecture

The code is split in layers. Each layer only depends on the one below it.

```mermaid
flowchart TD
    V[views: pages and components] --> C[composables: behaviour for a component]
    C --> U[utils: pure functions and mappers]
    C --> S[services: IQuestionsService, IAnswersService]
    S --> H[IHttpClient]
    H --> F[FetchHttpClient]
    F --> B[(triviaquestionservice)]
```

```text
src/
  models/        Plain types and enums (Question, Answer, Difficulty, ...)
  services/      API access behind interfaces; FetchHttpClient is the only code that calls fetch
  composables/   Component behaviour (useQuizQuestion, useAnswerReveal, useQuizFlow, ...)
  utils/         Pure, framework-free logic (QuizRules, ScoreCalculator, Progress) and mappers
  views/         Vue pages and components
test/            Vitest tests, mirroring src/
test-e2e/        Playwright tests and the mocked backend
```

**Flow of one answer:** `MultipleChoiceQuestion` calls `useQuizQuestion`, which sends the answer through `IAnswersService`. When the attempt limit is reached, `QuizPage` waits one second and `useQuizFlow` stores the result and moves on. After the last question, `QuizApp` switches to the results screen.

## SOLID Principles in This Project

| Principle | Where |
|---|---|
| **S**ingle responsibility | Rules and calculations are pure functions in `utils/` (`QuizRules`, `ScoreCalculator`, `Progress`, `DifficultyColors`). `useAnswerReveal` only finds the correct answer, `useQuizFlow` only moves through the quiz, and the Pinia store only holds quiz state. |
| **O**pen/closed | Labels per enum value live in `Record<Difficulty, string>` and `Record<QuestionType, string>` (`utils/mappers/QuizOptionLabelsMapper.ts`). A new enum value fails to compile until it has a label. |
| **L**iskov substitution | Anything that implements `IHttpClient`, `IQuestionsService` or `IAnswersService` can replace the real implementation. The tests use plain fake objects. |
| **I**nterface segregation | Small interfaces with one purpose: `IHttpClient` (`get`, `post`), `IQuestionsService`, `IAnswersService`. |
| **D**ependency inversion | Services depend on `IHttpClient`, not on `fetch`. `main.ts` is the composition root: it creates `FetchHttpClient` and `provide`s the services through typed injection keys (`ServiceKeys.ts`). Components get them through `useQuestionsService()` / `useAnswerService()`. |

## Testing

```bash
npm test                  # Vitest: unit and component tests
npx playwright install    # once, to download the browsers
npm run test:e2e          # Playwright: end-to-end tests
```

- **Vitest** covers utils, mappers, composables, services and components. The rules we follow are in [`test/Testing Guidelines.md`](test/Testing%20Guidelines.md): Arrange-Act-Assert, descriptive names, `it.each` for scenarios and as few mocks as possible.
- **Playwright** runs the real app in Chromium, Firefox and WebKit (the engine behind Safari) against a **mocked backend** (`test-e2e/mocks/trivia-api.ts`), so the tests are fast and do not depend on a running server. Scenarios: starting with default and custom settings, correct and wrong answers, advancing and progress, finishing and restarting, and an API error.

## Continuous Integration

| Workflow | Runs |
|---|---|
| `node.js.yml` | `npm ci`, ESLint, build (with type-check) and Vitest on Node 22 |
| `playwright.yml` | Installs the browsers and runs the Playwright tests, then uploads the report. WebKit is not run in CI (see Known Limitations). |

## Known Limitations and Future Improvements

- **Revealing the correct answer takes extra requests.** The backend verifies answers statelessly with a signed token and cannot return the correct answer. After a wrong answer, `useAnswerReveal` therefore checks the remaining options one by one (up to N-1 extra requests). A better design is for the backend to accept all options and answer in one request.
- **Screens are switched with local state, not routes.** Refreshing the page restarts the quiz and the back button leaves the app. The router is set up but only has one route.
- **Component tests rely on stubs and snapshots.** Real Vuetify mounting would give stronger tests.
- **WebKit (Safari) is not tested in CI.** The Playwright pipeline does not run the end-to-end tests on WebKit, the engine behind Safari. Safari-specific problems would only show up when the WebKit project is run locally or when the app is tested in Safari by hand.
- **`FetchHttpClient` reads its configuration at module load** and does not validate it, so a missing `VITE_API_BASE_URL` fails silently at request time. Passing the base URL through the constructor would fix this.
- **No request timeout or retry.** A slow backend leaves the UI waiting.
- **Accessibility is basic.** Correct and wrong answers are shown with colour; icons or an `aria-live` message would make that clearer.
