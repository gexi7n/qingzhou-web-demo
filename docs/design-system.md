# Qingzhou design system

Task 03.F · 2026-12-13 UTC · v1.1 — Global AI Chats Baseline

Completed — Design Frozen。Git Release Pending；Deployment Not authorized；Figma Sync Pending；DS 04 Gate C Pending。 冻结资料。

Use the shared shadcn/ui components and the Lime theme with a neutral base. Apply semantic tokens in light and dark mode. System mode follows the operating system through the existing theme provider.

## Design by Code First

For each XD-approved Web task, reuse shared React components, semantic tokens, and Geist + Noto Sans SC. Check the affected desktop and mobile layouts in Light and Dark, in zh-CN and en-US, using the approved terminology and both Golden Demo meetings. Update the affected `/design-system` Gallery examples, shared specifications, documentation and locale resources alongside the code.

Record verified changes at task handoff. DS 05 — Design System Incremental Sync starts after XD confirms that all planned Web features for this round are complete. Pending sync register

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

The Summary toolbar places Refine summary and Clarify on the left with an 8px gap, and document actions on the right. Keep its transparent background, 16px above, 24px below, and the tabs underline. Header actions place neutral outline Ask AI before a vertical separator, then Share, Favorite and More. Collection membership metadata uses plain text for one collection and a read-only popover for multiple collections. Its trigger uses a dotted text underline for keyboard focus, with a system outline in forced colors.

### Meeting share dialog

The existing Share icon opens the shared, 512px Dialog. Share meeting and Sharing preview use the same header with mode-specific descriptions. Keep this header and the 32px Back to settings or Preview and Copy link footer outside the single vertical scroll region. The body grows with its content up to the viewport limit, with space after the last section. Focus the title on open and when switching modes. A static DialogTitle with tabIndex −1 receives programmatic focus without a visible outline. Interactive controls retain their focus-visible indicator. Shared buttons retain their keyboard focus ring.

Select Summary by default when available. Offer Meeting Health, individual ready Consultant Reports, Action Items, and Transcript as explicit choices. Disable unavailable sections and reports. Use stable IDs for selection and keep labels separate. The expandable Consultant Reports row fills its width on hover, with separate checkbox and expand controls on a common center line. Link access uses a 36px native select with 12px side insets and one 16px Muted Foreground chevron. Show the transcript notice when selected. Keep preview text selectable and apply the same citation visibility rules as the recipient page.

New settings start at Restricted. Anyone with the link enables Copy link when the selection is valid. Copying saves the selected IDs and a filtered snapshot in browser-local demo storage. Reopen the dialog to review the settings, or use Turn off demo link to remove the snapshot. Use the shared Toast viewport above the dialog to announce clipboard success or failure without moving the document, footer, or keyboard focus.

### Shared meeting

The [recipient demo](/shared-meeting/demo) uses a lightweight Qingzhou header, the 900px document container, and a footer in the reading flow. Align the 32px Primary Try Qingzhou link with the document's right edge and open the brand site in a new tab. Share Meeting Detail's metadata formatting, such as Dec 3, 2026 · 2:00 PM · 45 min. A single valid section opens directly. Multiple sections use the existing underline tabs in Summary, Insights, Action Items, Transcript order. Group health and selected ready reports under Insights and omit either subsection when it is outside the shared scope.

Reuse the same read-only components in the dialog preview and recipient view. Show saved Summary and report documents with the existing typography, health scores with MeetingHealthOverview, and action items and transcripts with their shared rows in read-only mode. Enable source previews, jumps, and return navigation only when the cited segment exists in the selected transcript. The transcript has no playback controls.

**Citation visibility and punctuation.** When the share excludes the transcript, remove citations and their labels from the shared Markdown projection. Normalize spaces at the removed citation boundary and keep one sentence terminator when the same single mark appears on both sides of a legacy citation. Preserve authored runs of punctuation, including ellipses, and keep the saved document intact. When the transcript is selected, retain valid citations and use the existing placement and navigation rules. Apply the same projection in Share Dialog Preview and the recipient view.

The recipient reads only the filtered snapshot and never loads workspace records. Local demo links store the lookup in the URL fragment and open only in a browser with the matching snapshot. Public sample variants use fictional fixtures. Disabled, missing, and invalid snapshots show the same unavailable screen. The Component Gallery uses independent sample scopes and temporary dialog settings.

### Meeting and document export

Use Export meeting in the meeting menu, Export summary in the Summary menu, and Export report in the open report menu. Share report opens the existing share dialog with only that report selected and keeps its demo link settings separate from the meeting link.

Export uses the shared dialog layout with a scrollable body and a footer outside the scroll region. Format cards share the selectable-card states and act as a single radio group. Default to PDF. Display the extension separately from the editable file name and keep that name when the format changes. The Gallery includes meeting and document scopes with independent fixtures.

Meeting export defaults to Summary and uses the shared selection rows for health, ready reports, actions, and transcript. Document export locks the current document. Combine the selected sections in reading order using saved content. Include meeting details by default. Source timestamps are optional readable values for selected sections. Apply shared citation punctuation handling and remove navigation targets. Markdown and Plain text download files. PDF and Word are simulations. Keep settings on failure and show progress and outcomes through the loading button and shared Toast.

### In-context AI workspace

[MeetingAssistantPanel](../src/components/assistant/meeting-assistant-panel.tsx) hosts Ask AI, Refine summary, and Clarification in one panel. The header uses a text-only AI Assistant title with a 12px Muted subtitle for the active conversation type. Keep the 32px Ghost actions in this order: History, New chat for Ask AI, Open in AI Chats when the Ask AI conversation can open with its saved messages, a vertical separator, and Close. History groups records by type. Untyped records appear under Previous conversations, where saved messages and proposal review stay accessible.

**Conversation type and task isolation.** Each entry selects its own conversation for the current Meeting ID and intent (`ask`, `refine-summary`, or `clarification`). The first submitted message creates a typed record. Messages, composer drafts, response status, and scroll positions stay with their conversation. Ask AI can start another chat without interrupting a task. Keep existing untyped conversations intact.

**Shared meeting context.** Read the current meeting, saved Summary, Transcript and confirmed clarifications from the same meeting record. Keep proposals in their originating task conversation and apply them through the existing review flow. The Gallery demonstrates conversation switching and context-aware header actions with independent examples.

Use Background and a 1px left Border. The dock starts at 420px and can grow from 360px to 640px while reserving at least 520px for the meeting viewport. Calculate available width from the workspace after the Sidebar takes its space. Drag the left separator or use Left and Right arrows to move it. Home and End select the available limits. Save the chosen width as a local browser preference. When both columns cannot fit, use the accessible right Sheet with modal focus and Escape dismissal.

The Meeting Detail viewport retains document scrolling. Give the assistant its own conversation scroll region with 20px horizontal padding, 16px top and 20px bottom padding. The header and composer stay outside that region. Render the existing clarification flow inside the conversation region so its content can grow without a second vertical scroller. The gallery previews default, wide and narrow layouts with independent sample content.

#### Chat presentation and interaction

Use a 44px Lime Soft Sparkles mark, a 20px semibold title, and 14px Muted copy for the Ask AI empty state. Center the group when room permits and let it scroll with the thread at short heights. Suggested questions are borderless rows with 16px leading icons, 14px ArrowUpRight icons, and a Muted hover background. Choosing a row fills and focuses the composer. Refresh alternates two fixed sets. Use the refine-specific introduction and questions for Refine summary. Show the empty state, helper copy, and suggestions only while the current conversation has zero submitted messages, including when the composer contains an unsent draft. Remove the entire block as soon as the first user message is saved. Keep it hidden during generation, completion, or failure. Refine summary labels the list Suggested refinements. Clarification cards are independent structured messages. The Gallery shows Empty conversation and Active conversation separately.

[ChatComposer](../src/components/chat/chat-composer.tsx) groups a 14px auto-growing textarea and the action row within a 16px radius, 12px padding, and a 1px Border. Focus changes that border to Primary. Use a read-only 24px Muted chip with 12px text and icon. This meeting uses FileText, Refine summary uses FilePenLine, and Clarification uses MessageCircleQuestion. Send is a 32px circular Lime button with an 18px arrow. A disabled send action uses Muted, and busy responses provide Stop. Keep the verification reminder below the composer in 12px Muted. Enter sends, Shift+Enter inserts a line break, and IME composition keeps Enter local to the input.

Right-align user messages on Muted with a 12px radius and padding and a 90% maximum width. Ask AI replies, Refine summary replies and the clarification introduction share the same Sparkles icon and Qingzhou byline in the conversation. Keep the panel title text-only. Keep Qingzhou replies transparent with document typography, valid shared source citations, and a Ghost Copy action. Meeting replies use the existing simulated answer logic. The local delay exposes generating, stopped, and failed feedback. A stopped or offline reply can be retried against the same saved question. Keep replies associated with their originating conversation when the panel closes or a different chat opens. The gallery demonstrates composer, message, and generation states with independent example data.

#### Summary proposal review

Refine summary fills the shared composer with suggestions and creates a simulated draft from the meeting’s saved summary and recorded follow-ups. Show the proposal in its conversation as a bordered document card with a Neutral status badge and Review changes. Keep the full draft in the meeting document viewport.

Review defaults to Proposed and uses the existing Summary document renderer. The sticky 32px toolbar switches between Current and Proposed and offers explicit Discard and Apply changes. Both views preserve the active meeting and leave saved data alone until the user acts. Protect unsaved editor work with the existing navigation guard. Keep the assistant docked when space allows. At overlay widths, reveal the document while reviewing and restore the assistant on return.

**Proposal content retention and discard semantics.** Keep the original proposal Markdown, ID, creation time, change notes, and source references with its conversation through Draft, Reviewing, Applied, Discarded, and Superseded. Reviewing is a temporary preview state. Discard rejects a draft and preserves its content. Generating another draft supersedes earlier drafts of the same task type in that meeting. If the saved record lacks proposal content, omit the review action.

**Historical proposal actions and review.** Draft uses the 32px Primary Review changes action. Discarded and Superseded use Neutral Soft Review again. Applied uses Neutral Soft View proposal. For both Refine summary and Clarification, reuse the existing review mode and default to Proposed. Proposed shows the original historical content and Current shows the latest saved summary. Cancel closes the preview and preserves the card status. Hide Apply changes when applying would leave the summary identical.

Apply checks the saved summary revision and the selected proposal before saving. It updates the summary and that card’s status together, preserving references from the current summary and leaving the original proposal content and other history intact. The gallery demonstrates draft and historical actions with independent sample proposal and document versions.

#### Conversational clarification

Present the introduction, active question, and completed cards together in the conversation. Use a 3px progress bar, a 16px question title, and a Muted evidence surface with the original speaker and shared SourceCitation. Display mock suggestions explicitly as unconfirmed. Confirm requires a candidate or a non-blank custom answer. Previous and the result cards let the reader revisit answers. The question label gives its position. The progress bar and its accessible value show the percentage of questions currently confirmed or skipped, counting each question once. Revisiting a question preserves progress. Reopening it as unresolved removes it from the reviewed count.

The Summary toolbar counts unconfirmed questions, including skipped ones. After the last question is confirmed, use the compact Neutral Soft Clarify entry without a count. The review shows confirmed and skipped outcomes with edit actions. Generate revised summary uses the existing proposal workflow and adds only confirmed answers to the draft. Applying that proposal preserves the original transcript and source references. Discarding it retains the answers. The Gallery uses independent speaker, entity, and decision fixtures.

### Summary document editing

[DocumentEditor](../src/components/shared/document-editor/document-editor.tsx) replaces the Summary toolbar with Editing summary, Cancel and Save changes during inline editing. It shares typography with [DocumentContent](../src/components/shared/document-editor/document-content.tsx), including heading sizes, body line height, the 800px width and list indentation. The editing surface uses the same background and scroll container as reading.

Tiptap manages text editing, list commands and undo/redo. The saved value remains Markdown. Transcript references and action links use atomic inline nodes that preserve the original Markdown and destination. A document with unsupported Markdown (such as tables or raw HTML) remains readable through the existing renderer. The editor validates the Markdown round trip before opening and again before saving. The gallery example edits an independent document.

### Underline tabs

[RadixTabs](../src/components/meetings/detail/tabs.tsx) provides the primary Meeting Detail tabs and retains a compact variant. The [gallery example](../src/components/design-system/examples.tsx) uses the primary variant.

| State | Primary Meeting Detail tab |
| --- | --- |
| Default | Muted Foreground on a transparent background. The transparent 2px bottom border reserves indicator space. |
| Hover | Foreground text on the same transparent background. |
| Active | Medium Foreground text and the 2px bottom indicator using `--assistant-accent`, the existing Lime token. |
| Focus-visible | A dotted underline under the label marks keyboard focus. It can appear on a different tab from the active indicator. The dotted underline leaves the bottom indicator visible and takes up no layout space. Keep the forced-colors outline fallback. |

Arrow keys move focus. Enter or Space selects the focused tab. Pointer activation displays the active indicator alone, even when the browser treats the resulting focus as focus-visible. Programmatic source navigation selects the destination tab and restores focus to the target content with `preventScroll` before or during the existing scroll restoration. Preserve that content focus, the return highlight, and the bottom indicator. The compact variant retains its existing focus treatment. Meeting Detail currently has no disabled tabs.

### Meeting insights

The Meeting Detail Insights tab stacks Meeting Health and Consultant Reports in the existing document container. Separate them with the shared Separator and 32px spacing. Use 18px semibold section headings. About meeting health opens a shared Popover with the three definitions and the AI assessment context.

The Meeting Detail document viewport owns vertical scrolling. Both Insights sections and the reports list grow in normal flow, including when a row changes generation state or a report opens. Let long titles and metadata wrap within the available width. The final row should fit fully above the document's standard bottom padding. Keep visually hidden date and count labels positioned relative to their visible text so they cannot extend the document scroll range.

For layout regressions, verify 0, 1, 2, 4, 10, and 20 reports with ready and mixed states. Check the last row and its controls in both themes, at narrow widths, and with the AI panel open. Preserve intentional clipping and independent scrolling for bounded controls and dialogs.

#### Health visualization

[MeetingHealthOverview](../src/components/meetings/detail/meeting-health.tsx) uses a Card surface, a 1px Border, 12px corners, and 24px padding. At 40rem of available inner container width, use a 36/64 split with a 24px gap and a vertically centered chart. At smaller widths, stack the chart above the metric items. Keep the analysis inside the card with its score. Meetings with only an overall assessment show it below the metric items inside the card, under the “Overall assessment” heading.

The square radar uses a linear 0–5 scale and five neutral grid lines, with ROI at the top, CQ at the bottom right, and DQ at the bottom left. Use dashed axes, the existing Lime accent for the profile and points, and a Primary fill at approximately 12% in light mode and 18% in dark mode. Point and metric focus or hover share a temporary highlight. The chart tooltip shows the full metric name and score. Focus indicators remain visible and the chart geometry stays fixed.

Use a 14px medium metric title, a 20px tabular score, a 12px Muted denominator, and complete 14px analysis at 1.6 line height. Use a 4px static meter with a Muted track in light mode and Border in dark mode. The uniform Lime fill is score ÷ 5. The chart, meter, and visible score use the same source value. Unavailable values omit the point and meter. The gallery shows the wide and narrow layouts and supports both themes through its Appearance control.

#### AI-generated content states

Meeting Health prefers an existing displayable result. Pending appears when a meeting has a non-blank transcript and no displayable result. Unavailable uses a compact Empty section without an action. Failed uses the same card surface with an alert message and a compact Try again button. Retry follows the same generation path as Generate analysis.

Generating uses the same responsive grid, unfilled radar and labeled rows with score, meter, and text skeletons. Announce the loading state through a status message and stop the skeleton pulse and spinner animation under reduced motion. Keep other tabs and the Consultant Reports section usable.

The demo uses a fixed fixture only after a user requests analysis. Request and error state are keyed by meeting ID for the current browser session. A request continues when the user changes tabs or opens a different meeting. Completion saves to the original meeting only if its transcript revision still matches and a displayable result has not appeared. Saved results survive a refresh. In-progress and failed states are session-only. The gallery has interactive previews of all five states using independent local data.

#### Consultant report list and management

Use the shared Empty pattern on a Muted surface with Choose a consultant when the list is empty. With reports, show the muted 12px count and a compact Primary New report button with a 16px Plus. Reports list newest first by creation time.

[ConsultantReportRow](../src/components/meetings/detail/consultant-report-row.tsx) uses a 40px ConsultantAvatar, 12px padding, 8px corners, and a Muted hover surface. Keep an 8px gap between borderless rows. The main button opens the selected Ready report by ID. The separate 32px Ghost menu trigger opens Rename and Delete report. Titles and metadata wrap without shrinking the avatar or menu. Display creation time in the local timezone, adding the year for reports from another year. Expose the full date and time to assistive technology and on hover.

Choose the custom title, generated title, leading document H1, consultant-role title, or Consultant report in that order. Rename writes only the custom title. Delete requires confirmation and targets the selected report ID. The existing persistence path saves both actions and leaves the report in place if deletion fails. Older reports keep their content, reference links, creation time, and existing IDs. The gallery includes a long title and independent examples for multiple reports and an empty list.

#### In-context consultant report

[ConsultantReportDetail](../src/components/meetings/detail/consultant-report-detail.tsx) replaces the Insights overview while the meeting workspace stays mounted. The sticky reading toolbar uses a 32px Neutral Soft Back to insights button and 32px Ghost Copy and More actions. Reuse the report list's menu and management dialogs.

Use a 48px ConsultantAvatar next to a 14px semibold name and 12px muted role. The wrapping 24px semibold title follows the same resolution as the list. Format generation time in the viewer's local timezone. Use the shared Summary document renderer and typography, with locally scrollable wide tables in read-only reports. Omit a leading H1 only when its visible title exactly repeats the report title. Copy the title and full document with readable timestamps for source links. Use a 12px muted notice after the document.

The meeting document viewport owns vertical scrolling. Keep the saved overview offset and the originating report ID for return, using nearby report IDs or the list heading after deletion. Restore focus without scrolling and adjust the viewport only as needed to reveal the anchor. The Gallery provides long content, a long title, a table, the toolbar, and a narrow preview with independent data.

#### Non-blocking consultant report generation

Accepting a request adds a Generating row immediately. It uses the existing 40px avatar and row spacing, a Muted surface, two skeleton lines and a spinner. Animation stops with reduced motion. New report and other meeting tools stay available. Ready restores the standard disclosure and management actions without opening the report or moving focus.

Use the report's analysis topic as its generated title, such as Cost Assumptions and Budget Implications. The demo pairs each topic with a matching recommendation. Let the existing title priority select the user's custom title first and the role-based fallback when a generated title and document heading are unavailable. Apply the rule to new results and keep saved historical titles as written.

Failed reports stay in the list. Show a Destructive text label, an Outline Retry action and Delete report in the menu. Retry keeps the report ID, consultant and creation time and starts a distinct attempt. All three states count toward the section total and sort by creation time.

The existing demo fixture runs in the browser. Results match the original meeting, report and attempt before saving. Browser locks identify live attempts across open tabs where available. Reopening an interrupted local attempt marks it Failed for manual retry. Completion uses the shared toast, and the row remains the primary status indicator. The gallery provides selectable sample list sizes, mixed states, and deterministic success and failure previews using independent example data.

#### Consultant selection

[ConsultantSelector](../src/components/meetings/detail/consultant-selector.tsx) opens from New report and Choose a consultant. It uses the shared Dialog, Radix RadioGroup, ConsultantAvatar, and compact buttons. The dialog is 760px wide where space permits and capped at 85dvh. Only the directory scrolls. Keep the title, close control, and footer outside the scrolling region. Escape, Close, and Cancel dismiss the dialog. Restore focus to the trigger, or the reports heading if the trigger is unavailable during generation.

Group the current registry by expertise, using two columns at 30rem of directory content width and one column below that. The grouping is presentation metadata. Use the registry name, professional role and capability description, and the existing 40px avatar. Use Muted Foreground for capability descriptions. Cards use 12px padding, a 1px Border, and 8px corners. Muted marks hover. Lime Soft, the Primary border, and a circular check mark selection. A separate focus-visible outline keeps selected and keyboard-focused states distinct.

Each open begins with an empty selection. Arrow keys move through and select radio cards. The footer shows the current choice and enables Generate report after selection. Confirm against the active meeting and registered consultant before using the existing mock generation path. Keep the dialog and selection if generation cannot start. The gallery offers default and selected cards, desktop and narrow previews, and local confirmation feedback.

#### Consultant avatars

[ConsultantAvatar](../src/components/meetings/consultant-avatar.tsx) uses the shared Avatar primitive for consultant identity in the selector, report list and expanded report, and generation status. Use circular crops at 20, 24, 32, 40, or 48px with centered cover fit. Stable consultant IDs map to optimized 256 × 256 WebP files in `public/images/consultants`. Each consultant has a matching tinted initial fallback for both themes. Keep the consultant name in adjacent text and treat the image as decorative. Use PersonAvatar for meeting participants.

The six photos were selected individually and downloaded using their official Download free links, then center-cropped and converted to WebP. They are available under the [Unsplash License](https://unsplash.com/license).

| Consultant | Local asset | Original photo and creator |
| --- | --- | --- |
| Lisa | `lisa.webp` | [An abstract image of a curved orange object, ilgmyzin](https://unsplash.com/photos/an-abstract-image-of-a-curved-orange-object-K44nRIzkBZc) |
| Wayne | `wayne.webp` | [Abstract green and yellow blurred motion background, Zoshua Colah](https://unsplash.com/photos/abstract-green-and-yellow-blurred-motion-background-lPbe1xz0oSU) |
| Tony | `tony.webp` | [Abstract flowing red curves, Esma Melike Sezer](https://unsplash.com/photos/abstract-flowing-red-curves-1Sx_DIpBTMY) |
| Lee | `lee.webp` | [An abstract beige background with wavy lines, Pawel Czerwinski](https://unsplash.com/photos/an-abstract-beige-background-with-wavy-lines-Y52vAByM-Sw) |
| Yan | `yan.webp` | [Abstract blue and white organic shapes on light blue background, Irene Demetri](https://unsplash.com/photos/abstract-blue-and-white-organic-shapes-on-light-blue-background-xAh0paqWKSI) |
| Peter | `peter.webp` | [Abstract wave with iridescent gradients, telemann](https://unsplash.com/photos/abstract-wave-with-iridescent-gradients-_A8eyO61as8) |

### Transcript controls

[CompactAudioPlayer](../src/components/meetings/detail/compact-audio-player.tsx) keeps rewind, play or pause, forward, elapsed time, the Radix progress slider, duration and speed on one row when space allows. Use the muted surface with an 8px radius, 12px horizontal padding, 8px gaps and a 60px height at full width. The Lime play button is 36px and circular. The 32px Ghost seek buttons use Tabler's Rewind Backward 15 and Rewind Forward 15 SVGs at 24px with a 1.5px stroke in Foreground. The 4px track uses Primary for elapsed progress and Border for the rest. The Ghost speed trigger is a fixed 72 × 32px with tabular numerals and a fixed chevron position. Elapsed time and duration use tabular numerals and reserve equal widths based on the formatted duration. The compact Demo information trigger explains simulated playback on hover and keyboard focus. Below 28rem of player content width, give the slider a full-width 40px drag surface on its own row. Put elapsed time and duration at opposite ends of the next row. Use equal outer grid columns around the centered transport group: a 44px Play control and two 40px seek controls. Put Demo information on the left (icon-only below 18rem), and a fixed-width speed trigger on the right. Tapping Demo explains the simulation.

The Transcript toolbar sits 16px below the player and 24px above the segments. Keep the 32px search and speaker filter on the left and the Edit transcript icon action on the right. The desktop search is 220px wide. Below 28rem of toolbar space, place full-width search above a row with the speaker filter at the start and Edit at the end. A source return action occupies its own preceding row; Clear filters follows when active. The [Audio player example](../src/components/design-system/examples.tsx) runs the same component with local position state.

[TranscriptSegmentRow](../src/components/meetings/detail/transcript-segment.tsx) uses the 28px shared participant avatar with the existing person tone, or a neutral fallback for an unidentified speaker. Segments use 12px padding, 8px vertical spacing, an 8px radius, and the same 14px / 1.7 body style as the Summary. The row and the player share one simulation controller. Idle is transparent, playing uses a light Primary tint and the semantic foreground accent for playback controls, and paused or positioned uses a lighter tint. Positioning keeps the transport state, while a segment’s Play jumps to its start and resumes continuous playback.

### Transcript editing

Transcript editing keeps the same speaker, timestamp and playback controls. A local sticky toolbar shows the modified segment count and uses 32px Ghost and Primary buttons for Cancel and Save changes. The shared [SoftTextarea](../src/components/ui/soft-textarea.tsx) uses the Muted surface in both themes, with a slightly stronger hover tint. Its 12px horizontal padding, 8px vertical padding, 6px corners, and 1px border stay fixed. Focus changes the border to the Ring token. The field uses the reading typography (14px / 1.7) and grows with multiline text, including padding and border. The save action requires at least one edit and text in every segment. Search and speaker filters are suspended during editing and restored on exit.

The discard AlertDialog protects unsaved changes. The save Dialog allows returning to the draft, saving the transcript alone, or saving and regenerating the mock summary. The [Transcript editing example](../src/components/design-system/examples.tsx) uses the same editor and dialogs with independent sample data.

### Source citations

[SourceCitation](../src/components/meetings/detail/source-citation.tsx) uses a 20px inline timestamp with a 12px Clock icon, 6px horizontal padding, a 4px gap and tabular numerals. Use Muted for the default surface and Lime Soft for the active source. Multiple timestamps may appear inline. Missing sources show Source unavailable without a navigation control.

The 340px preview uses the Popover surface, the shared person avatar, and the latest saved transcript excerpt. Wrap long words and show up to eight complete lines with a visual ellipsis when truncated. View transcript opens the complete original segment. It opens after 300ms on hover, closes after 150ms on pointer exit, and opens on keyboard focus.

#### Shared source navigation

Summary, Action Items, and Consultant Report citations resolve a transcript segment by ID within the current meeting, reveal it if a transcript filter hides it, and position the shared player at its timestamp with playback paused. The temporary Neutral Soft action in the sticky Transcript toolbar reads Back to summary, Back to action items, or Back to report depending on the origin. Selecting the origin tab has the same effect. Ordinary Transcript visits have no return action.

The meeting keeps the source target, origin anchor, scroll position, and prior transcript filters for the visit. A Summary return restores the citation or paragraph. An Action Items return restores the status filter, Completed disclosure, and scroll position, then makes the original task visible if needed. A missing anchor falls back to the saved scroll position. The original paragraph or task receives a 1.5-second tint, with no fade when reduced motion is enabled. Both directions use the existing draft guard.

Consultant reports reuse the inline SourceCitation and its preview. Use the original speaker's Person Avatar, name, and saved transcript, while the consultant remains identified in the report header. Hover, keyboard focus, or a touch tap reveals the preview. Only explicit transcript references become citations. An unresolved reference retains an explicit timestamp from its label, when available, and displays Source unavailable. Plain timestamps stay as text. Copy keeps readable timestamps and strips internal link targets.

Keep the Insights overview row and scroll position independent of the report citation's return position. Returning from Transcript scopes restoration to the original report ID and citation or document block, revealing it below the sticky report toolbar with the shared highlight. When a reader confirms discarding a Transcript draft to return to the report, let the destination restore focus after the dialog closes. Returning from the report then restores the original list row. If the report no longer exists, reveal the overview using the saved list context and show brief feedback. The Gallery demonstrates each shared origin and the consultant report cases using its own sample transcript.

In the Summary editor, the same citation pill uses a neutral hover tint and a 1px inset Primary outline when selected. Clicking selects the whole node. Arrow keys move between adjacent text positions. Backspace and Delete remove the entire citation from the draft, and the editor history supports undo and redo. The timestamp remains read-only and source preview and navigation are available in reading mode. Mixed text selections support inline formatting and block or list changes while the citation keeps its source and styling. The ordinary link editor excludes selections containing a reference.

Copy and cut include a readable timestamp in plain text. Rich-text paste preserves the original source when the clipboard token can be resolved in the same running tab and the same meeting still contains the segment. Cross-meeting paste, plain-text paste, or paste after reloading the tab keeps the readable timestamp. Unavailable sources paste as `[Source unavailable]`. The gallery demonstrates both reading and editing states with separate sample data.

#### Citation placement and punctuation

Place a sentence-ending citation after the prose punctuation, with an inline space between the sentence and the citation. For multiple sources, keep the citations in their original order after the same punctuation. The Summary Markdown adapter normalizes unambiguous legacy placements in both reading and editing modes, including Latin and Chinese periods, question marks, and exclamation marks. Keep mid-sentence references where they appear. Backspace and Delete remove the citation and its redundant separator in one undoable edit while keeping the prose punctuation.

### Meeting action items

Use a compact 180px progress group and an inline All, Open and Completed filter, with counts from the meeting's task records. The progress track is 4px tall. The All filter places open items first and keeps the completed group collapsed by default. Direct links to completed items expand the group.

[ActionItemRow](../src/components/meetings/detail/action-item-row.tsx) uses an accessible circular 24px completion control, a 14px medium title and wrapping 12px metadata. Rows have 12px vertical padding, 8px spacing and no dividers. Metadata places the assignee first, due date second, and shared timestamp citations last. The assignee uses the shared 20px person avatar. The citation preview resolves the speaker from the transcript separately from the task assignee. Due dates use the local calendar day, Warning for Today and Destructive for overdue open items. A completed item strikes through its title and retains its metadata and available citations. Show citations only for linked segments that can be resolved.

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

## Approved design baseline and regression prevention

Use the approved layouts, shared components, tokens, and gallery examples as the baseline. Review them before changing a feature that consumes a shared component. Keep business state separate from visual states, including active, selected, hover, focus, and disabled. An approved styling change belongs in the shared component, its gallery example, and this document.

Verify applicable states in light and dark themes and at responsive widths. Recheck keyboard and pointer interaction, content focus restoration, and any existing source navigation. The Meeting Detail regressions run against a local dev server with Playwright available to Node. Set `QINGZHOU_BROWSER_TEST_PASSWORD` to the local workspace password, then run `node` with a `tests/*.browser.mjs` script. Set `QINGZHOU_BROWSER_TEST_URL` to override the default local URL.

### Responsive Meetings controls

Use explicit rows and touch targets for compact toolbars. In less than 36rem of toolbar space, Meetings places full-width search above Filters and the date sort control. Filters counts applied categories. Its shared bottom Sheet uses collapsible groups, a scrollable body and a stationary Reset / Apply filters footer. Collection choices remain multi-select; participant and status are single selections. Reset edits the draft, Apply commits it, and closing discards it. Active values use removable Neutral Soft chips. Clear all clears the filter categories while preserving search and sort.

Group time with duration, keep the collection label with its icon, and keep the participant avatar group together. Below 36rem of row width, omit vertical dividers so a wrapped line cannot start or end with one. On phone viewports the Meetings list scrolls above a reserved bottom area for its existing Ask AI trigger. Account for the bottom and right safe-area insets. The Gallery's Mobile meeting filters and metadata example uses isolated selections. Transcript editing includes a narrow layout toggle.

### 全局 AI 问答 · Task 03.1

从全局导航或 `/chat?new=1` 进入。模块内的历史栏宽 240px，以语义边框与对话区分隔。按 App Shell 分配给问答模块的实宽决定呈现方式；侧栏展开后正文区至少保留 640px，否则历史从 Sheet 打开。手动收起历史独立于全局导航的偏好及快捷键。

历史行高 36px，保留固定操作位和完整标题；组标题按本地日历生成。标题与搜索固定，历史和消息各自在自己的区域滚动。对话标题栏高 48px，消息和输入共享最大 800px 的内容宽度。桌面空白对话在中间输入，手机空白和已有对话在底部输入。新增与切换沿用同一组按钮、输入、菜单、Sheet、文本资源和语义颜色。此模式仅用于全局问答。设计同步见待同步登记。

### Task 03.2 · 全局与会内共享 ChatComposer

全局问答的普通会话使用同一 [ChatComposer](../src/components/chat/chat-composer.tsx)，覆盖上节 03.1 的单行输入规格。全局 textarea 使用 16px（md 起 14px），高度上限取 24dvh 与 9rem 较小值。16px 圆角、12px 内距、语义边框与焦点色、32px 圆形发送动作沿用会内组件。只读标签反映当前范围；新建会话显示 Layers 和「全部会议」。全局同步 mock 仅提供发送，会内生成保留停止与重试。

桌面空态依次显示 48px 柔色图标、标题、说明、输入及轻量建议列表。手机将问候与建议放在滚动区，输入与提示保持在底部。普通全局会话的推荐问题只填入草稿；已有内容时换行追加。保持原文的独立建议随草稿携带意图 ID，用户编辑、清空或追加后回到自由输入。语言切换保留草稿原文。会内建议维持各自场景现有处理。

Gallery 示例见 `/design-system` 中的「全部会议」与「AI 助手」；全局和会内使用相同的建议行结构。设计同步状态见待同步登记。

### Task 03.3 · 全局问答正文与跨会议来源

全局用户消息右对齐、按内容收宽，上限 85%，圆角 16px、内距 12×16px。Qingzhou 回复复用文档排版（14px/1.7、最大 800px）和署名。表格与代码在块内滚动。Gallery 的 `/design-system#global-response` 提供样例和实际问答入口。

仅有回复级引用的历史消息在末尾汇总来源。新演示回复保存段落与证据的对应关系；编号依首次出现排序，会议 ID 和其下的片段 ID 共同标识证据。默认收起，按会议去重；预览显示真实会议概述或已核对的发言与时码，错误配对不可跳转。进入会议前保存会话、发起按钮及消息滚动位置；来源返回与浏览器 Back 共用已有历史。反馈为可撤销、本地互斥状态。会内来源继续显示时间戳。详见待同步登记。

### Task 03.4 · 全局问答范围

全局 [ChatComposer](../src/components/chat/chat-composer.tsx) 底栏提供独立的会议范围和时间范围按钮，发送仍在右侧。会内输入保留只读上下文。桌面使用 Popover，手机使用底部 Sheet。选择多个资料集或会议后确认才生效，关闭或取消保留草稿和原范围。搜索仅过滤可见行；底部同时显示已选对象数和符合时间条件的会议数。参见 [Gallery 示例](/design-system#global-chat-composer)。

[范围解析](../src/lib/chat-scope.ts) 使用资料集成员的去重并集与本地日历区间取交集，周一为一周起点。无匹配时保留选择，显示原因并禁用发送。会话保存当前选择；每次发送记录当时的名称、有效会议 ID、时区和边界。来源汇总只显示回答实际使用的会议。查看待同步登记。

### Task 03.5 · 三个入口共用普通 AI 问答

会议详情固定本次会议。会议列表和全局问答使用相同的会议范围与时间范围控件；资料集列表以当前资料集开始。「在 AI 问答中打开」复用原会话 ID，尚未发送时仅交接临时草稿与范围。会内生成期间等待完成或停止，再使用展开入口。定制纪要、澄清以及带旧提案的历史在对应会议中查看。

普通会话以首次明确的单会议关联进入会议历史。只有实际发送范围越出原会议才显示「跨会议问答 · 在全局继续」。默认范围的调整、来源数量和会话名称均不决定这项资格。每条普通提问保留自己的范围快照。草稿按会话 ID 在已登录工作区的客户端导航期间共享。

### Ordinary chat history

The global history sidebar and assistant history menus operate on the same conversation IDs. The assistant menus keep specialized meeting workflows separate. Search and more actions preserve compact titles. Historical scope details show names and date boundaries captured on send. Opening an expanded meeting conversation continues its original global thread.

On mobile, the global chat history sheet and the meeting scope selector keep their scrollable lists inside the visible viewport when the on-screen keyboard reduces it. Search stays at the top and the scope actions stay above the keyboard. The meeting list assistant uses the same selector.

## Collections Overview

[资料集首页组件、关联与响应式规则](design-system/collections/overview.md)；独立 Gallery 入口为 `/design-system#collections-overview`。

[资料集详情组件与数据范围](design-system/collections/detail.md) 对应 /collections/[id] 与 Gallery 的 collection-detail 示例。

[会议与资料集关联管理](design-system/collections/membership.md) 包含暂选、增量保存与逐关联撤销。

## People management

[Workspace 人员资料及关联统计](design-system/collections/people.md)

## v1.2 Showcase candidate

Collections organizes meetings and limits AI chat scope. Favorites remains a shortcut. Meeting associations keep their existing add, manage, remove and undo flows. Former People and Entities management links explain their deferred status in both UI languages. Meeting participants, speaker identities, evidence and clarification remain available in Meeting Detail.

The global Action Items page reads saved meeting actions. Open and completed lists share the same completion update as the source meeting, keyed by meeting and item ID. Undated rows sort last in either direction. Global Insights and Shared with me are deferred navigation entries. Meeting insights and public shared-meeting reception retain their existing routes.

## Component Reuse First

Inspect approved design documentation, the Component Gallery and existing shared primitives and business components before every new or modified page. Reuse or minimally extend a component with the same semantics. Component Reuse Verification is part of completion: identify actual imports and exercise existing callers alongside the new context.

Reuse approved responsive interactions. Below 36rem of toolbar content width, put search on its own row and use a staged filter Sheet and a sort control. Keep Apply, Reset, cancellation and focus return consistent. Simple search/sort/view controls can use two explicit rows. Avoid parallel page-specific rows, completion controls, filters, avatars or dialogs.

### Task 04.V · Collection covers

CollectionEntry and CollectionDetail share CollectionCover. Desktop entries use 48px squares, mobile entries below md use 56px, and detail headers use 48px. Decorative covers reserve space and use the rounded-lg token. The v1 mapping hashes the stable collection ID into 16 fixed buckets. Rename, locale, sorting and membership do not affect the bucket. The fixed v1 palette uses 16 locally bundled 192×192 WebP photographs (173,132 bytes total). Native lazy loading requests the assigned image from the same origin. Content-hashed filenames support immutable caching. A neutral CSS fluted surface remains visible on failure. Source pages, authors and SHA-256 digests are recorded in src/components/collections/covers/sources.json.

### Meeting list return navigation

The meeting breadcrumb uses the originating collection name, Favorites or Meetings. A verified adjacent browser history entry restores the same filtered and sorted list, meeting-title focus and scroll offset using the progressive list batches. Without a verified visit, the breadcrumb links to a valid collection membership, Favorites or Meetings. AI citation return remains a separate action in the meeting workspace.
