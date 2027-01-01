# Kendrapara District Wushu Association Website

Visitor-facing website for the Kendrapara District Wushu Association, built with
React and Vite. The current visitor experience is a single responsive page with
hash-linked sections; content without association verification is shown as a
placeholder or empty state.

## Project structure

```text
client/                 React/Vite visitor frontend
  public/               Approved website images and static assets
  src/App.jsx           Ordered visitor-page composition
  src/components/       Shared navigation, titles, empty states, ticker, and footer
  src/data/             Visitor copy, navigation, configuration, and sample records
  src/hooks/            Shared asynchronous loading, error, and retry state
  src/services/         Async adapters for visitor content and record data
  src/sections/         One component per visitor-facing section
                        Each section/component stylesheet is colocated
  src/utils/            Record, calendar, live-update, and medal helpers
server/                 Existing Express/MongoDB service foundation
  src/config/           Database connection
  src/routes/           API routes
docs/                   SOP, requirements, data, permissions, and design refs
scripts/                Repository maintenance checks
tests/                  Node.js built-in test suite
.github/workflows/      GitHub Actions CI
```

The Stitch archive is a visual reference only. Its sample content is not
verified association information. Sponsors & Partnerships use the single
`sponsorsAndPartnerships` collection; do not split entries into sponsor and
partner record types.

## Requirements

- Node.js 22.12 or newer
- npm
- MongoDB only when running the existing backend service

## Install

```sh
npm ci --prefix client
npm ci --prefix server
```

The backend reads `server/.env`. Start from `server/.env.example` and keep
credentials out of Git.

## Run locally

Start the visitor frontend:

```sh
npm run dev --prefix client
```

Start the backend separately when needed:

```sh
npm run dev --prefix server
```

The visitor frontend uses local sample/empty data by default and does not
require the backend. Remote visitor content is enabled only when
`VITE_USE_API=true` is set before starting Vite or building. Demo mode takes
precedence over the remote API. No admin panel, authentication, or
database-backed content management is included in this milestone.

## Demo data

Demo records are fictional and are disabled unless `VITE_DEMO_DATA` is exactly
`true`. To enable them in PowerShell before starting Vite:

```powershell
$env:VITE_DEMO_DATA = "true"
npm run dev --prefix client
```

In Bash, use `VITE_DEMO_DATA=true npm run dev --prefix client`. Vite must be
restarted after changing the value. To turn demo mode off, unset the variable
or set it to `false` and restart. The site shows a **Demo data** badge while
demo mode is enabled. Never use these records as association information.

## Embedded video keyboard access

Escape closes a video dialog when focus is on its controls. When focus is
inside the cross-origin YouTube player, Escape may not reach the dialog. Use
Shift+Tab to move back through the player controls to the Close button, then
press Enter or Space. Closing returns focus to the video card's button.

## Quality checks

Run the complete local CI sequence from the repository root:

```sh
npm run ci
```

This runs formatting checks, the 400-line source-size guard, linting, tests, and
the production frontend build. GitHub Actions runs the same command after
installing both packages.

Useful individual commands are `npm run format`, `npm run lint`,
`npm run check:size`, `npm test`, and `npm run build`.

## Server

The Express server is started from `server/` with:

```sh
npm start --prefix server
```

Set `PORT=5000` and `CLIENT_URL=http://localhost:5173` in
`server/.env` for local development. `MONGODB_URI` is optional for health and
visitor-frontend development.

## Project references

- [Software Development SOP](docs/Software%20Development%20SOP.pdf)
- [Product Requirements Document](docs/Kendrapara_District_Wushu_Association_PRD.docx)
- [Data Fields](docs/Kendrapara_Wushu_Data_Fields_Reviewed_with_Calendar.docx)
- [Admin Permissions](docs/Kendrapara_Wushu_Admin_Permissions_with_Enquiry_Types.docx)
- [Stitch visual reference](docs/stitch_kendrapara_wushu_association_portal.zip)
- [Implementation milestones](docs/IMPLEMENTATION_PLAN.md)
