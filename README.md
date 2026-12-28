# React Concepts

Learn React by watching it work: 79 topics with an explanation, code and something to try, exercises that run and check your component in the browser, a 3D render lab, a quiz, notes and progress.

Live: <https://shahzebfaisal5649.github.io/React-Concepts/> (static hosting works signed out; accounts need the serverless deployment below)

## Features

* Topics with a common mistake, an interview question, bookmarks, "learned" marks and personal notes
* 13 code exercises run in an isolated frame and checked by clicking and typing in the result
* Render lab: change state, add `React.memo`, pass new function props and see what re-renders and why
* Quiz with 50 explained questions by part, plus a "name the topic" mode and score history
* Progress page with a 3D view of the course, streak and recent activity
* Search palette (Ctrl+K), light and dark themes, keyboard access
* Optional accounts that keep everything server-side; signed out, it is saved on this device

## Running it

```bash
npm install
npm run dev      # site and API on an embedded local database
npm test         # API tests
npm run build && npm start
```

## Deploying

Vercel serves the built site and `api/index.js`. Set `DATABASE_URL` (or `POSTGRES_URL`) to a Postgres database; all tables are created in the `react_concepts` schema on first request. Without it the site works signed out and says accounts are unavailable.

## What It Teaches (79 topics)

### Group 1 — React Fundamentals

| Topic | What You Will See |
| --- | --- |
| What is Reconciliation? | Open console → click topics → sidebar log never fires again |
| Virtual DOM vs Real DOM | Header render counter stays frozen when switching topics |
| Single Page Application | Network tab shows zero new document requests on navigation |
| Why React? | One `<TopicItem>` component renders 23+ times from a data array |

### Group 2 — Components

| Topic | What You Will See |
| --- | --- |
| React Components | Reuse a button component with different props side-by-side |
| Higher Order Components | `withLogger` HOC fires a console log on every topic mount |
| Stateless vs Stateful | Side-by-side: dumb badge reads props, smart counter holds state |
| Styled Components | Inspect button in DevTools → see auto-hashed class names |
| JSX vs JS Syntax | Two counters: one in JSX, one in `React.createElement()` — identical |
| JSX vs JS (compiled) | Side-by-side code blocks of source JSX and compiled JS output |
| JSX Runtime, Compilation & RAFCE | Interact with compilation tabs, file extension rules (.js vs .jsx), and VS Code snippet references |

### Group 3 — Data Flow

| Topic | What You Will See |
| --- | --- |
| Parent Child Communication | Child input updates parent state label in real-time |
| What is State? | Lightbulb switch toggles `true/false`, room changes instantly |
| What is Props? | Slider sends size prop to child, child text resizes live |

### Group 4 — Hooks

| Topic | What You Will See |
| --- | --- |
| What is a Hook? | Rule-violation screen with the exact React error |
| Types of Hooks | Table linking every hook to the exact file it lives in |
| `useState` | Counter with +, −, and reset buttons |
| `useEffect` | Local tabs update the browser tab title dynamically |
| `useRef` | Click "Focus Field" button → input focused without re-render |
| `useCallback` | Toggle checkbox: child renders stop when callback is memoized |
| `useMemo` | Filter list logs only on search change, not unrelated clicks |
| `useContext` | Theme switcher and user profile — no prop drilling at all |

### Group 5 — Storage

| Topic | What You Will See |
| --- | --- |
| `localStorage` | Save text → refresh page → text is still there |
| `sessionStorage` | Save text → refresh → still there; close tab → gone |
| Cookie Storage | Set cookie → open DevTools Application → see it listed |
| Storage Comparison | Three boxes side-by-side; test all lifetimes live |

### Group 6 — Routing

| Topic | What You Will See |
| --- | --- |
| React Router DOM | URL changes on navigation; paste URL in new tab → opens same page |
| Public vs Private Routes | Signed out, open `/settings` and you are sent to the sign-in page |
| Private Route Auth Timing | A slow 3-second authentication check with skeleton loading, ensuring no flashing |

### Group 7 — Dashboard Layout

| Topic | What You Will See |
| --- | --- |
| Dashboard Layout | Click wireframe segments to understand Header/Sidebar/Outlet roles |

### Group 8 — Performance & Networking

| Topic | What You Will See |
| --- | --- |
| Preload | Click button → Network tab shows high-priority image request instantly |
| Prefetch | Hover over zone → low-priority JSON request fires in Network tab |
| Preflight (CORS) | Click DELETE button → Network tab shows OPTIONS request before DELETE |
| Preload vs Prefetch vs Preflight | Side-by-side comparison cards |

### Group 9 — API Calls

| Topic | What You Will See |
| --- | --- |
| Fetch API | GET, POST, DELETE buttons to jsonplaceholder — response displayed |
| Axios | Same CRUD buttons — interceptor logs fire in console before each call |
| Fetch vs Axios (404) | Both hit a broken URL — Fetch resolves, Axios throws immediately |
| Axios + Preflight | Axios auth header triggers OPTIONS preflight in Network tab |
| Fetch API 400 & 500 Error Codes | Request each status (200, 404, 500, network error) to see why Fetch does not auto-throw |

---

## Project structure

```
api/            Serverless entry point
server/         Routes, database access and schema
src/pages/      Screens and the per-topic examples
src/components/ Header, sidebar, search palette, topic page
src/lab/        Render lab (component tree model and 3D scene)
src/three/      Shared 3D setup, landing and progress scenes
src/sandbox/    Runs and checks exercise code inside an isolated frame
src/store/      Sign-in state and saved data
src/data/       Topics, exercises, questions
tests/          API tests
```

The API examples in the lessons call [JSONPlaceholder](https://jsonplaceholder.typicode.com), a public placeholder REST API.
