# Qingzhou design system

Use the shared shadcn/ui components and the Lime theme with a neutral base. Look for an existing component or semantic token before adding one.

## Meeting detail

- **Soft button** uses the shared Button variant. Lime identifies Refine summary and amber identifies Clarify. Both use a 32px height, 12px horizontal padding, 16px icon, 6px gap and radius, and 13px medium text. The button has a tinted hover, active feedback, a visible keyboard focus ring, and the shared disabled state. Use semantic theme colors in both themes. Clarify shows the pending count inside the button.
- **Summary toolbar** places Refine summary and Clarify on the left with an 8px gap. Document actions sit on the right as ghost icon buttons. Use a transparent toolbar with 16px above and 24px below it. Keep the tabs underline.
- **Header actions** place neutral outline Ask AI before a vertical separator, then Share, Favorite and More. Use 32px ghost icon buttons with 16px icons, tooltips and accessible names. Use a neutral outline star by default and the Favorite semantic token for both fill and stroke when selected.
- **Collections metadata** shows read-only membership. A single collection is text with an icon. Multiple collections use a popover styled like the Participants popover. Manage memberships from Add to collections.

In light mode, both Soft tones use their 100 shade for the background, 800 for the foreground, and 200 for hover. The Clarify count uses Amber 200 and Amber 800. The selected Favorite star uses Yellow 500 (`#EAB308`) for both fill and stroke. Dark mode uses the corresponding semantic tokens.
