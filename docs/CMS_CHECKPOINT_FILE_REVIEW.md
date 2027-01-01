# CMS checkpoint file inventory

This inventories the 129 paths present at the start of the earlier review,
plus this report and the rolling-lockout test. Retain means **candidate for
review**, not proof that a feature is complete.

For the checkpoint commit, the owner authorized the shared content route and
Vite proxy change despite their visitor-facing effects. The CMS content model
is included as a dependency; existing-record compatibility remains blocked.
The SOP deletion and corresponding README change remain outside the commit:
the SOP is a project procedure, not an internal review document. The
environment template change is also excluded as requested. The two internal
review-document deletions are included; those documents remain in history.
No file is classified as a real credential or generated build artifact by the
targeted checks; pattern scans are not proof that no secret exists.

## Shared, tracked files

| Path | Purpose and CMS relationship | Decision |
| --- | --- | --- |
| `README.md` | Removes SOP link following its working-tree deletion; shared documentation. | Hold: resolve SOP deletion first. |
| `client/package.json` | Adds Playwright for admin verification; shared development dependency. | Retain with test scripts. |
| `client/package-lock.json` | Locks Playwright test dependency. | Retain with manifest. |
| `client/src/App.jsx` | Selects AdminApp or existing visitor app. | Retain conditionally: shared entry point needs integration review. |
| `client/vite.config.js` | Changes shared API proxy default. | Hold: affects visitor development too; verify or separate. |
| `package.json` | Adds admin verification command. | Retain. |
| `server/.env.example` | Empty CMS security/provider configuration template. | Retain; never add real values. |
| `server/package.json` | Adds SMTP adapter dependency. | Retain with account recovery. |
| `server/package-lock.json` | Locks SMTP dependency. | Retain with manifest. |
| `server/src/app.js` | Mounts admin, auth and shared security middleware. | Retain conditionally: shared CORS and visitor effects need integration review. |
| `server/src/config/db.js` | Shared database connection, DNS and failure logging. | Retain conditionally: test deployment configuration. |
| `server/src/config/env.js` | Shared CMS security/provider configuration validation. | Retain. |
| `server/src/index.js` | Startup, seeding and shutdown. | Retain conditionally: existing account and startup integration need review. |
| `server/src/middleware/auth.js` | Persistent sessions and server authentication. | Retain; database verification outstanding. |
| `server/src/middleware/security.js` | Shared response headers and safe error handling. | Retain conditionally: shared API behavior. |
| `server/src/models/auditLogModel.js` | Audit schema, retention and model mutation guards. | Retain; database enforcement unverified. |
| `server/src/models/contentModels.js` | Shared visitor/CMS records and message schema. | Hold for compatibility and visitor integration decisions. |
| `server/src/models/userRoleModel.js` | Users, roles, sessions and recovery models. | Retain; existing-record verification outstanding. |
| `server/src/routes/auth.js` | Login, sessions and password actions. | Retain; security and database blockers remain. |
| `server/src/routes/content.js` | Mixed public content, visitor contact and CMS-fed APIs. | Hold: separate visitor-facing changes and verify dependencies. |
| `server/src/routes/health.js` | Shared database-aware health endpoint. | Retain conditionally: deployment behavior changed. |
| `server/src/services/auditService.js` | Audit creation and secret redaction. | Retain; atomicity remains blocked. |
| `server/src/utils/crypto.js` | Password, session and MFA helpers. | Retain; legacy MFA compatibility needs verification. |
| `server/test/health.test.js` | Shared health checks. | Retain with health change. |
| `server/tests/app.test.js` | Shared app and protected-route tests. | Retain. |

## Tracked deletions

| Path | Purpose and CMS relationship | Decision |
| --- | --- | --- |
| `docs/Repo review for Mridusa (Kendrapara).pdf` | Internal review document, not a CMS deliverable. | Retain working-tree deletion; it remains in history. |
| `docs/Repo review for Mridusa (Kendrapara) v2.pdf` | Internal review document, not a CMS deliverable. | Retain working-tree deletion; it remains in history. |
| `docs/Software Development SOP.pdf` | Required project procedure, not itself an internal review PDF. | Hold deletion for owner decision; do not silently treat it as an internal review. Original remains untouched. |

## Admin frontend

Every path in this section is CMS-specific and a retention candidate, subject
to the workflow and security gaps in the tracker.

| Path | Purpose |
| --- | --- |
| `client/src/admin/AdminApp.jsx` | Session, layout and navigation shell. |
| `client/src/admin/AdminDashboard.jsx` | Role dashboard selection. |
| `client/src/admin/AdminLogin.jsx` | Login and MFA entry. |
| `client/src/admin/AdminRecordForm.jsx` | Content form and media upload. |
| `client/src/admin/AdminRecordTable.jsx` | Record rows and actions. |
| `client/src/admin/AdminWorkspace.jsx` | CMS workspaces and user integration. |
| `client/src/admin/admin-components.css` | Shared admin component styling. |
| `client/src/admin/admin-dashboard.css` | Dashboard styling. |
| `client/src/admin/admin-extras.css` | Additional admin styling. |
| `client/src/admin/admin-layout.css` | Responsive admin shell styling. |
| `client/src/admin/admin-login.css` | Login styling. |
| `client/src/admin/admin.css` | Base admin styling. |
| `client/src/admin/adminApi.js` | Admin request and upload helper. |
| `client/src/admin/components/AdminConfirmDialog.jsx` | Confirmation dialog. |
| `client/src/admin/components/AdminDashboardError.jsx` | Dashboard failure and retry. |
| `client/src/admin/components/AdminEmptyState.jsx` | Empty-state component. |
| `client/src/admin/components/AdminField.jsx` | Form field controls. |
| `client/src/admin/components/AdminListControls.jsx` | List search, sort and filters. |
| `client/src/admin/components/AdminNavGroup.jsx` | Sidebar group. |
| `client/src/admin/components/AdminNavItem.jsx` | Sidebar item. |
| `client/src/admin/components/AdminNotifications.jsx` | Admin notifications. |
| `client/src/admin/components/AdminPageHeader.jsx` | Page heading. |
| `client/src/admin/components/AdminPagination.jsx` | Pagination controls. |
| `client/src/admin/components/AdminSidebar.jsx` | Responsive sidebar. |
| `client/src/admin/components/AdminSkeleton.jsx` | Loading placeholders. |
| `client/src/admin/components/AdminTopbar.jsx` | Topbar and MFA status. |
| `client/src/admin/components/AdminUserProfile.jsx` | Profile and logout. |
| `client/src/admin/components/RolePermissionSummary.jsx` | Role permission summary. |
| `client/src/admin/components/UserForm.jsx` | User account form. |
| `client/src/admin/components/UserManagement.jsx` | User management workspace. |
| `client/src/admin/dashboardIcons.jsx` | Dashboard icons. |
| `client/src/admin/dashboards/AssociationAdminDashboard.jsx` | Association dashboard. |
| `client/src/admin/dashboards/CoachDashboard.jsx` | Coach dashboard. |
| `client/src/admin/dashboards/MediaVolunteerDashboard.jsx` | Media Volunteer dashboard. |
| `client/src/admin/dashboards/OfficeHelperDashboard.jsx` | Office Helper dashboard. |
| `client/src/admin/dashboards/PlatformAdminDashboard.jsx` | Platform Admin dashboard. |
| `client/src/admin/menuConfig.js` | Permission-aware menu definitions. |
| `client/src/admin/menuIcons.jsx` | Menu icons. |
| `client/src/admin/sections.js` | CMS collection field definitions. |
| `client/src/admin/singleSections.js` | Singleton fields and choices. |
| `client/src/admin/useAdminFilters.js` | List filter options; silent failure remains a gap. |
| `client/src/admin/useDashboardStats.js` | Dashboard counts and failures. |

## CMS documentation and browser checks

| Path | Purpose and CMS relationship | Decision |
| --- | --- | --- |
| `docs/EMAIL_CONFIGURATION.md` | Account email configuration guide. | Retain. |
| `docs/MASTER_PROJECT_TRACKER.md` | CMS status, evidence and blockers. | Retain. |
| `docs/MEDIA_CONFIGURATION.md` | Media adapter configuration guide. | Retain. |
| `docs/CMS_CHECKPOINT_FILE_REVIEW.md` | This requested path inventory. | Retain for review. |
| `scripts/verify-admin-browser.mjs` | Mocked role, session and account Chromium checks. | Retain. |
| `scripts/verify-admin-dashboard-browser.mjs` | Mocked dashboard retry checks. | Retain. |
| `scripts/verify-admin-workspace-browser.mjs` | Mocked workspace checks. | Retain. |

## CMS backend and operational helpers

All paths below are CMS/backend-related retention candidates, except that
provider integrations and shared models require the integration review above.

| Path | Purpose |
| --- | --- |
| `server/src/config/shutdown.js` | Graceful server/database shutdown. |
| `server/src/middleware/compression.js` | Shared response compression. |
| `server/src/models/contentRules.js` | CMS field validation. |
| `server/src/models/sitePageModels.js` | Shared singleton content models. |
| `server/src/routes/adminMfa.js` | Platform MFA status endpoint. |
| `server/src/routes/authAdmin.js` | Admin routes and initial role/account seeding. |
| `server/src/routes/authRead.js` | Message inbox and audit reads. |
| `server/src/routes/authRoles.js` | Role management. |
| `server/src/routes/contentAdmin.js` | Permission-gated CMS content actions. |
| `server/src/routes/contentAdminHelpers.js` | Content mapping, validation and auditing. |
| `server/src/routes/media.js` | Permission-gated image uploads. |
| `server/src/routes/mfaRecoveryRouter.js` | Fail-closed recovery endpoint. |
| `server/src/routes/mfaRoutes.js` | MFA enrolment and replacement. |
| `server/src/routes/passwordRecovery.js` | Password and account setup tokens. |
| `server/src/routes/userAdmin.js` | User management actions. |
| `server/src/routes/userAdminHelpers.js` | User guards and effective permissions. |
| `server/src/scripts/auditAccounts.js` | Operator account consistency check. |
| `server/src/scripts/mfaReset.js` | Operator MFA reset command. |
| `server/src/scripts/scriptSupport.js` | Operator script support. |
| `server/src/services/accountAudit.js` | Account consistency checks. |
| `server/src/services/emailAdapter.js` | SMTP email adapter. |
| `server/src/services/loginAttempts.js` | Timestamped MongoDB attempt reservations; database verification pending. |
| `server/src/services/mediaAdapter.js` | Cloudinary upload adapter. |
| `server/src/services/mfaReset.js` | Operator MFA reset service. |
| `server/src/services/operatorKey.js` | Operator key management. |
| `server/src/services/rolePermissionService.js` | Effective role unions. |
| `server/src/utils/authPolicy.js` | Authentication and authorization policy. |
| `server/src/utils/mfaTicket.js` | MFA setup/replacement tickets. |
| `server/src/utils/rolePermissions.js` | Default role permission sets. |

## Tests and isolated fixtures

All paths below are CMS/backend verification retention candidates. Tests using
mocked storage do not establish database-backed security. Database suites are
skipped without an explicitly approved isolated database.

| Path | Purpose |
| --- | --- |
| `server/tests/adminLists.test.js` | Admin list/search/filter checks. |
| `server/tests/adminMfaStatus.test.js` | Platform MFA status access. |
| `server/tests/authPolicy.test.js` | Authentication policy units. |
| `server/tests/authSecurity.test.js` | Isolated database authentication suite. |
| `server/tests/contentMapping.test.js` | Public/CMS content mapping. |
| `server/tests/contentRules.test.js` | Content rules and safe save errors. |
| `server/tests/contentValidation.test.js` | Content schema/field validation. |
| `server/tests/crypto.test.js` | Authentication helper correctness. |
| `server/tests/emailAdapter.test.js` | Mock email and account setup. |
| `server/tests/foundation.test.js` | Foundation, audit and configuration checks. |
| `server/tests/helpers/accounts.js` | Mock account/session fixtures. |
| `server/tests/helpers/http.js` | Local HTTP test helper. |
| `server/tests/helpers/roleFixtures.js` | Scoped database fixture setup and cleanup. |
| `server/tests/helpers/testDatabase.js` | Dedicated test-database guard. |
| `server/tests/loginAttempts.test.js` | Simulated rolling lockout and reservation tests. |
| `server/tests/mediaAdapter.test.js` | Mock media provider and audit failures. |
| `server/tests/mfaPolicy.test.js` | Mock MFA login and reset cases. |
| `server/tests/mfaRecovery.test.js` | Fail-closed MFA recovery. |
| `server/tests/operatorKey.test.js` | Operator key file checks. |
| `server/tests/permissionGate.test.js` | Direct HTTP default-role gates using mocks. |
| `server/tests/roleFixtures.test.js` | Fixture isolation and cleanup safeguards. |
| `server/tests/rolePermissions.test.js` | Isolated database role suite. |
| `server/tests/security.test.js` | Session, account, permission and reset checks. |
| `server/tests/testDatabase.test.js` | Database-guard tests with placeholder credentials. |
| `server/tests/userPermissions.test.js` | Role unions, delegation and audit failures. |
