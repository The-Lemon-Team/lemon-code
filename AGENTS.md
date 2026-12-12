# Lemon Code — Agent Guidelines & Project Rules

## Standalone Project Architecture
**Lemon Code** is a fully standalone application:
- **PostgreSQL (`:5432`, `lemon_code_db`)**: configured via `server/.env` (`DATABASE_URL`), with automatic fallback to `.lemon/*.json` when offline.
- **Backend API (`:3070`, NestJS)**: `server/` (`npm run start:api`).
- **Frontend Web (`:4200`, Angular 18)**: `src/` (`npm start`, `/api` proxied to `:3070` via `proxy.conf.json`).
- **Practice & Courses**: `practice/` (JS/TS lab) and `cs-course/` (Computer Science Distilled course, TypeScript + Jest).

## Modal Dialogs Rule
All modal dialogs in this repository must comply with [`.agents/rules/modal-interaction.md`](./.agents/rules/modal-interaction.md):
- **Escape Key (`document:keydown.escape`)**: Closes the open modal.
- **Backdrop / Outside Click**: Closes the modal only when both `mousedown` and `click` originated directly on the backdrop.
- **Close & Cancel**: Explicit close button in the header and cancel button in the footer.
- **State Reset on Close**: Form fields and transient state must be reset cleanly upon closing without saving.
- **Accessibility**: Include `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`.
- **Reusable Directive**: Apply `ModalOverlayDirective` (`appModalOverlay` from `src/app/core/directives/modal-overlay.directive.ts`).

## Angular & SOLID Clean Architecture Rule
All Angular code in this repository must comply with [`.agents/rules/angular-solid-architecture.md`](./.agents/rules/angular-solid-architecture.md):
- **Modern Angular**: Standalone components only, native control flow (`@if`, `@for`, `@switch`), functional `inject()`, `OnPush` change detection.
- **SOLID Compliance**: Strict Smart/Dumb component separation (SRP), directive-based extension (OCP), contract-first interfaces (LSP), focused models (ISP), and reactive service decoupling (DIP).
- **Template Safety**: Never use `/` in attribute class bindings (e.g. `[class.bg-black/5]`); use string expressions or helper methods.
