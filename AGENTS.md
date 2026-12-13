<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Design-first Prototype Scope

### Project Positioning

Qingzhou Web Demo is a high-fidelity interactive prototype. Use it to validate product information architecture, UI and UX design, and end-to-end user workflows. Build a reusable Design System and provide a design reference for production development.

### Implementation Priority

- High-fidelity UI, reusable Design System components, and semantic design tokens.
- Light and dark modes, responsive layouts, and component interaction states.
- Complete user workflows with representative loading, empty, and error states.
- Deterministic mock data for repeatable design validation.

### Scope Control

Keep implementation focused on design validation. Prefer mock data and simulated interactions with realistic state transitions and clear UI feedback. Unless a task explicitly requires them, keep the following outside its scope:

- Real AI API integration.
- Production-grade backend logic or data persistence.
- Complex asynchronous task management or business algorithms.
- Large-scale state management refactoring.
- Infrastructure unnecessary for the prototype.

### Existing Functionality Protection

Preserve existing data, LocalStorage, components, and approved interactions when simplifying the scope of future tasks. Follow the approved design baseline, Design Regression Prevention, and Layout & Overflow Regression Protection below.

### Acceptance Principle

Judge design tasks by visual fidelity, interaction completeness, component consistency, responsive behavior, and Design System compliance. Keep production implementation outside the acceptance criteria unless the task explicitly includes it. Use the simplest implementation that supports the required design validation.

## UI Consistency

Before implementing any new UI element, check whether an existing shared component or semantic design token can be reused.

Do not create page-specific variants of existing product components without an explicit design requirement.

Use the existing design system as the single source of truth for typography, spacing, colors, button sizes, icons and component states.

## Internationalization Readiness

Qingzhou serves the Chinese market, and Sive serves the international market. Design the shared design system and UI components for future support of `zh-CN` and `en-US`. English remains the primary design language for the current demo.

When adding UI components or pages:

- Reuse the project's existing internationalization mechanism where one is available.
- Keep reusable UI copy separate from business logic and give repeated strings a single source.
- Use stable identifiers for business states and data. Keep display labels separate from those identifiers.
- Let buttons, labels, and menu items fit their content. Avoid fixed layouts that depend on the length of English copy.
- Keep date, time, and number formatting ready for locale-aware formatting.
- Support Chinese characters, punctuation, and input method composition.

Keep shared components language-agnostic. Accept labels, placeholders, tooltips, empty-state copy, and feedback messages through props or shared locale resources. Reuse the same component across languages.

Treat UI language, meeting content language, and AI-generated content language as independent settings. A future UI language change must preserve saved meeting names, summaries, transcripts, action items, consultant reports, and AI conversations.

### Planned Task · DS 04 — Internationalization & Localization

- Audit the existing internationalization implementation.
- Define the localization resource structure and product terminology.
- Add English and Simplified Chinese support for `en-US` and `zh-CN`.
- Define locale-aware date and time formatting and Chinese typography.
- Add the language switcher and Chinese demo meeting fixtures.
- Verify responsive layouts in both locales.

Schedule this work separately from ongoing Meeting Detail tasks. The current demo keeps its approved English UI. Global internationalization changes, page translations, and new localization dependencies are deferred to the dedicated task.

## Design Regression Prevention

Treat approved components, page layouts, and interactions as the design baseline. Preserve approved variants, dimensions, spacing, colors, and interaction states unless the current task explicitly changes them. Get user approval for unrelated design changes. Avoid local style overrides and temporary CSS workarounds.

Before implementation, read `docs/design-system.md`, inspect the relevant shared components and their `/design-system` examples, and identify which approved designs the change could affect.

During implementation, reuse shared components and semantic tokens. Keep business state separate from UI state. Handle active, selected, hover, focus, and disabled independently so data and navigation changes cannot implicitly restyle approved components.

After implementation, verify applicable default, hover, active or selected, focus or focus-visible, and disabled states in both themes and at responsive widths. Recheck existing interactions. Use the existing browser test tooling to add a targeted regression check when available.

If a task explicitly changes an approved shared component, document why and list the affected components and pages. Update the Component Gallery and design-system documentation, and disclose the change in the completion report.

### Layout & Overflow Regression Protection

Preserve approved scroll container ownership. Let dynamic content grow in normal flow. Keep fixed heights and overflow clipping for deliberately bounded or cropped UI, such as dialog viewports and avatar images. Fix overflowing content at its source instead of masking it with a fixed height or `overflow-hidden`.

When adding list states, verify height changes and scroll reachability with empty, single, multiple, and large lists. Check long text and wrapped metadata across available widths, including when a side panel is open. Verify that the last row and its controls are fully accessible and that decorative and assistive elements do not extend the document scroll range. Add a targeted regression check using the existing browser tooling when available.

## Task Scope

Only modify files and components relevant to the current task.

Avoid unrelated refactoring and unrequested feature development.

Preserve previously approved UI layouts and existing business logic.

## Keyboard shortcuts

Handle shortcuts in local context first: open dialogs, menus and popovers, then focused editors and form fields, then page shortcuts, then global shortcuts. Global handlers must run in the bubble phase and use the shared shortcut guard. Check defaultPrevented, composition, the event target and current focus before adding a global mapping. Verify any new mapping against document editing and ordinary inputs.

## Verification

Run relevant code checks and functional tests.

Do not generate acceptance screenshots, videos or visual reports unless explicitly requested.

Provide a concise completion summary, verification results and known issues.

Do not mark unexecuted checks as passed.

## Git & Deployment

Do not automatically commit, push, deploy, publish, create pull requests or trigger remote deployments.

Keep changes in the local workspace.

Wait for explicit user approval before performing any Git publication or deployment operation.

## Component Reuse First

Inspect approved design documentation, the Component Gallery and existing shared primitives and business components before every new or modified page. Reuse or minimally extend a component with the same semantics. Component Reuse Verification is part of completion: identify actual imports and exercise existing callers alongside the new context.

Reuse approved responsive interactions. Below 36rem of toolbar content width, put search on its own row and use a staged filter Sheet and a sort control. Keep Apply, Reset, cancellation and focus return consistent. Simple search/sort/view controls can use two explicit rows. Avoid parallel page-specific rows, completion controls, filters, avatars or dialogs.
