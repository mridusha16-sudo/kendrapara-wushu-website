# Repository guidance

## Project scope

- Preserve the existing React/Vite visitor website, approved layout, copy,
  images, navigation, and interactions. Make narrow changes and do not replace
  the application wholesale.
- The visitor milestone is a single-page site with hash-linked sections. Keep
  its visitor content separate from the existing Express/MongoDB service.
- Do not add an admin panel, authentication, or database-backed content
  management unless a later milestone explicitly authorizes it.
- Do not invent association names, people, contacts, policies, events, news,
  results, sponsors, partnerships, or testimonials. Keep explicit placeholders
  until the association verifies the content.
- Treat the Stitch ZIP as a visual reference only, never as a source of verified
  association facts.
- Sponsors & Partnerships are one unified collection. Do not introduce separate
  sponsor/partner collections, type fields, or management sections.
- Preserve the hero image and the existing “STRENGTH IN MOTION.” title and
  animation unless a task specifically requests a change.
- Do not modify `client/public/favicon.svg` or `client/public/icons.svg` without
  an explicit request.

## Structure and implementation

- Keep the existing `client/`, `server/`, and `docs/` boundaries.
- Reuse existing section components, data helpers, and styles before adding new
  abstractions or dependencies.
- Keep visitor records data-driven and filter display by each record's
  visibility flag and display order.
- Keep external services behind provider-independent adapters if integrations
  are introduced in a later milestone.
- Backend authorization must be enforced server-side and checked by
  permission, not by role-name conditions. Record data-changing actions in an
  audit log when backend/admin work is authorized.

## Security and content

- Never commit credentials, local `.env` files, or secrets. Use
  `server/.env.example` as the safe template.
- Do not expose secrets in browser code, logs, screenshots, tests, or
  documentation.
- Do not silently hide errors or invent successful fallbacks.

## Validation

- Install workspace dependencies with `npm ci --prefix client` and
  `npm ci --prefix server`.
- Run `npm run ci` from the repository root before reporting completion.
- Check the affected visitor flows at desktop and mobile widths and in both
  themes when UI behavior or styling changes.
- Add focused tests for new behavior and preserve existing user changes.

## Permanent implementation rules

- Keep JavaScript, JSX and CSS source files under 400 lines.
- Keep one visitor-facing section component in its own file under `client/src/sections/`.
- Access visitor content and records through `client/src/services/`; sections must
  not import `client/src/data/` directly.
- Keep static copy and navigation in `siteContent.js` and `navigation.js`. Keep
  visibility switches and display limits in `siteConfig.js`.
- Demo records belong in `client/src/data/demoData.js` or small files re-exported
  by it. Demo mode must be explicitly enabled with `VITE_DEMO_DATA=true`.
- Demo records must be visibly labelled as fictional and must never be presented
  as verified association information.
- Optimise website images as WebP with lowercase-hyphen filenames. Use
  `getImageUrl()` for every image; components must not hardcode image paths.
- Validate external URLs before using them. Sponsor and video links must use
  HTTPS, and YouTube embeds must use `youtube-nocookie.com`.
- Store event ranges in `YYYY-MM-DD` `startDate`/`endDate` fields, not separate
  year, month or day fields.
- Store all dates, including news publication dates, as `YYYY-MM-DD`.
- Search the whole project for old field names whenever a field is renamed or
  removed.
- Use browser storage only through `client/src/utils/storage.js`, with safe
  error handling.
- Load heavy embeds such as video players and maps only after visitors open
  them.
- Never leave empty files. Records with IDs, visibility and display order belong
  in data files and must be served through services.
- Show visitors friendly error messages and log technical errors for debugging.
- Update `client/public/favicon.svg` only when explicitly requested, using a
  simple placeholder rather than an unverified association logo.
- Preserve the visitor/single-page scope; do not add admin, authentication or
  database-backed content management unless a future milestone explicitly
  authorises it.
- Do not invent association data. Preserve working UI and Git worktree changes.
- Do not push, merge or create pull requests unless the user explicitly requests
  it. Use a feature branch, make one commit per logical fix, and commit only
  user-approved changes.
- Test desktop and mobile layouts, light and dark themes, and demo mode before
  marking visual verification complete. Use one pull request per task.
