# Lemon Code — Gemini & Antigravity Rules

See [AGENTS.md](./AGENTS.md) and [`.agents/rules/modal-interaction.md`](./.agents/rules/modal-interaction.md) for full project standards and rules.

### Standalone Stack
- **PostgreSQL**: `:5432` (`lemon_code_db`, optional with `.lemon/*.json` fallback)
- **NestJS API**: `:3070` (`npm run start:api`)
- **Angular Web**: `:4200` (`npm start`)

### Modal Dialogs
All modal dialog components must implement:
1. Outside / Backdrop click dismissal with mousedown origin tracking.
2. Escape key dismissal.
3. Clean state and form reset on dismiss/cancel.
4. Proper accessibility attributes (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`).
5. The `ModalOverlayDirective` (`appModalOverlay` from `src/app/core/directives/modal-overlay.directive.ts`).

### Angular & SOLID Standards
All Angular components must follow [`.agents/rules/angular-solid-architecture.md`](./.agents/rules/angular-solid-architecture.md):
- Standalone components only, native `@if`/`@for`, `inject()`, `ChangeDetectionStrategy.OnPush`.
- Strict SOLID decomposition, Smart/Dumb architecture, safe template class syntax (no `/` in property bindings).
