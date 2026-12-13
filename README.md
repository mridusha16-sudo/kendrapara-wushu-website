# Kendrapara District Wushu Association Website

Visitor-facing website for the Kendrapara District Wushu Association, built with
React and Vite. The current visitor experience is a single responsive page with
hash-linked sections; content without association verification is shown as a
placeholder or empty state.

## Project structure

```text
client/                 React/Vite visitor frontend
  public/               Approved website images and static assets
  src/App.jsx           Visitor page composition and section interactions
  src/components/       Shared navigation, titles, empty states, ticker, and footer
  src/data/             Frontend content records and shared data helpers
server/                 Existing Express/MongoDB service foundation
  src/config/           Database connection
  src/routes/           API routes
docs/                   SOP, requirements, data, permissions, and design refs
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

The visitor frontend currently uses local sample/empty data and does not
require the backend. No admin panel, authentication, or database-backed
content management is included in this milestone.

## Quality checks

Run the complete local CI sequence from the repository root:

```sh
npm run ci
```

This runs formatting checks, linting, tests, and the production frontend build.
GitHub Actions runs the same command after installing both packages.

Useful individual commands are `npm run format`, `npm run lint`,
`npm test`, and `npm run build`.

## Project references

- [Software Development SOP](docs/Software%20Development%20SOP.pdf)
- [Product Requirements Document](docs/Kendrapara_District_Wushu_Association_PRD.docx)
- [Data Fields](docs/Kendrapara_Wushu_Data_Fields_Reviewed_with_Calendar.docx)
- [Admin Permissions](docs/Kendrapara_Wushu_Admin_Permissions_with_Enquiry_Types.docx)
- [Stitch visual reference](docs/stitch_kendrapara_wushu_association_portal.zip)
- [Implementation milestones](docs/IMPLEMENTATION_PLAN.md)
