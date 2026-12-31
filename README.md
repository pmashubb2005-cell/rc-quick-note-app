<p align="center">
  <img src="./icon.png" alt="Quick Note App Icon" width="112" height="112" />
</p>

<h1 align="center">Quick Note — Rocket.Chat App</h1>

<p align="center">
  <a href="https://github.com/pmashubb2005-cell/rc-quick-note-app/actions/workflows/ci.yml"><img src="https://github.com/pmashubb2005-cell/rc-quick-note-app/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Rocket.Chat-Apps--Engine%20%5E1.41.0-F5455C" alt="Apps-Engine" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6" alt="TypeScript" />
</p>

A lightweight TypeScript **Rocket.Chat App** that lets users save, list, search, edit, delete, clear, and manage personal quick notes from any room using `/quicknote` — including an interactive **UIKit Modal** (`/quicknote modal`). All slash-command responses are delivered privately via `notifyUser`, and notes are persisted per user through the `@rocket.chat/apps-engine` persistence API (`RocketChatAssociationModel.USER`).

## Commands

| Command | Action |
|---|---|
| `/quicknote <text>` | Save a personal note |
| `/quicknote list` | View all your saved notes |
| `/quicknote search <keyword>` | Search saved notes (case-insensitive, keeps note numbers) |
| `/quicknote edit <number> <new text>` | Update a saved note by number |
| `/quicknote delete <number>` | Delete a specific saved note by number |
| `/quicknote modal` (or `ui`) | Open the interactive UIKit modal to add, delete, or clear notes |
| `/quicknote clear` | Delete all your saved notes |
| `/quicknote help` | Show usage help |

## Interactive UIKit Modal (`v0.2.1`)

`QuickNoteApp` implements `IUIKitInteractionHandler` using modern `@rocket.chat/ui-kit` `LayoutBlock`s (zero deprecated `getBlockBuilder` APIs) and `modify.getUiController().openSurfaceView(...)`:
- **Add note (auto-clears input):** Submit the multiline `plain_text_input` — blank submissions return a `viewErrorResponse` inline error; valid notes persist, rotate both the input `blockId` and `actionId` so Rocket.Chat remounts the textarea cleared, and refresh the modal live via `updateModalViewResponse`.
- **Inline Edit / Delete / Clear all:** Every saved note includes both **Edit** and **Delete** buttons. Clicking **Edit** switches the modal into edit mode (`Edit note #N`, pre-filled via `initialValue`, **Save Changes**, and **Cancel Edit**).
- **No-trigger fallback:** Running `/quicknote modal` without a UI `triggerId` (e.g., headless REST `commands.run`) returns a helpful message pointing to `/quicknote list`.

> **Live verified (`v0.2.1`):** Deployed to local Docker **Rocket.Chat 6.4.8** (`status: auto_enabled`) and tested interactively in `#general`: opening `/quicknote modal`, **Save Note** (with automatic textarea clear), inline **Edit** mode (`Edit note #3`, pre-filled `initialValue`, **Save Changes** with automatic textarea clear, **Cancel Edit**), and **Delete** all passed with zero UIKit or app errors.
>
> _Implementation note:_ In Rocket.Chat 6.4.8's UIKit renderer, rotating `blockId` alone (even with `initialValue: ""`) keeps local textarea state across `updateModalView` calls when `actionId` stays constant. Rotating both `blockId` and `actionId` per revision reliably clears the input on both **Save Note** and **Save Changes**.

## Live Demo

Opening `/quicknote modal` in `#general` on a local **Rocket.Chat 6.4.8** server (`v0.2.1` interactive UIKit modal after saving a note — textarea auto-cleared, `Edit` and `Delete` buttons on every row):

![Quick Note /quicknote modal live demo in Rocket.Chat](./docs/demo-quicknote-modal.png)

Inline **Edit** mode (`Edit note #3`, pre-filled input, `Cancel Edit`, `Save Changes`, and `(editing)` marker):

![Quick Note inline edit mode live demo in Rocket.Chat](./docs/demo-quicknote-modal-edit.png)

Running `/quicknote list` in `#general` (private ephemeral response via `notifyUser`):

![Quick Note /quicknote list live demo in Rocket.Chat](./docs/demo-quicknote-list.png)

## Verified Live Deployment (Rocket.Chat 6.4.8)

Packaged with `@rocket.chat/apps-cli/1.14.0` and deployed live to a local Docker **Rocket.Chat 6.4.8** + **MongoDB 6.0** workspace (`Apps-Engine 1.41.0-alpha.312`):

```text
> rc-apps deploy --url http://localhost:3000 --username rcadmin --password <password>
   Starting App Deployment to Server

   Getting Server Info... ✓
   Packaging the app... ✓
   Uploading App... ✓
```

Confirmed enabled via `GET /api/apps`:

```json
{
  "id": "b3692440-78ad-4750-a37b-fd2f76b6b8d0",
  "name": "Quick Note",
  "version": "0.1.0",
  "status": "manually_enabled",
  "private": true
}
```

Executed end-to-end via `POST /api/v1/commands.run` in `#general`:

```text
/quicknote help                       -> success=True
/quicknote Prepare GSoC 2027 proposal -> success=True
/quicknote Join Friday Tea Time       -> success=True
/quicknote list                       -> success=True
```

Verified persisted document in `rocketchat.rocketchat_apps_persistence`:

```json
{
  "appId": "b3692440-78ad-4750-a37b-fd2f76b6b8d0",
  "data": {
    "notes": [
      { "text": "Prepare GSoC 2027 proposal", "createdAt": "2026-12-27T17:12:26.266Z" },
      { "text": "Join Friday Tea Time", "createdAt": "2026-12-27T17:12:26.298Z" }
    ]
  }
}
```

> **Note:** Also verified packaging and upload against **Rocket.Chat 7.0.0** (`dist/quick-note_0.1.0.zip` uploaded cleanly); Rocket.Chat 7.0.0 Community enforces `Private apps: 0 / 0`, so live slash-command execution was verified on **Rocket.Chat 6.4.8**.

## Verified Output (TypeScript & Tests — `v0.2.1`)

Verified locally on **Node.js v24.14.0**:

```text
> npm run build
> tsc --noEmit
(0 errors)

> npm test
> node --experimental-strip-types --test tests/*.test.mts

✔ parseQuickNoteArgs returns help when no arguments are given
✔ parseQuickNoteArgs recognizes list, modal, ui, clear, and help subcommands
✔ parseQuickNoteArgs recognizes edit subcommand and validates arguments
✔ editNoteByIndex updates valid entries and rejects invalid index or blank text
✔ parseQuickNoteArgs recognizes search and delete subcommands
✔ parseQuickNoteArgs treats multi-word input as an add note action
✔ formatNotesList formats empty and populated note lists
✔ formatSearchResults matches case-insensitively and preserves note numbers
✔ deleteNoteByIndex removes valid entries and ignores out-of-range indices
✔ full /quicknote lifecycle works and keeps notes isolated per user
✔ buildQuickNotesModal renders empty state without clear action
✔ buildQuickNotesModal renders edit and delete buttons for saved notes plus clear all
✔ buildQuickNotesModal enters inline edit mode with initialValue and Cancel Edit
✔ extractNoteTextFromState reads rotated blockIds and actionIds cleanly
ℹ tests 14
ℹ suites 0
ℹ pass 14
ℹ fail 0
```

## Project Structure

```text
rc-quick-note-app/
├── .github/workflows/ci.yml
├── app.json
├── icon.png
├── package.json
├── tsconfig.json
├── QuickNoteApp.ts
├── src/
│   ├── commands/
│   │   └── QuickNoteCommand.ts
│   ├── modals/
│   │   └── quickNotesModal.ts
│   ├── storage/
│   │   └── notesStore.ts
│   └── utils/
│       └── noteHelpers.ts
└── tests/
    ├── noteHelpers.test.mts
    ├── quickNoteFlow.test.mts
    └── quickNotesModal.test.mts
```

## Run Locally

```bash
npm install
npm run build   # Type-check against @rocket.chat/apps-engine (tsc --noEmit)
npm test        # Run unit & lifecycle tests (Node.js 22.6+ / 24)
```

## Package & Deploy

```bash
npm install -g @rocket.chat/apps-cli
rc-apps package
rc-apps deploy --url http://localhost:3000 --username <admin> --password <password>
```
