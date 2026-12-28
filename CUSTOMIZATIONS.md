# What we changed in Frappe Helpdesk

This fork is [`frappe/helpdesk`](https://github.com/frappe/helpdesk) plus the changes listed here. If a
file is not in these tables, it is exactly as upstream has it.

## Baseline

| | |
|---|---|
| Upstream tag | `v16.1.0` |
| Upstream commit | `e326986329341c803dd4bf094322670ad0591ca5` |
| Taken on | 2026-10-09 at `v1.30.1` from the release tarball, with no upstream history; upgraded 2026-10-15 by the `v1.30.1..v1.31.0` diff and 2026-12-16 by the `v1.31.0..v16.1.0` diff, upstream CI left out |
| Last upstream patch taken | none yet |

When an upstream release comes in, update the baseline rows.

## Branches

`develop` is where work happens. `uat` and `prod` move forward from it, never the other way. Deploys
install the app from the `prod` branch through `apps.json` in `frappe_tatva_connect`.

## Upstream files we changed

| File | Change | Why |
|---|---|---|
| `README.md` | Replaced with TatvaCare's README | This repo is TatvaCare Helpdesk |
| `desk/src/composables/contact.ts` | New contact: email is optional, checked only when typed, and an invite is sent only with one | Many patients have no email; a required one made agents type placeholders like `user@gmail.com` |
| `desk/src/components/contact/NewContactDialog.vue` | "Invite as User" is greyed out until an email is typed | An invite goes by email, so without one there is nothing to send |
| `desk/src/components/contact/NewContactDialog.vue` (2) | When the phone or email already belongs to a contact, the dialog says so and offers Cancel or Open Contact, with a switch to add the typed details | Agents were taken to an existing contact under a "Contact created" toast |
| `desk/src/composables/contact.ts` (2) | Create asks the server first (`ask_if_exists`), and edit no longer requires an email | One person stays one contact, and a patient without an email can be edited |
| `desk/src/socket.ts` | `// TATVA:` no longer opens a socket when imported (`export const socket = initSocket()` removed; nothing imported it) | `main.js` imports `initSocket` from this file, so the import alone opened a second socket beside the one `main.js` opens, unused and reconnecting for ever. Prod (frappe-ui 1.0.0-beta.24, which also opens one by default) showed three per tab in a HAR on 2026-10-25; frappe-ui 1.0.0-rc.1 on `develop` opens none, so this leaves one |
| `desk/src/components/contact/EditContactDialog.vue` | The Email label carries no required star | Email is optional on edit, as on create |
| `desk/src/composables/useApps.ts` | The app switcher's "Desk" opens `/desk`, not `/desk/helpdesk` | On Frappe v16.52 `/desk/helpdesk` is a generated sidebar holding only Home |
| `desk/src/components/ticket-agent/TicketContact.vue` | The header reads "via" the ticket's own Source, and nothing when it has none | Upstream knows only Portal or Email, so a phone ticket read "via Email" |
| `desk/src/components/UserMenu.vue` | The agent's status dot before their name in the top-left menu, from `stores/agentStatus` | A status that decides who gets tickets is seen at a glance, as the CRM shows a rep's check-in |
| `desk/src/pages/ticket/MobileTicketAgent.vue` | The mobile Source row shows the ticket's own Source, blank when it has none | Same: upstream printed Portal or Mail for every ticket |
| `desk/src/components/layouts/Sidebar.vue` | The menu's Docs opens our handbook from `tatva/docsMenu.ts`, and Support is gone | Upstream pointed at Frappe's public docs and Telegram chat |
| `desk/src/components/layouts/MobileSidebar.vue` | Same Docs item and no Support, from the same `tatva/docsMenu.ts` | Mobile and desktop show one menu |
| `desk/src/components/ticket-agent/TicketHeader.vue` | The open ticket's Field Dependency scripts (sent apart by the server) run on load, apart from its other form scripts (`tatva/fieldDependencies.ts`) | Upstream applied Field Dependencies only on the new-ticket page |
| `desk/src/components/ticket-agent/TicketDetailsTab.vue` | Side-panel fields are narrowed by their dependency; a saved field runs its scripts and clears a field they no longer allow | Same |
| `desk/src/pages/ticket/MobileTicketAgent.vue` | The Details tab shows the desktop panel (Overview, More Details, feedback, similar tickets) under its own contact, SLA and Source, in a flex column so the panel scrolls its own sections as on desktop; the header carries the ticket's record actions (`RecordActionsButton compact`, an icon); form scripts get the same dependency context | Upstream's mobile list dropped Priority, Type, Customer and Tags, so they could not be seen or changed on a phone |
| `desk/src/pages/ticket/TicketNew.vue` | A Grain field (`tatva/GrainSelect.vue`) above the ticket's fields for agents; Submit waits for a grain, and the grain goes in the create request | A ticket an agent raises is filed under their grain, as a lead is |
| `desk/src/pages/ticket/TicketNew.vue` (2) | Each field goes through `tatva/ticketPickers.ts` `useNewTicketPickers`, so the picked grain narrows its picker, and a changed grain clears the values it scoped | An agent is offered only their line's choices, and never saves one the server refuses |
| `desk/src/roots/AgentRoot.vue` | Mounts `tatva/checkin/CheckinPrompt.vue` for agents | An agent is asked to check in at login and when a shift opens, as a CRM rep is; pools that require check-in give work only to people checked in |
| `desk/src/stores/auth.ts` | `logout()` goes through `logoutWithCheckout` from `tatva/checkin/useCheckin.ts` | An agent checked in Active is asked whether to set Unavailable before logging out, as the CRM asks; anyone else logs out as upstream |
| `desk/src/components/ticket-agent/TicketHeader.vue` (2) | `tatva/record_actions/RecordActionsButton.vue` before the status, the ticket's record actions such as Create Jira issue | Record actions are tatva_connect's, one door for the CRM and Helpdesk; nothing shows while a ticket offers none |
| `desk/src/components/ticket-agent/TicketDetailsTab.vue` | `tatva/record_actions/RecordActionLinks.vue` third, after More Details: what record actions made for the ticket, read live | A ticket's Jira issue and its status in the sidebar; nothing shows while it has none |
| `desk/src/components/ticket-agent/TicketDetailsTab.vue` (2) | A `hideHeader` prop leaves out the contact and SLA header | Mobile already shows both above the panel |
| `desk/src/components/ticket-agent/TicketDetailsTab.vue` (3) | Each field goes through `tatva/ticketPickers.ts` `scopeField` before its dependency | A picker offers only its ticket's grain, and shows a saved value's title |
| `desk/src/composables/useTicket.ts` | A `pickers` resource per ticket (`tatva_connect.helpdesk.pickers.ticket_pickers`), reloaded with the ticket, which every save reaches through the ticket-update event | One call per ticket gives every picker its grain filters and its value's title |
| `desk/src/types.ts` | `Field` carries an optional `title` | The title a Link shows for its saved value |
| `desk/src/components/TicketField.vue` | A Link field passes its `filters` and its `title` to the picker | Lets the grain scope and a dependency narrow the picker on both panels, and a saved value show its title rather than its key |
| `desk/src/components/modals/ShortcutsModal.vue` | Next/Previous ticket print `Shift .` / `Shift ,` instead of `Shift >` / `Shift <` | `>` and `<` read as arrow keys; the CRM's shortcuts list prints the same keys the same way |
| `desk/src/App.vue` | `onMounted` loads presence: `call("tatva_connect.presence.client")`, then `import()` of the URL it returns, started with `globalStore().$socket` | Agents report active / idle / away through the ONE presence client tatva_connect serves, the same file the CRM loads; a portal customer gets nothing back, and without tatva_connect the call fails and nothing runs |
| `desk/src/App.vue` (2) | `onMounted` starts `tatva/ticketRooms.ts` `startTicketRooms` on the app's socket | Upstream stops reconnecting after 5 tries, so one longer outage ended every live update until the page was refreshed; the CRM retries for ever the same way |
| `desk/src/composables/realtime.ts` | `startViewing` and `stopViewing` also hold and release the ticket in `tatva/ticketRooms.ts` | Upstream joins the ticket's room once, on open, so after a dropped connection its status, assignee and viewers went stale |
| `desk/src/components/command-palette/ticketCommands.ts` | Set type asks `tatva/ticketPickers.ts` `scopedOptions` per ticket, and shows each type by its label | The palette offers only the types the ticket's business line offers, as the panel does |
| `desk/src/components/ListViewBuilder.vue` | A plain cell reads its text through `tatva/listTitles.ts` `cellText` | A grain-keyed value shows its label in the ticket list, never its key |
| `desk/src/components/view-controls/filter/filter.ts` | `useLinkSearch` takes the field's `link_query` and sends it to `search_link` | A filter on a label-identified master offers each label once, as the CRM's Filter reads `link_query` |
| `desk/src/components/view-controls/filter/FilterValueEditor.vue` | Passes the field's `link_query` to `useLinkSearch` | Same |
| `desk/src/components/frappe-ui/Link.vue` | A `query` prop sent to `search_link`, and in the cache key | The quick filter can ask the server's filter query; a label list and a key list never share a cache |
| `desk/src/components/view-controls/QuickFilterField.vue` | A Link field with a `link_query` uses `components/frappe-ui/Link.vue` with that query | The framework Link cannot send a query; the quick filter offers each label once |
| `desk/src/components/command-palette/CommandPalette.vue` | `watch(depth)` also sets the list's `scrollTop` to 0 | A drill-down opened from a scrolled list kept the old scroll, so its first rows sat above the fold |
| `desk/src/components/command-palette/CommandPalette.vue` | `watch(groups)` follows only a row the person chose, and `watch(query)` forgets it | Late ticket hits landed above "Search for…", which was remembered just because it was first while typing, so Enter ran advanced search instead of opening the ticket found |
| `desk/src/components/ticket-agent/TicketActivityPanel.vue` | A Tasks tab before Analytics, drawn by `tatva/tasks/TicketTasks.vue`, with New task on the tab row where Calls has its button | A ticket's own tasks, each with a type, a due time, notes and one agent |
| `desk/src/components/layouts/layoutSettings.ts` | Tasks in the agent sidebar after Tickets; the phone menu and command palette read the same list | An agent sees their tasks across tickets |
| `desk/src/router/index.ts` | `/tasks`, drawn by `tatva/tasks/Tasks.vue` | Same |
| `desk/src/pages/ticket/MobileTicketAgent.vue` (2) | The same Tasks tab, last, and its New task button | Same on a phone |
| `desk/src/types.ts` (2) | `TicketTab` gains `tasks` | The tab's key, which a notice's `#tasks` opens |
| `desk/src/stores/notification.ts` | A bell row whose source is a ticket task opens its ticket at `#tasks`; the feed's page is 50, it opens on Unread and keeps the read state chosen | A reminder lands on the task, not on the conversation; the page is the CRM bell's |
| `desk/src/components/notifications/Notifications.vue`, `desk/src/pages/MobileNotifications.vue` | Both draw `tatva/notifications/NotificationList.vue` in place of upstream's `NotificationPanel`; upstream's `NotificationFilters.vue` is left in place, unused | One person uses both apps, so the bell reads the same in each; upstream's type menu listed four fixed types and none of our notices |
| `desk/src/components/layouts/SettingsLayoutBase.vue` | The back button's icon is `lucide-chevron-left` | Upstream's `chevron-left` is a name frappe-ui 1.0 does not draw, so no settings sub-page showed a back arrow; drop this once upstream fixes it |
| `desk/src/components/Settings/settingsModal.ts` | Notifications under My settings, drawn by `tatva/notifications/NotificationSettings.vue` | An agent who never opens the CRM picks their own notices, channels and reminder times |
| `desk/src/App.vue` (3) | `onMounted` calls `startPush` from `tatva/notifications/push.ts` | This browser registers for push once the agent wants it; a portal customer gets no push layer, and without tatva_connect the call fails and nothing runs |
| `desk/src/stores/auth.ts` (2) | Logout first forgets this browser's push (lazy import, at most 2 s, errors caught) | A shared browser stops getting the last agent's alerts, as the CRM's logout does |
| `desk/src/components/layouts/MobileSidebar.vue` (2) | A Notifications item for agents, opening `tatva/notifications/NotificationSheet.vue` | Upstream has no settings window on a phone, and a phone is where push matters most |
| `helpdesk/extends/comment.py` | A comment carrying the server-side flag `ticket_comment_authorised` is accepted from a non-agent | The partner API checks its caller and the ticket's line first; upstream refused every partner comment |

## Upstream files we removed

| File | Why |
|---|---|
| `.github/workflows/generate-pot-file.yml` | Builds upstream's translation file; we do not run their translations |
| `.github/workflows/on_release.yml` | Upstream's release automation |
| `.github/workflows/release.yml` | Upstream's release notes |
| `.mergify.yml` | Upstream's merge bot |
| `crowdin.yml` | Upstream's translation service |
| `.releaserc` | Upstream's release versioning |
| `.github/workflows/build.yml` | Publishes upstream's own image; ours is built from `frappe_tatva_connect`'s `Containerfile` |
| `.github/workflows/lint.yml` | Runs only on pull requests; we use none |
| `.github/workflows/server-tests.yml` | Runs only on pull requests; we use none |
| `.github/helpers/install.sh`, `.github/helpers/site_config_mariadb.json` | Used only by `server-tests.yml` |
| `.github/helpers/update_pot_file.sh` | Used only by the removed `generate-pot-file.yml` |
| `.github/workflows/assets.yml`, `.github/workflows/ui-tests.yml` (added upstream in `v1.31.0`) | Upstream's CI; not taken |
| `.github/helpers/frappe_branch.sh` (added upstream after `v1.31.0`) | Upstream's CI; not taken |

`.github/helpers/.flake8_strict` stays: `.pre-commit-config.yaml` reads it.

## Our files

| File | What it is |
|---|---|
| `CLAUDE.md` | The rules for working in this repo |
| `CUSTOMIZATIONS.md` | This list |
| `GUIDELINES.md` | How to change, take an upstream release, and release |
| `.github/assets/tatva-logo.png` | The logo the README shows |
| `desk/src/tatva/docsMenu.ts` | The Docs menu item: the wiki space Tatva Platform Settings names for `helpdesk`, hidden when none |
| `desk/src/tatva/fieldDependencies.ts` | Field Dependencies on an open ticket: the scripts' `applyFilters`, the load and save runs, and the narrowed field, merged into the filters it already has; names no field |
| `desk/src/tatva/ticketPickers.ts` | A ticket's pickers as the server scopes them: on an open ticket, grain filters per field and the title of each value held; on the new-ticket page, the filters for the picked grain; names no field or doctype |
| `desk/src/tatva/listTitles.ts` | A list cell's text: a Link value's title from the list's own `_link_titles`, else the value; names no field |
| `desk/src/tatva/ticketRooms.ts` | The tickets this tab is viewing, re-joined and re-read after a reconnect, and a socket that retries for ever; the conversation is Frappe's ActivityTimeline's own |
| `desk/src/tatva/GrainSelect.vue` | The new-ticket Grain field: the agent's grains from `tatva_connect.helpdesk.ticket.grain_choices`, one applied and locked, several a required pick |
| `desk/src/tatva/checkin/useCheckin.ts` | The check-in ask and the logout ask on `tatva_connect.api.checkin` (`get_status`, `set_status`, `dismiss_prompt`) and its `tatva_checkin` push, with the CRM's rules; nothing shows unless the server answers `enabled` |
| `desk/src/tatva/checkin/CheckinPrompt.vue` | The CRM's check-in dialog, its words and buttons, on Helpdesk's own Dialog |
| `desk/src/tatva/record_actions/recordActions.ts` | The record actions door's endpoint, the shared run counter, the server's form and field types, and a server option as a frappe-ui option with its picture |
| `desk/src/tatva/record_actions/RecordActionsButton.vue` | A record's actions as a button, or a split button when it offers more than one; `compact` shows the first as its icon alone for a phone header |
| `desk/src/tatva/record_actions/RecordActionDialog.vue` | One action's dialog: the action's icon in the title, a refresh, a non-blocking note of what was already created, the server's fields for the choices made so far, and its run |
| `desk/src/tatva/record_actions/RecordActionSearch.vue` | A server-searched field (a person, a parent issue), shaped like `components/frappe-ui/Link.vue`; reads only once opened |
| `desk/src/tatva/record_actions/RecordActionTags.vue` | A many-valued field on frappe-ui's MultiSelect, with the typed value as a new one where allowed |
| `desk/src/tatva/record_actions/RecordActionLinks.vue` | A record's links as sidebar sections, each card read live (key, status, title, owner, priority, updated) |
| `desk/src/tatva/tasks/ticketTasks.ts` | What the Tasks tab, its dialog and the Tasks page share: the doctypes, a listed task's shape, and a due time between the site's zone and the agent's |
| `desk/src/tatva/tasks/TicketTasks.vue` | A ticket's Tasks tab: open tasks by due date, then finished ones; Done in one tap, and edit, cancel, reopen and delete from a menu |
| `desk/src/tatva/tasks/TaskDialog.vue` | One task's form (with its status once saved), a dialog on desktop and a bottom sheet on a phone; its types are the ones the server offers for the ticket's business line |
| `desk/src/tatva/tasks/Tasks.vue` | The Tasks page: every ticket task the agent may see, on Helpdesk's own `ListViewBuilder`; a click opens the task in `TaskDialog.vue`, which links to its ticket, and Create opens the same dialog with a ticket to pick |
| `desk/src/tatva/notifications/push.ts` | Helpdesk's hold on the ONE push layer tatva_connect serves (`public/js/push.js`), the same file the CRM loads; names no Firebase |
| `desk/src/tatva/notifications/notificationSettings.ts` | The agent's notification settings, one resource the settings page and push share |
| `desk/src/tatva/notifications/NotificationPreferences.vue` | The settings as the CRM shows them: the master, a line per channel and for quiet hours that opens its own screen, the reminder times |
| `desk/src/tatva/notifications/NotificationChannel.vue` | One channel's screen: its switch, this device for push, the notices it carries |
| `desk/src/tatva/notifications/QuietHours.vue` | The agent's quiet hours: From, To and days |
| `desk/src/tatva/notifications/NotificationList.vue`, `tray.ts` | The bell's body as the CRM shows it: Unread or All, a type menu with counts, day groups, Load more, over upstream's own store |
| `desk/src/tatva/notifications/NotificationSettings.vue` | Those preferences in the settings window |
| `desk/src/tatva/notifications/NotificationSheet.vue` | Those preferences in a bottom sheet on a phone |
| `desk/src/tatva/notifications/ToggleRow.vue` | One labelled switch of that page |

New code goes in `desk/src/tatva/` and is listed here when it is added.

Upstream's `.gitignore` lists `CLAUDE.md`, so ours is tracked with `git add -f CLAUDE.md`. The ignore line
stays as upstream has it.

Our `.gitignore` adds `.idea/` under a `TATVA:` line at its end, so JetBrains IDE project files stay local.
