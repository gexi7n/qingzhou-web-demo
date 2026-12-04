<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI Consistency

Before implementing any new UI element, check whether an existing shared component or semantic design token can be reused.

Do not create page-specific variants of existing product components without an explicit design requirement.

Use the existing design system as the single source of truth for typography, spacing, colors, button sizes, icons and component states.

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
