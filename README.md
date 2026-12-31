# React Concepts

Learn React by watching it work: 79 topics with an explanation, code and something to try, exercises that run and check your component in the browser, a playground, review cards, a study plan, a 3D render lab, a quiz, notes and progress.

Live: <https://react-concepts-gamma.vercel.app> (also buildable for static hosting, where it works signed out)

![Home page](docs/screenshots/home.jpg)

Full documentation: [docs/React-Concepts-Documentation.pdf](docs/React-Concepts-Documentation.pdf)

## Features

* **Topics**: 79 of them, each with a common mistake, an interview question, bookmarks, "learned" marks and personal notes
* **Practice**: 13 code exercises run in an isolated frame and checked by clicking and typing in the result
* **Playground**: write any component, watch its console, start from a template, save it, delete it, download it as `App.jsx` or send it as a link (the code is compressed into the address and waits for Run)
* **Review**: spaced-repetition flash cards made from the interview questions of your topics and the quiz questions you missed
* **Study plan**: choose parts, days and pace; the dates rearrange as you learn, with a calendar (.ics) download
* **Revision sheet**: chosen parts with mistakes, answers, code and your notes, to print, save as PDF or download as Markdown
* **Render lab**: change state, add `React.memo`, pass new function props, see what re-renders and why, and work through four challenges
* **Quiz** with 50 explained questions by part, plus a "name the topic" mode and score history
* **Progress** as a 3D bookshelf with one book per topic, streak and recent activity
* Search palette (Ctrl+K), teal and paper themes, keyboard access
* Optional accounts that keep everything server-side; signed out, it is saved on this device

| Playground | Render lab | Progress |
| --- | --- | --- |
| ![Playground](docs/screenshots/playground.jpg) | ![Render lab](docs/screenshots/lab.jpg) | ![Progress](docs/screenshots/progress.jpg) |

## Running it

```bash
npm install
npm run dev      # site and API on an embedded local database
npm test         # API and study logic tests
npm run build && npm start
```

## Deploying

Vercel serves the built site and `api/index.js`. Set `DATABASE_URL` (or `POSTGRES_URL`) to a Postgres database; all tables are created in the `react_concepts` schema on first request, and a database from an earlier version gets the new `states` table and `users.recovery_hash` column automatically. Without a database the site works signed out and says accounts are unavailable.

## Limits

* No email of any kind. A forgotten password is reset with the one-time recovery code shown at sign-up; accounts made before codes existed create one on the Account page. Without the code the password cannot be reset.
* An account holds up to 500 notes, 300 quiz results, 600 review cards and 40 playground snippets (12,000 characters each).
* Playground and exercise code has no imports: React hooks, `memo`, `forwardRef` and `createPortal` are provided.
* The 3D views need WebGL; without it each page shows the same information as text. With reduced motion they are still pictures.

## Credits

The wood and cloth textures, studio HDR and desk models (lamp, plant, encyclopedias, magnifying glass) in `public/scene` are CC0 assets from [Poly Haven](https://polyhaven.com): `dark_wood`, `fabric_pattern_07`, `photo_studio_loft_hall`, `desk_lamp_arm_01`, `potted_plant_04`, `book_encyclopedia_set_01`, `magnifying_glass_01`. Textures are reduced in size. Fonts: Bricolage Grotesque, Atkinson Hyperlegible and JetBrains Mono (SIL OFL).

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
src/lab/        Render lab (component tree model)
src/three/      Shared 3D setup, the desk scene and the bookshelf
src/lib/        Review scheduling, study plan, calendar and link encoding
public/scene/   3D models, textures and studio lighting
src/sandbox/    Runs and checks exercise code inside an isolated frame
src/store/      Sign-in state and saved data
src/data/       Topics, exercises, questions, templates
tests/          API and study logic tests
docs/           Documentation and screenshots
```

The API examples in the lessons call [JSONPlaceholder](https://jsonplaceholder.typicode.com), a public placeholder REST API.
