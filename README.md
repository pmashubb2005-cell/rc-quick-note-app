<p align="center">
  <img src="./icon.png" alt="Quick Note App Icon" width="112" height="112" />
</p>

<h1 align="center">Quick Note — Rocket.Chat App</h1>

<p align="center">
  <a href="https://github.com/pmashubb2005-cell/rc-quick-note-app/actions/workflows/ci.yml"><img src="https://github.com/pmashubb2005-cell/rc-quick-note-app/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Rocket.Chat-Apps--Engine%20%5E1.41.0-F5455C" alt="Apps-Engine" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6" alt="TypeScript" />
</p>

A lightweight TypeScript **Rocket.Chat App** that lets users save, list, search, delete, and clear personal quick notes from any room using the `/quicknote` slash command. All responses are delivered privately via `notifyUser`, and notes are persisted per user through the `@rocket.chat/apps-engine` persistence API (`RocketChatAssociationModel.USER`).

## Commands

| Command | Action |
|---|---|
| `/quicknote <text>` | Save a personal note |
| `/quicknote list` | View all your saved notes |
| `/quicknote search <keyword>` | Search saved notes (case-insensitive, keeps note numbers) |
| `/quicknote delete <number>` | Delete a specific saved note by number |
| `/quicknote clear` | Delete all your saved notes |
| `/quicknote help` | Show usage help |

## Live Demo

Running `/quicknote list` in `#general` on a local **Rocket.Chat 6.4.8** server (private ephemeral response via `notifyUser`):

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

## Verified Output (TypeScript & Tests)

Verified locally on **Node.js v24.14.0**:

```text
> npm run build
> tsc --noEmit
(0 errors)

> npm test
> node --experimental-strip-types --test tests/*.test.mts

✔ parseQuickNoteArgs returns help when no arguments are given (1.2758ms)
✔ parseQuickNoteArgs recognizes list, clear, and help subcommands (0.1758ms)
✔ parseQuickNoteArgs treats multi-word input as an add note action (0.1271ms)
✔ formatNotesList formats empty and populated note lists (0.3163ms)
✔ full /quicknote lifecycle works and keeps notes isolated per user (1.7535ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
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
│   └── utils/
│       └── noteHelpers.ts
└── tests/
    ├── noteHelpers.test.mts
    └── quickNoteFlow.test.mts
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
