# Qingzhou design system

Use the shared shadcn/ui components and the Lime theme with a neutral base. Apply semantic tokens in light and dark mode. System mode follows the operating system through the existing theme provider.

## Page layout and type

Use [PageContainer and PageHeader](../src/components/layout/page-layout.tsx). The workspace shell supplies the default container. Pages render their own header with `<PageHeader title="Meetings" actions={…} />`. Omit `actions` on pages that have no primary action.

| Element                    | Size and spacing                                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Workspace container        | 24px top padding and 16px, 24px, or 32px horizontal padding at base, sm, and lg. Content max width is 960px.                  |
| Workspace title            | 24px semibold with a 32px line height. Allow long titles and actions to wrap.                                                 |
| Workspace header           | Center the title and actions vertically. Use 16px from the header to the next content block, and 8px between actions.         |
| Meeting document container | Use `layout="document"` for the meeting workspace. It keeps the 900px reading layout and its existing responsive gutters.     |
| Meeting document type      | 28px semibold title with 36px line height, 12px metadata, and 14px body copy. Preserve the document renderer’s heading scale. |

## Buttons

Use [Button](../src/components/ui/button.tsx) with its existing variants. `default` is the Lime primary action. Use `secondary`, `outline`, `ghost`, `soft` and `destructive` for the corresponding hierarchy and action type.

| Use                              | API                                                    | Size                                                                           |
| -------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Standard and page header actions | `size="default"`                                       | 36px high, 14px medium, 16px icon                                              |
| Compact text toolbar action      | `size="compact"`                                       | 32px high, 13px medium, 16px leading icon                                      |
| Icon action                      | `<IconActionButton label="Edit">…</IconActionButton>`  | 32 × 32px, 16px icon                                                           |
| AI or warning Soft action        | `variant="soft" softTone="lime"` or `softTone="amber"` | 32px high, 12px horizontal padding, 13px medium, 16px icon, 6px gap and radius |

The standard, compact and icon buttons use the shared `rounded-md` radius token. Soft uses the approved 6px radius, a tinted hover, and no border or shadow. Use the shared focus and disabled states. The compact disclosure chevron may be smaller than the leading icon. Existing contextual sizes such as `sm` and `xs` remain available for established controls outside page toolbars.

Use [IconActionButton](../src/components/shared/icon-action-button.tsx) for ghost icon actions. Pass an accessible `label` and optionally a shorter `tooltip`. The component can serve as the child of a Radix menu trigger.

## Semantic colors

[Global theme tokens](../src/app/globals.css) define the following roles. Use these roles through the shared variant or component.

| Role            | Tokens                                                                   | Light values          |
| --------------- | ------------------------------------------------------------------------ | --------------------- |
| AI Soft         | `--ai-soft-bg`, `--ai-soft-foreground`, `--ai-soft-hover`                | Lime 100, 800, 200    |
| Warning Soft    | `--warning-soft-bg`, `--warning-soft-foreground`, `--warning-soft-hover` | Amber 100, 800, 200   |
| Favorite Active | `--favorite-active`                                                      | Yellow 500, `#EAB308` |

Clarify uses the Warning Soft hover token for the pending-count background. Meeting-status badges use the dedicated `warning`, `warning-bg`, `muted` and `destructive` roles.

## Product components

- [FavoriteButton and FavoriteIcon](../src/components/shared/favorite-button.tsx) use a neutral outline Star by default. Selected stars use Favorite Active for both fill and stroke. Use FavoriteButton for a standalone toggle, and FavoriteIcon inside an existing menu item or Favorites navigation link.
- [ParticipantAvatar and ParticipantAvatars](../src/components/meetings/participant-avatars.tsx) use the participant’s workspace ID and tone for stable colors, an 18px avatar or initial fallback, a 2px overlap in groups, and a `+N` indicator after the first three. Use the same avatar in the participant popover. The consuming page owns the trigger and interaction.
- [StatusBadge](../src/components/meetings/status-badge.tsx) renders Needs Clarification, Processing, and Failed from the existing meeting status. Completed meetings have no badge. Meeting Detail presents pending clarification in the Summary toolbar and uses the shared badge for Processing and Failed.

## Meeting Detail composition

The Summary toolbar places Refine summary and Clarify on the left with an 8px gap, and document actions on the right. Keep its transparent background, 16px above, 24px below, and the tabs underline. Header actions place neutral outline Ask AI before a vertical separator, then Share, Favorite and More. Collection membership metadata uses plain text for one collection and a read-only popover for multiple collections.

### Summary document editing

[DocumentEditor](../src/components/shared/document-editor/document-editor.tsx) replaces the Summary toolbar with Editing summary, Cancel and Save changes during inline editing. It shares typography with [DocumentContent](../src/components/shared/document-editor/document-content.tsx), including heading sizes, body line height, the 800px width and list indentation. The editing surface uses the same background and scroll container as reading.

Tiptap manages text editing, list commands and undo/redo. The saved value remains Markdown. Transcript references and action links are protected inline nodes with their original Markdown and destination intact. A document with unsupported Markdown (such as tables or raw HTML) remains readable through the existing renderer. The editor validates the Markdown round trip before opening and again before saving. The gallery example edits an independent document.

### Transcript controls

[CompactAudioPlayer](../src/components/meetings/detail/compact-audio-player.tsx) keeps rewind, play or pause, forward, elapsed time, the Radix progress slider, duration and speed on one row when space allows. Use the muted surface with an 8px radius, 12px horizontal padding, 8px gaps and a 60px height at full width. The Lime play button is 36px and circular. The 32px Ghost seek buttons use Tabler's Rewind Backward 15 and Rewind Forward 15 SVGs at 24px with a 1.5px stroke in Foreground. The 4px track uses Primary for elapsed progress and Border for the rest. The Ghost speed trigger is a fixed 72 × 32px with tabular numerals and a fixed chevron position. Elapsed time and duration use tabular numerals and reserve equal widths based on the formatted duration. The compact Demo information trigger explains simulated playback on hover and keyboard focus. Controls wrap with the available container width.

The Transcript toolbar sits 16px below the player and 24px above the segments. Keep the 32px search and speaker filter on the left and the Edit transcript icon action on the right. The desktop search is 220px wide. The [Audio player example](../src/components/design-system/examples.tsx) runs the same component with local position state.

[TranscriptSegmentRow](../src/components/meetings/detail/transcript-segment.tsx) uses the 28px shared participant avatar with the existing person tone, or a neutral fallback for an unidentified speaker. Segments use 12px padding, 8px vertical spacing, an 8px radius, and the same 14px / 1.7 body style as the Summary. The row and the player share one simulation controller. Idle is transparent, playing uses a light Primary tint and the semantic foreground accent for playback controls, and paused or positioned uses a lighter tint. Positioning keeps the transport state, while a segment’s Play jumps to its start and resumes continuous playback.

### Transcript editing

Transcript editing keeps the same speaker, timestamp and playback controls. A local sticky toolbar shows the modified segment count and uses 32px Ghost and Primary buttons for Cancel and Save changes. The shared [SoftTextarea](../src/components/ui/soft-textarea.tsx) uses the Muted surface in both themes, with a slightly stronger hover tint. Its 12px horizontal padding, 8px vertical padding, 6px corners, and 1px border stay fixed. Focus changes the border to the Ring token. The field uses the reading typography (14px / 1.7) and grows with multiline text, including padding and border. The save action requires at least one edit and text in every segment. Search and speaker filters are suspended during editing and restored on exit.

The discard AlertDialog protects unsaved changes. The save Dialog allows returning to the draft, saving the transcript alone, or saving and regenerating the mock summary. The [Transcript editing example](../src/components/design-system/examples.tsx) uses the same editor and dialogs with independent sample data.

### Source citations

[SourceCitation](../src/components/meetings/detail/source-citation.tsx) uses a 20px inline timestamp with a 12px Clock icon, 6px horizontal padding, a 4px gap and tabular numerals. Use Muted for the default surface and Lime Soft for the active source. Multiple timestamps may appear inline. Missing sources show Source unavailable without a navigation control.

The 340px preview uses the Popover surface, the shared person avatar, and the latest saved transcript excerpt. It opens after 300ms on hover, closes after 150ms on pointer exit, and opens on keyboard focus. Summary citations position the shared player without starting playback. The temporary Neutral Soft Back to summary action stays visible in the local Transcript toolbar. Both it and the Summary tab return to the original citation or its paragraph, using the saved scroll position as a fallback. The paragraph receives a 1.5-second tint, with no fade when reduced motion is enabled. The return restores transcript filters.

### Meeting action items

Use a compact 180px progress group and an inline All, Open and Completed filter, with counts from the meeting's task records. The progress track is 4px tall. The All filter places open items first and keeps the completed group collapsed by default. Direct links to completed items expand the group.

[ActionItemRow](../src/components/meetings/detail/action-item-row.tsx) uses an accessible circular 24px completion control, a 14px medium title and wrapping 12px metadata. Rows have 12px vertical padding, 8px spacing and no dividers. The assignee uses the shared 20px person avatar. Due dates use the local calendar day, Warning for Today and Destructive for overdue open items. A completed item strikes through its title and retains its metadata. Show View source in the metadata when the linked segment exists.

[ActionItemEditor](../src/components/meetings/detail/action-item-editor.tsx) is shared by create and edit. Use one muted inline form at a time. The title and auto-resizing description share a single bordered Background surface. Below it, 32px content-width assignee and date controls sit opposite Cancel and Save, with 8px gaps and responsive wrapping. The row menu contains Edit and Delete, and deletion uses an AlertDialog. The assignee popover lists meeting participants before other workspace people. The due date popover uses a local date input and Today, Tomorrow and Next week shortcuts. Next week selects the next Monday. Draft changes use the shared discard confirmation. New tasks have no transcript source until an existing workflow supplies one.

## DS 01 audit

| Area                                      | Finding addressed                                                                                                                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Meetings, Collections and AI Chats        | Page titles and top padding had diverged from the Meetings baseline. The shared header now governs title size, alignment and spacing. Page actions use standard button sizing.           |
| Action Items, Insights and Shared with me | Placeholder headings used larger typography and extra bottom margin. They now use the same header while retaining their existing content and navigation.                                 |
| Meeting lists, Favorites and detail       | The list menu and Collections shortcut used hearts. Collections and chat row actions used different icon sizes and tooltip coverage. Shared icons and controls now render these actions. |
| Participants and meeting status           | The avatar popover used separate initials and neutral colors. It now uses the same participant primitive. Meeting status has a dedicated shared badge, with the existing display rules.  |

The Summary editing toolbar stays pinned in the document scroll container. Select text to open the formatting toolbar. It uses the Popover surface and neutral active states for block type, bold, italic, strikethrough, and ordinary links. The link popover preserves the selection. Protected transcript and action references stay outside ordinary link editing.

## Keyboard shortcut context

Resolve shortcuts in this order: active dialogs, menus and popovers; the focused editor or form field; page-level handlers; global handlers. Global handlers run in the bubble phase and use the shared context guard before acting. Leave consumed events, composition input, and focused editable controls to their local handler.

In the Summary editor, Mod+B and Mod+I format text, Mod+Shift+S toggles strikethrough, Mod+K opens the ordinary link editor, and Mod+S saves a valid draft. Outside local contexts, Mod+B toggles the sidebar and Mod+K opens workspace search. Mod uses Command on macOS and Control on Windows. Use Alt+F10 to focus the floating toolbar and Escape to dismiss it.
