# Tally implementation checklist

The implementation is on `feat/agreed-tally-updates`. The branch starts at `46479ee` from remote `main`.

| Area | Implementation |
| --- | --- |
| Settings organization | Current workspace, Management, Preferences, Support, and Others on phone and tablet. Recurring follows Accounts. About is under Others. Design opens in a modal. |
| Appearance, Design, Interface | Appearance covers theme mode, true black, and accent. Design has separate tabs for Home card controls and the Transactions and Insights styles. Interface covers labels, hints, Insights grouping, and tablet navigation placement on tablets. The phone bottom bar is always enabled. |
| Fixed card and icon presentation | Ordinary cards and elevations are neutral. Category and account icons use their colors. Startup removes the retired preferences. Validation discards those keys from older backups. |
| Shared theme | One React Native Paper theme with rounded surfaces, Mono as the default for new installs, and neutral light, dark, and true-black surfaces across accents. Figtree is bundled for the shared interface. |
| Independent page layouts | Ledger and Modern share the app shell and Home. Simple and Detailed use the existing Insights presentations. The previous layout and Insights choices migrate independently and are included in backups. |
| Workspace grouping default | Defaults uses the Transactions grouping options. An absent value keeps Date. Temporary grouping is separate from the stored workspace default. |
| Settings entrance and card visibility | Section headings and rows use one ordered timeline. Category and account grid tiles retain keyed identity across row changes. Reduced motion uses settled styles. See device checks for the reported blink. |
| Empty states | Recurring and Goals use the page background while retaining their wording, illustrations, and create actions. |
| Backup and restore | Current workspace is the default. Current/single produces JSON. Current/split and both All modes produce ZIP. App-wide preferences are included once when selected. Section payloads can be AES-encrypted before packaging. The export sheet displays item status and retries failures. Tally-generated ZIPs contain stored JSON entries. Tally validates ZIP entries and legacy JSON before merge. |
| Reminder correctness | Backup weekdays match the native 1–7 convention. Restore replaces schedule IDs after new scheduling succeeds. Failed native scheduling keeps the working configuration. Reminders and the scheduled test share readiness checks for permission, channels, background restrictions, and scheduling. Android release builds preserve Expo's notification serialization. |
| Sort, Group, Filter | Short headings and subtitles. Selected options use their own colors. Direction colors differ, Income is green, Expense is red, All is neutral, and toggle labels use neutral text. Multi-selection uses counts and a generic icon. |
| Filter dates | Future dates and same-day completed ranges are blocked. To must be later than From. Choosing a later From clears an invalid To. |
| Add Transaction | The editor defers its first mount until needed. Closed editors skip history matching, recent defaults are found in one pass, and unused animated wrappers are removed. |
| Support and information | Seven independent modals, centralized support links, and license acknowledgements. Missing links show an unavailable or coming-soon state. |
| Settings follow-up | Workspace swipes stop at the same limit on both sides. Categories and Accounts support long-press selection. Categories also has a shared search and swipeable Income and Expenses pages. Recurring supports daily schedules and swipeable Income and Expenses pages with a full-width Add button. Goals adds currency-separated savings totals and progress cards. Settings search highlights the selected setting in its destination. |
| Home and Insights follow-up | Design saves per-card Home visibility and compact Goals and Recurring choices. Simple Insights uses a neutral balance hero, a two-row summary, category grids, and a month/year Overview. |
| Transactions follow-up | Modern search expands over its toolbar actions. Ledger rows have consistent corners, gaps, and more detail. Sort, Group, and Filter apply on close. The transaction editor adds a decimal long press and names the fields being replaced. |
| Deferred | Public release, live donation and privacy URLs, and donation confirmation. |

## Automated verification

- Node 22.23.3, installed dependencies, and JDK 17 were available. The four local Switzer weights passed `npm.cmd run check:fonts`. No temporary font fallback was used.
- `npm.cmd run check:release` passed TypeScript, ESLint, and all 253 tests. The suites passed with 16 onboarding, 54 analytics, 15 import, 9 categories, 11 notifications, 7 release, 88 design, and 53 feature tests.
- Regression tests cover layout migration and independence, retired preference compatibility, workspace grouping defaults, neutral surfaces, strict date ranges, ZIP validation and restore, partial export retry, reminder weekdays, restore scheduling, and overlapping reminder changes.

## Android emulator

- Built and ran a local x86_64 development client with `gradlew.bat :app:assembleDebug -PreactNativeArchitectures=x86_64 --offline`. The existing ARM64 client failed during native loading on the emulator. The x86_64 client loaded Tally from Metro.
- Phone portrait confirmed the Design modal, independent Ledger and Detailed selection, and the Ledger toolbar. Ledger remained selected after relaunch.
- The nested Filter → Date flow accepted 2–25 November after From was set to 1 November. The calendar showed 1 and 26 November disabled, accepted To on 25 November, and applied the range.
- Tablet mode opened the Design modal in portrait and displayed split-pane Settings in landscape with Android font scale set to 1.4.
- The phone Add Transaction editor focused the title field, opened the Android keyboard, and opened and closed the nested category picker.
- A current-workspace split export initially rejected the saved Insights card order. After correcting the validator, cancelling Android's folder picker preserved seven prepared sections and failed only the ZIP save. Retrying saved an 89,663-byte archive. Its CRCs passed, all seven JSON sections referenced only the Test workspace, and the stored Insights card order was present.
- Android's share sheet displayed one ZIP. Selecting it from Restore Backup produced a ready preview with 140 items and an explanation of the merge behavior. Restore writes were exercised in automated tests. The emulator preview stopped before applying changes.
- Add Transaction timing on the development client measured from the Add handler to the editor header’s first layout. The first opening after process restart took 1,575 ms. Repeat openings took 990 ms, 698 ms, and 595 ms. This run provides no before-change baseline or release-build timing. The temporary timing code was removed.

## Physical-device checks

- [x] On the Xiaomi 12T, the signed test app registered a daily alarm and delivered the scheduled test notification. The test-signed ARM64 release then updated the main Tally installation in place. The installed APK matched the build and the existing reminder stayed registered.
- [ ] On Xiaomi, verify delivery in the notification shade with Tally backgrounded and the screen locked. Test daily and weekend schedules, then restore different times and weekdays and confirm only the new schedule delivers. Check permission, channels, Quiet hours, and the device’s battery and autostart settings as needed.
- [ ] Reproduce the reported Categories and Accounts blink on the original device. Test sorting, search, creating or editing a record, returning from a nested modal, and reduced motion.
- [ ] Measure Add Transaction in a release build on the target device. Repeat with an existing draft, recurring entry, keyboard interaction, and View → Edit.
- [ ] Smoke-test encrypted Current and All ZIP export, sharing, and restore on the device with sample data. Include a declined folder permission and a retry.

## V1 final polish — follow-up

- [x] Shared tab-title typing and header-action stagger animations (reduced-motion aware).
- [x] Planning main title and compact Budgets / Goals / Recurring subheaders.
- [x] Inline two-column expanding budget editor, suggested amount, 1,000-unit step, keyboard and explicit save.
- [x] Goals: remove aggregate savings card; inline progress addition/removal with direct keyboard entry.
- [x] Recurring: compact type toggle; shared contextual FAB; confirm new schedule and choose automatic or manual recording.
- [x] Recurring-origin markers on transaction rows; idempotent automatic recording of due occurrences when Tally is active. Existing schedules remain manual by default. No background alarm promises.
- [x] Interface: transaction style and global FAB side.
- [x] Transaction filter selection pills, compact empty state.
- [x] Home: quick monthly cash flow, pinned planning items, recent transactions; Overview: recorded balance, cash flow, budgets, accounts.
- [x] Information-modal header, profile, section spacing and link action treatment based on The Bible.
- [x] Standard Android widget hierarchy and size-aware metric display.
- [ ] Verify Android widget and layout/keyboard/animation behaviour on a physical device.
- [ ] OnePlus / ColorOS 17 Shelf: official manual documents adding catalog widgets but no open arbitrary third-party registration; legacy OnePlus Shelf required an authorized API key. No unsupported integration added.
- [ ] Investigate exact notification scheduling later.
- [ ] On-device AI assistant deferred.

Shelf references: https://sgp-sow-cms.oppo.com/oppo-api/officialWebsiteEquipmentUserManual/v1/getFile?id=2114667041525284866 and https://github.com/bluesway/onepluslauncher.
