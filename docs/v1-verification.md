# V1 final development verification

This branch implements five main destinations (legacy internal route keys remain compatible), Planning's existing management pages, per-workspace Home pins, the Overview summaries, detailed Insights and range analytics, transaction style selection, legal modals, exact-alarm access and Android widgets.

## On-device test matrix (not verified by automated tests)

- Install a fresh APK, then upgrade an existing installation with several workspaces, old page layout preferences and populated records. Check Home is default, swipe adjacent main pages, drag the navigation indicator across all five, and rotate on phones and tablets. Test the Planning pill without changing main pages.
- Compare the Home and Overview amounts to the ledger; check currency changes, empty workspaces, pin persistence, deleted/renamed pinned items and workspace switching.
- Open filters, sort and grouping from both transaction styles. Confirm the bottom bar remains mounted and that the keyboard, dismissal and date/amount filters work normally.
- Turn on biometrics, cancel authentication from each page and while a sheet is open, background/resume, and check the blurred view is unreadable and cannot be interacted with. Test Android versions/graphics implementations where native blur may be unavailable.
- Grant notification and exact alarm access; schedule a near-future reminder, leave the app, and verify timestamps in the notification history. Repeat under Doze and Android/OEM battery restrictions. Force-stopping an app is a distinct Android state and is not equivalent to closing the task.
- Add two independent launcher widgets using different workspaces and metrics, accept the privacy notice, resize both, edit transactions and budgets, and ensure only the corresponding workspace changes. Reconfigure and delete a widget, restart the phone, and confirm no cross-workspace data. Test stock Android launcher and OxygenOS/ColorOS Shelf separately; OEM integration is not guaranteed by standard AppWidgetProvider registration.
- Confirm the Zero documentation URLs resolve after the separate docs branch is deployed.

The native modules need a new Android APK: a Pocket Metro JS-only bundle alone cannot install the blur, widget provider or exact-alarm settings bridge.
