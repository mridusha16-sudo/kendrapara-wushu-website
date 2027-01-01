# Master Project Tracker

Updated: 2027-01-01

## CMS checkpoint

This worktree is based on `bf0a1ba` (M4). The history and verification below
refer to the source worktree, not to this checkpoint. The CMS transfer does not
include its visitor page changes. The owner authorized shared public content
API and Vite proxy changes in the checkpoint despite their visitor-facing
effects. This base predates the separate clean visitor branch and includes
earlier review-document and favicon history.

- Latest checkpoint CI passed with 148 tests passed, two database suites skipped,
  six lint warnings, and a production build. Admin browser checks passed with
  mocked APIs; live workflows were not verified.
- Login attempts now use timestamped MongoDB reservations for a rolling
  ten-minute window. Simulated tests pass; the actual aggregation pipeline,
  concurrent writes and database-backed role enforcement remain unverified.
- Live SMTP and media-provider integration remain unverified. The checkpoint
  is not production-ready or independently ready to merge into main.
- The inherited visitor baseline requests `/api/public` by default without a
  backend and renders legal content as HTML. A normal-mode browser check
  observed failed API requests. Resolve these separately through the clean
  visitor integration before release.
- Existing M4 record compatibility needs review: transferred models use
  `logo` instead of `logoUrl` for sponsors and omit the former `mapUrl` contact
  field. No data migration or database verification was performed.
- Sponsors & Partnerships remains one collection without a sponsor/partner
  category field, as required by repository guidance. The final CMS
  requirements explicitly require that field; this conflict needs a decision.

Latest checkpoint recheck, with `MONGODB_TEST_URI` unset:

- `npm run ci`: passed; 148 tests passed, two database suites skipped, six
  lint warnings, and the client production build passed.
- `npm run verify:admin`: passed mocked Chromium checks for five profiles,
  MFA status, user controls, logout failure and session retry.
- `node scripts/verify-admin-dashboard-browser.mjs`: passed 20 mocked retry
  checks across five profiles, two widths and two themes.
- `node scripts/verify-admin-workspace-browser.mjs`: passed eight mocked
  pagination and error checks across four widths and two themes.
- Audit failure propagation and rolling-attempt simulations passed, but the
  audit insert follows the tested content write and cannot roll it back.
  Transactional audit guarantees, database-level immutability and MongoDB
  lockout concurrency remain blocked, not verified by these mock tests.

Statuses distinguish implementation, local verification, live services, and
association approval. This checkout also contains uncommitted changes.

## Independent checkpoint review

The original SOP, final CMS requirements and v3 review were read from the
original checkout. The [file inventory](./CMS_CHECKPOINT_FILE_REVIEW.md)
accounts for every changed path, with retention decisions and shared-file
exceptions. The following matrices are not certification: `Partial` means
code or mock-level evidence exists, not that the whole requirement works;
`Blocked` identifies an unresolved dependency or conflict.

### Screen-by-screen requirements

The evidence for the collection screens is `client/src/admin/sections.js`,
`server/src/routes/contentAdmin.js`, `server/src/models/contentRules.js`, and
`server/tests/permissionGate.test.js`. Singleton definitions are in
`client/src/admin/singleSections.js`, `server/src/models/sitePageModels.js`,
and the same direct HTTP mock test. In all rows, real persistence, complete
field/action checks and human accessibility review remain unverified.

| Screen | Status | Specific evidence or gap |
| --- | --- | --- |
| Navbar labels | Missing | `navbar.view` exists; no default role has `navbar.edit`. The form also treats `labels` as text rather than a structured object, and fixed-page restrictions need validation. |
| Sponsors & Partnerships | Blocked | One collection exists, but the final PDF requires a Sponsor/Partner category; `AGENTS.md` explicitly forbids type fields. Neither separate collections nor a category field were added. An instruction-owner decision is required. |
| Hero | Partial | Singleton and selected required-field checks exist; all slides, fixed routes, image descriptions and live save are not verified. |
| About Us | Partial | Singleton exists; complete CTA, image and mission/vision validation needs integration verification. |
| Disciplines | Partial | Model tests check fixed cards; live edit and approved-route enforcement remain unverified. |
| Training & Development | Partial | Model tests check pillars; live edit and public mapping remain unverified. |
| Explore Dojos | Partial | Collection/search exist; discipline filtering and all required field/visibility behavior need verification. |
| Camps & Events | Partial | Date model tests pass; type/date filters, ordering and complete CRUD need verification. |
| Teacher Hierarchy | Partial | Collection exists; hierarchy/discipline filtering and ordering need verification. |
| News | Partial | Required fields and publication date have unit tests; category/date filters and live public propagation remain open. |
| Announcements | Partial | Collection and direct permission gates exist; ordering and public propagation need verification. |
| Manual Live Updates | Partial | Collection and direct permission gates exist; ordering and public propagation need verification. |
| Achievements & Medals | Partial | Model/choice tests exist; year/medal/discipline filters and live public tallies remain open. |
| Testimonials | Partial | Collection/search exist; full CRUD and public propagation remain open. |
| Gallery parent albums | Partial | Collection and child-delete guard exist; concurrent/database behavior remains unverified. |
| Gallery sub-albums | Partial | Parent relationship and filter exist; parent existence and delete guards need database verification. |
| Gallery photographs | Partial | Sub-album relationship/filter exist; album filtering and database-backed CRUD remain open. |
| Videos | Partial | URL and default Media Volunteer grants exist; live upload/CRUD and public propagation remain unverified. |
| FAQs | Partial | Collection and role gates exist; live CRUD and public display remain unverified. |
| Contact Details & Map | Blocked | Singleton exists, but old `mapUrl` compatibility and shared visitor mapping remain unresolved. |
| Contact Form Messages | Partial | Inbox and delete route exist; mock tests cover access/search. Storage, retention and complete workflows need isolated database tests. |
| Footer | Partial | Singleton exists; shared contact sourcing and fixed links need integration verification. |
| Privacy Policy | Blocked | Final PDF requests sanitized rich HTML; repository guidance forbids rendering CMS HTML. Inherited visitor renderer needs a separate safe fix and requirements decision. |
| Terms & Conditions | Blocked | Same rich-HTML conflict and inherited visitor renderer as Privacy Policy. |
| Platform Settings | Partial | Platform gate and settings model exist; provider and public layout effects remain unverified. |
| Users | Partial | `UserManagement.jsx`, `userAdmin.js` and mock tests cover selected actions; real account lifecycle and last-admin concurrency are unverified. |
| Roles | Partial | `authRoles.js` and mock tests cover delegation; real persistence, race conditions and complete actions remain unverified. |
| My Account | Partial | `AdminApp.jsx`, `auth.js`, `passwordRecovery.js` and MFA routes implement selected flows. Real session expiry/revocation, reset and recovery need isolated verification. |
| Enquiry Types | Partial | Additional collection, form and permission gates exist; real CRUD/public mapping remains unverified. |
| Audit history | Partial | Read endpoint, redaction and model mutation guards exist. Database-level immutability, complete audit coverage and atomicity are not established. |

### Default roles and direct HTTP evidence

`server/tests/permissionGate.test.js` now checks 375 collection requests
(five actions for each of 15 collections and five profiles) and 90 singleton
requests (view/edit for nine screens and five profiles). It uses mocked models:
allowed creates reach validation, edits/deletes reach a not-found fixture, and
denied requests return 403. It does **not** prove successful CRUD, all
administrative endpoints, custom role combinations or database enforcement.
Separate cases exercise representative messages, users and roles endpoints.

| Role | Status | Direct HTTP allow/deny evidence and gap |
| --- | --- | --- |
| Platform Admin | Partial | Collection and singleton access checked; representative protected user action denied; MFA gate has mock tests. Navbar edit is missing; persisted flag/role and last-admin invariants need database tests. |
| Association Admin | Partial | Collection actions and singleton gates checked; user management denied. Actual assigned permissions and persisted API actions need database tests. |
| Media Volunteer | Partial | Album, sub-album, photo and video view/create/edit/hide gates checked; deletion and unrelated collections denied. No real media or CRUD verification. |
| Coach | Partial | Event/medal view/create/edit allowed through gates; hide/delete and unrelated collections denied. Real role and record behavior unverified. |
| Office Helper | Partial | News/FAQ view/create/edit and message read gate checked; hide/delete and message deletion denied. Real inbox and role persistence unverified. |

### Security and operational requirements

| Requirement | Status | Evidence and remaining gap |
| --- | --- | --- |
| Permission unions and platform grants | Partial | `rolePermissionService.js` and `userPermissions.test.js` test unions, empty-array fallback and legacy platform-only grants with mocks; real existing records and concurrent role changes are unverified. |
| Login lockout | Blocked | `loginAttempts.js` now uses timestamped reservation IDs and a MongoDB update pipeline. `loginAttempts.test.js` simulates rolling boundaries, concurrent reservations, release, resets and legacy counters; `authSecurity.test.js` adds database scenarios, but MongoDB behavior and concurrency have not been verified. |
| Platform account compatibility | Blocked | The role-only legacy Platform Admin shape receives MFA enforcement but privileged grants are filtered unless the separate platform flag is present. Existing stored accounts and seeding require an approved compatibility plan and isolated database checks. |
| MFA enrolment, reset and recovery | Partial | `mfaPolicy.test.js`, `mfaRecovery.test.js` and `adminMfaStatus.test.js` are mock/unit evidence. Recovery codes are not implemented; self-service recovery fails closed. Legacy plaintext hexadecimal MFA secrets versus encrypted Base32 need a safe migration/re-enrolment decision. Enrolment currently returns a provisioning secret to the authenticated setup flow, conflicting with the earlier blanket no-secret-in-responses wording. |
| Password reset | Partial | Expiry and single-use code paths and mock tests exist; SMTP delivery and persisted concurrent/replay behavior remain unverified. |
| Session lifetime and logout | Partial | `auth.js` and `middleware/auth.js` implement server session checks; browser mocks verify that failed logout is not reported as success and session-service failure offers retry. Real expiry, revocation and concurrent requests remain unverified. |
| Audit event durability | Blocked | `auditService.js` awaits writes and errors propagate, including media and role failures in mocked tests. Most mutations happen before their audit write, so an audit outage can leave an unaudited completed action. Security failures such as denied permissions and some MFA attempts are not comprehensively logged. |
| Append-only audit history | Partial | `auditLogModel.js` rejects model-level update/delete/bulk operations in no-database tests. Direct MongoDB collection access bypasses those hooks; the isolated test cleanup deliberately uses a guarded, targeted collection deletion. Database permissions, tamper resistance and TTL behavior were not verified. |
| Audit retention | Blocked | SOP specifies permanent history; final PDF specifies 12 months. The current model has a 365-day TTL. An owner decision is required. |
| Existing records | Blocked | Sponsor `logoUrl` and contact `mapUrl` are not preserved by transferred schemas. No migration or existing-record tests were run. |
| Error and filter handling | Partial | Session/logout errors and media/audit errors now report failure; `useAdminFilters.js` still silently discards filter-loading errors. |
| Provider integrations | Blocked | SMTP and Cloudinary tests use fixtures/mocks only; no live service was contacted. |
| Full review and release | Blocked | Full human accessibility review, iPhone Safari, approved isolated DB tests, milestone/history separation and lead approval remain outstanding. |

| Requirement | Status | Evidence and gap |
| --- | --- | --- |
| Professional shared layout, navigation and five role dashboards | Partial | `client/src/admin/`, `menuConfig.js`, `dashboards/`; mocked Chromium verifies five profiles. Human visual/accessibility review and real sessions remain open. |
| Dashboard statistics and retry | Partial | `useDashboardStats.js`; 20 mocked retry cases passed. Live accuracy and data permissions remain unverified. |
| Users and roles | Partial | `UserManagement.jsx`, `userAdmin.js`, `authRoles.js`; mocked UI and permission tests pass. Real persistence and complete workflows need isolated database tests. |
| Multi-role unions and platform-only grants | Partial | `rolePermissionService.js`, `userPermissions.test.js`; mocked role unions and legacy-grant denial pass. Stored legacy accounts remain unverified. |
| Direct API allowed/denied access | Partial | `permissionGate.test.js` checks each of five default profiles using direct HTTP and mocked models. It is not exhaustive for every action or proof of database-backed CRUD. |
| Platform Admin and MFA | Partial | `adminMfa.js`, `mfaRoutes.js`, `mfaRecoveryRouter.js`; mock/unit checks cover MFA status and policies. Full enrolment/recovery and account invariants with persisted data remain unverified. |
| Password reset and sessions | Partial | `passwordRecovery.js`, `middleware/auth.js`; unit/mock checks and ten-minute reset configuration exist. Live email, session expiry/revocation and single-use persistence need isolated integration checks. |
| Five failures within a rolling ten-minute window | Blocked | `services/loginAttempts.js` implements timestamped reservations. Simulated tests are not MongoDB execution; isolated database and concurrency verification remain required. |
| Audit persistence and append-only history | Partial | `auditService.js`, `auditLogModel.js`, `foundation.test.js`; mocked checks show write failures propagate and metadata is redacted. Mutation and audit writes are not transactional, database append-only enforcement is unproven, and SOP permanent retention conflicts with the final specification's 12 months. |
| General list pagination, forms and confirmation | Partial | `AdminRecordTable.jsx`, `AdminRecordForm.jsx`, `AdminConfirmDialog.jsx`; mocked workspace checks cover pagination and errors at four widths and two themes, not every record/action. |
| Sponsors & Partnerships | Blocked | `sections.js`, `contentModels.js`; unified collection exists, but final requirements require a Sponsor/Partner category and repository guidance forbids it. Existing `logoUrl` compatibility also needs an approved decision and database verification. |
| Navbar labels; Hero; About; Disciplines; Training | Partial | `singleSections.js`, `sitePageModels.js`, `contentValidation.test.js`; definitions and selected model validation exist. Each save, permission and visitor mapping needs end-to-end verification. |
| Dojos; Events; Teachers | Partial | `sections.js`, `contentAdmin.js`, `contentValidation.test.js`; definitions and event date tests exist. Required search/filter combinations and end-to-end CRUD are not all established. |
| News; Announcements; Manual Live Updates | Partial | `sections.js`, `contentRules.test.js`; defined and selected save/validation errors are tested with mocks. Ordering, search/filter combinations and public propagation need integration checks. |
| Achievements & Medals; Testimonials | Partial | `sections.js`, `contentModels.js`; fields and mock/model tests exist. Filters, ordering, public tallies and full CRUD require integration checks. |
| Gallery albums; sub-albums; photographs | Partial | `sections.js`, `contentAdmin.js`, `contentValidation.test.js`; hierarchy and delete guards have code/model evidence. Parent existence, concurrent deletion and all hierarchy workflows need database tests. |
| Videos; FAQs | Partial | `sections.js`, `contentAdminHelpers.js`, `rolePermissions.js`; fields, URL checks and Media Volunteer permissions exist. Complete workflows and persistence remain unverified. |
| Contact & Map; Footer | Partial | `singleSections.js`, `sitePageModels.js`; forms/models exist. Former `mapUrl` compatibility and shared visitor mapping remain unverified. |
| Privacy Policy; Terms & Conditions | Blocked | `singleSections.js`; the final specification asks for sanitized rich HTML while repository guidance prohibits rendering CMS HTML. The inherited visitor renderer uses HTML and needs a separate safe visitor fix and a requirements decision. |
| Contact messages and enquiry types | Partial | `contentAdmin.js`, `contentModels.js`, `foundation.test.js`; model and mock checks exist. Delivery, retention and full inbox workflows need integration verification. |
| Platform settings and media | Partial | `singleSections.js`, `mediaAdapter.js`, `MEDIA_CONFIGURATION.md`; mock adapter tests pass. Live provider integration and actual global visitor effects are unverified. |
| Existing-record compatibility | Blocked | M4 sponsor `logoUrl` and contact `mapUrl` are not preserved by the transferred model fields. No migration or existing-record tests were run. |
| Responsive and theme testing | Partial | The three `scripts/verify-admin*-browser.mjs` use Chromium and mocked APIs; dashboard checks cover 390/1365 px and workspace checks cover 390/760/768/1365 px, light/dark. Real backend, human review and iPhone Safari remain open. |
| SOP review and approval sequence | Blocked | Fresh independent review, required lead approval and milestone sequencing remain outstanding. This M4-based history includes prior internal documents and an unapproved favicon change; working-tree deletion does not remove history and the branch is not independently mergeable into main. |

Audit write failures and unexpected content-storage errors now surface as safe
server errors rather than successful writes or raw database messages. If an
audit write fails after a mutation, the mutation may nevertheless have happened;
an isolated transactional design and tests are still required.

### Compatibility and audit integration plan

- M4 stored sponsor images as `logoUrl`; the current model uses `logo`. Do not
  overwrite either field or infer missing values. Before deployment, inventory
  existing records in an owner-approved isolated copy, classify missing and
  conflicting values, and review a reversible mapping of non-empty `logoUrl`
  only where `logo` is absent. Verify links and backups before any separately
  authorized migration. The category discrepancy remains blocked.
- If the conflicting sponsor-category instruction is resolved, obtain an
  approved, read-only inventory from an isolated copy and have the association
  explicitly classify each existing record as Sponsor or Partner. Leave every
  unclassified or disputed record unresolved; do not infer a category from
  names, URLs, images or prior presentation. Review the classification and a
  reversible migration against a verified backup before any separately
  authorized database change. No records are classified or modified here.
- M4 contact records used `mapUrl`; current fields include `mapEmbedUrl` and
  `directionsUrl`. The old URL's intended meaning is unknown, so do not
  automatically copy it to either field. Have the association verify each
  mapping and retain the original value until a migration is approved.
- Older accounts may lack `roles`, `isPlatformAdmin`, and encrypted Base32 MFA
  secrets. Empty role arrays use the singular role, but a role alone does not
  confer the platform flag. Review legacy access and MFA re-enrolment on an
  isolated copy before deployment; never log or export secrets.
- Legacy login counters have no timestamps. The new reservation pipeline
  conservatively carries up to four existing failures forward at first use,
  unless an existing lock has expired. This can temporarily extend a legacy
  counter; real MongoDB execution and migration behavior remain unverified.
- Protected content, user, role and settings writes generally precede their
  audit insert. A failed insert returns an error but does not roll back an
  already completed write. Transactions must include both the mutation and audit
  insert and require a supported MongoDB deployment; external email/media side
  effects need a separate durable outbox or compensation design. No transaction,
  migration or real database operation was run in this review.

## Phase status

| Phase                              | Status                               | Evidence and remaining work                                                                                                                                                                                                                                                     |
| ---------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Visitor website                 | VERIFIED LOCALLY                     | Normal-mode browser checks previously passed at mobile, tablet, and desktop widths in light, dark, and night themes. Demo mode passed at mobile and desktop. Association facts and public release still need owner approval.                                                    |
| 2. Backend and database foundation | IMPLEMENTED LOCALLY                  | Contact/live-update and CMS schema milestones, SMTP adapter, configuration validation, setup and reset delivery, and failure cleanup are implemented. Live delivery and database behavior remain unverified.                                                                    |
| 3. Authentication and RBAC         | IMPLEMENTED; DB VERIFICATION BLOCKED | Server-side permission checks, role union and delegation, MFA, lockout, and reset have local mock and unit coverage. Two database-backed authentication and role suites remain skipped when `MONGODB_TEST_URI` is unset.                                                        |
| 4. CMS modules                     | IN PROGRESS                          | The existing interface and schemas cover implemented collections. Browser checks use mocked API responses for five role profiles. Live database-backed workflows and completion of the detailed requirements gap check remain open. |
| 5. Media management                | NEEDS VERIFICATION                   | Media routes, provider adapter, configuration guide, and mocked upload tests exist. Live provider-backed upload, replacement/deletion references, and delivery remain unverified.                                                                                               |
| 6. Integration and testing         | IN PROGRESS                          | The most recent completed CI and browser results are recorded below. Live database, SMTP, and media-provider checks remain open.                                                                                                                                                |
| 7. Deployment and handover         | NOT STARTED                          | No deployment was performed in the recorded local verification. Hosting and provider configuration need owner input.                                                                                                                                                            |

## Historical milestones

### Contact and live updates

- Contact submissions are rate limited; contact field lengths are validated.
  Messages have a 365-day MongoDB TTL index.
- Audit entries can carry actor role, request IP, and user agent. Public live
  updates honor visibility and display limits.
- These were verified locally; production database behavior was not verified.

### Content schema and admin integration

- Page schemas and admin forms cover Hero, About, Disciplines, Training, Footer,
  legal pages, and Settings. Existing content mapping supports visitor fields.
- Singleton validation covers required copy, image descriptions, discipline
  cards, training pillars, and text limits. Admin lists support allowlisted
  sorting and large JSON responses are compressed.
- The previous review documented a CMS screen-map review, but live authenticated
  workflows and a complete requirement-by-requirement review remain open.

### Email and account setup

- A provider-independent SMTP adapter sends reset and account setup links.
  Tokens are stored as hashes; reset links expire after ten minutes and setup
  links after one hour. Setup tokens are single-use.
- Reset requests retain a generic response without a sender. Email invitations
  fail closed if the adapter is unavailable, and delivery failure cleans up the
  new account and token.
- See [EMAIL_CONFIGURATION.md](./EMAIL_CONFIGURATION.md). Real delivery
  requires owner/provider configuration and has not been verified here.

### Authentication and roles

- Effective permissions are the union of assigned roles and are enforced by
  server middleware. Platform-only permissions are reserved for the
  Platform Admin role.
- User and role administration supports bounded pagination and escaped search;
  the users workspace has protected-account controls.
- Existing database-backed suites cover login, MFA, lockout, parallel attempts,
  operator reset, role profiles, and permission enforcement. They are skipped
  without `MONGODB_TEST_URI`; their safeguards restrict database selection to
  the dedicated `kendrapara_test` database.
- Self-service MFA recovery is unavailable and fails closed. Operator-assisted
  reset remains a separate administrative process.

## Recorded verification

- Latest checkpoint: `npm run ci` with `MONGODB_TEST_URI` unset passed: 148
  passed, two database suites skipped, six lint warnings, and build passed.
- Latest checkpoint: `npm run verify:admin`, `node
  scripts/verify-admin-dashboard-browser.mjs`, and `node
  scripts/verify-admin-workspace-browser.mjs` passed with mocked APIs. These
  do not prove live CRUD or real-provider integration.
- On 2026-12-27, the historical tracker recorded `npm run ci`: 132 passed,
  two database-backed tests skipped, and a successful production build.
- On 2027-01-01, `npm run ci` with `MONGODB_TEST_URI` unset passed: 141 tests
  passed and two database-backed tests were skipped. A later run passed with
  142 tests passed, two database-backed tests skipped, and a successful
  production build. Lint passed with five warnings.
- On 2027-01-01, `npm run verify:admin` passed with mocked APIs across Platform
  Admin, Association Admin, Media Volunteer, Coach, and Office Helper,
  including protected user controls. MFA status response cases passed at mobile
  and desktop widths with simulated light and dark theme attributes.
- On 2027-01-01, `npm run verify:browser` passed in normal mode at 390, 768,
  and 1440 pixel widths in light, dark, and night themes; demo mode passed at
  mobile and desktop. These are local browser checks, not live API validation.

## Open inputs and verification

- Owner/hosting input for SMTP and a verified sender is documented in
  [EMAIL_CONFIGURATION.md](./EMAIL_CONFIGURATION.md).
- Media provider inputs are documented in
  [MEDIA_CONFIGURATION.md](./MEDIA_CONFIGURATION.md); live uploads remain
  unverified.
- Database-backed auth/RBAC tests require a separately approved isolated test
  database. Do not use a production database for tests.
- Complete the changed-path and detailed CMS workflow/field gap review and live
  backend-connected verification in an approved isolated environment.
- Association content, policies, and release remain subject to owner approval.

## Historical local commits

- `687c3d8` — contact retention and live-update limits.
- `6c18ef0` — site content CMS integration.
- `46791dd` — phase-two project tracker.
- `59af47c` — SMTP account setup workflows.
- `7f73142` — night-theme browser verification.
- `4166b1a` — admin RBAC isolation, user pagination, and test-database guard.
- `bd78258` — signed media-upload tests and media configuration.
- `ba39450` — automated admin UI role verification.
- `80464c7` — phase-three tracker and verification evidence.
