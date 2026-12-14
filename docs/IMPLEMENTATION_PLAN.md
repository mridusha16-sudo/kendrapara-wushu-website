# Implementation milestones

## Phase 6: Project setup and quality gates

**Status: implemented on the feature branch; local CI passed; GitHub PR/CI
review pending**

- Preserve the existing client/server split and the current visitor UI.
- Establish persistent repository rules, current project documentation,
  formatting, lint, test, and root CI commands.
- Run the same root CI command locally and in GitHub Actions.
- Add ISO date ranges, optimised WebP media references, safe URL validation,
  accessible navigation/form controls, persistent theme preference, the
  unified sponsor collection, and the approved three-tier teacher hierarchy.

## Milestone 1: Visitor-facing website

**Status: implemented on the feature branch; local CI passed; content remains
subject to association verification**

- Deliver the responsive, hash-linked visitor experience: Home, About,
  Disciplines, Training, Gallery, Videos, News and Live Updates, Events,
  Achievements, Explore Dojos, Testimonials, FAQs, Contact Us, navigation, and
  footer.
- Preserve approved visual work, the hero image and “STRENGTH IN MOTION.”
- Use visible placeholders/empty states where verified association records are
  unavailable.
- Keep Sponsors & Partnerships as one combined collection and one homepage
  presentation.
- Do not add admin, authentication, or database-backed content management in
  this milestone.

## Milestone 2: Association content and release review

**Status: pending association input**

- Obtain verified and approved public content for events, news, achievements,
  dojos, gallery, videos, testimonials, FAQs, contact details, and legal text.
- Review accessibility, responsive behavior, content approval, and deployment
  configuration before publication.

## Milestone 3: Backend/API integration

**Status: future work; requires explicit approval**

- Define and review APIs, persistence, provider-independent integrations,
  server-side validation, and error handling against the approved data fields.
- Keep secrets in environment configuration and out of the client bundle.

## Milestone 4: Authentication and administration

**Status: future work; not part of the visitor milestone**

- Implement only after permissions and workflows are approved.
- Enforce each permission on the backend, use permission checks rather than
  role-name conditions, and audit data-changing actions.
