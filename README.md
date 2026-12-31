# Axis Greenhouse

A working demonstration of a greenhouse management platform for growers and technical suppliers in Japan and the Netherlands. A humidity problem in Sendai is detected, inspected, translated, answered by an engineer in Delft, resolved and reported, in English, Dutch and Japanese.

**Everything in it is fictional or simulated.** No equipment is connected, no message leaves the application and no AI service is called. The interface labels simulated readings and AI answers as such.

To present it, use [docs/DEMO.md](docs/DEMO.md).

## Run it locally

You need Node.js 22.13 or newer (tested with 24.14).

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a presentation, use the production build, which is faster:

```bash
npm run build
npm start                 # or: npm start -- -p 3100
```

There are no environment variables, accounts or databases to set up.

## Deploy

**Vercel.** Import the repository and accept the detected Next.js settings, or run `npx vercel --prod` in this folder. No configuration is needed. The fonts used for PDF export are included in the server bundle through `outputFileTracingIncludes` in `next.config.ts`.

**Your own Node.js server.** Copy the project, then:

```bash
npm ci
npm run build
npm start -- -p 3000
```

Keep the process running with systemd, PM2 or a container, and put a reverse proxy with HTTPS in front of it. `GET /api/health` can serve as the health check. Static export is not possible, because reports, PDF files, translation and the assistant run on the server.

Anyone with the address can open the demo: it has no sign-in. Add access protection at the host if it should stay private.

## Screens on the start page

The start page shows real screens of the application in three languages. After changing the interface, renew them: start the production server on port 3100, run `npm run screens` and build again. This needs Google Chrome.

## Tests

```bash
npm run check             # types, lint and unit tests
```

The browser tests need Google Chrome and a running production server on port 3100 (`npm run build`, then `npm start -- -p 3100`).

| Command | What it checks |
| --- | --- |
| `npm run test:scenario -- ja` | The complete ten-step demonstration (`en`, `nl` or `ja`) |
| `npm run test:features` | Roles, filters, forms, exports, two windows, reset and error handling |
| `npm run test:pages -- nl 390` | All pages in one language at one width (1440, 820 or 390): browser errors, overflow, unnamed controls |

Set `BASE_URL` to test another address, and `BROWSER_CHANNEL=msedge` to use Edge.

## How it is built

Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4. The charts and the greenhouse map are SVG components written for this project.

| Folder | Contents |
| --- | --- |
| `src/lib/domain` | Data model, sensor simulation, detection rules, energy, permissions, demo data. No browser or server dependencies |
| `src/lib/store` | Shared application data, saved in the browser, and every action that changes it |
| `src/lib/server` | Simulated translation, assistant and report writer; PDF creation |
| `src/lib/i18n` | All interface text in three languages. A missing translation is a type error |
| `src/app/api` | API routes. Input is validated |
| `src/app/app` | Application pages |
| `src/components` | Interface components, charts, map, navigation and demo guide |

- **Data** is kept in the browser's local storage and shared between windows of the same browser. Each window keeps its own role and language, so two windows can show Sendai and Delft side by side.
- **Time** is simulated. The demo starts at 16:10 in Sendai; one minute passes every six seconds, and actions move time forward.
- **Detection** is rule-based and runs through `/api/anomalies/detect`.
- **Translation** covers a fixed set of greenhouse sentences. Text outside that set is marked as not translated instead of being guessed.
- **The assistant** searches a small fictional document library and cites the section it used.

### API

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Health check |
| `GET /api/v1/zones`, `/api/v1/readings`, `/api/v1/energy` | Example data for external systems |
| `POST /api/anomalies/detect` | Detects abnormal readings |
| `POST /api/ai/translate`, `/api/ai/assistant`, `/api/ai/report` | Simulated AI services |
| `POST /api/reports/pdf` | Creates a PDF |
| `POST /api/integrations/test` | Simulated connection test |

To use real services, replace `translate`, `answer` and `composeReport` in `src/lib/server`; the pages can stay as they are. Real use also needs a database, sign-in and server-side permission checks. In this demo, roles only shape the interface and are not a security boundary.

## Development phases

The specification file mentioned in the brief was not available, so these phases were derived from the brief itself.

| Phase | Result |
| --- | --- |
| 1. Foundation and design | Logo, colours, typography, components, landing page |
| 2. Data model | Demo data, local persistence, reset |
| 3. Languages and roles | English, Dutch, Japanese; manager, technician, supplier engineer, director |
| 4. Dashboard | Operating condition and interactive greenhouse map |
| 5. Sensors | Readings, limits, automatic detection |
| 6. Energy | Consumption, cost, peak demand |
| 7. Incidents | Investigation, assignment, verification, closure |
| 8. Work | Shifts, tasks, mobile inspections |
| 9. AI and translation | Knowledge assistant, translation |
| 10. Support | Bilingual tickets between Japan and the Netherlands |
| 11. Equipment and reports | Maintenance, generated reports, PDF and CSV |
| 12. Integration and delivery | Integration demo, tests, deployment instructions |

## Media

The video and photos come from Mixkit, Unsplash and Wikimedia Commons. Authors, sources and licences are listed on the `/credits` page. Keep that page when you publish the demo: the Creative Commons licences require attribution. IBM Plex is used under the SIL Open Font License.
