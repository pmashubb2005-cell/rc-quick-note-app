<p align="center">
  <img src="./icon.png" alt="Quick Note App Icon" width="112" height="112" />
</p>

<h1 align="center">Quick Note — Rocket.Chat App</h1>

<p align="center">
  <a href="https://github.com/pmashubb2005-cell/rc-quick-note-app/actions/workflows/ci.yml"><img src="https://github.com/pmashubb2005-cell/rc-quick-note-app/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Rocket.Chat-Apps--Engine%20%5E1.44.0-F5455C" alt="Apps-Engine" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6" alt="TypeScript" />
</p>

A lightweight TypeScript **Rocket.Chat App** that lets users save, list, and clear personal quick notes from any room using the `/quicknote` slash command. All responses are delivered privately via `notifyUser`, and notes are persisted per user through the `@rocket.chat/apps-engine` persistence API (`RocketChatAssociationModel.USER`).

## Commands

| Command | Action |
|---|---|
| `/quicknote <text>` | Save a personal note |
| `/quicknote list` | View all your saved notes |
| `/quicknote clear` | Delete all your saved notes |
| `/quicknote help` | Show usage help |

## Verified Output (TypeScript & Tests)

Verified locally on **Node.js v24.14.0** against `@rocket.chat/apps-engine ^1.44.0`:

```text
> npm run build
> tsc --noEmit
(0 errors)

> npm test
> node --experimental-strip-types --test tests/*.test.ts

✔ parseQuickNoteArgs returns help when no arguments are given (1.123ms)
✔ parseQuickNoteArgs recognizes list, clear, and help subcommands (0.141ms)
✔ parseQuickNoteArgs treats multi-word input as an add note action (0.0938ms)
✔ formatNotesList formats empty and populated note lists (0.2813ms)
✔ full /quicknote lifecycle works and keeps notes isolated per user (3.6585ms)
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
    ├── noteHelpers.test.ts
    └── quickNoteFlow.test.ts
```

## Run Locally

```bash
npm install
npm run build   # Type-check against @rocket.chat/apps-engine (tsc --noEmit)
npm test        # Run unit & lifecycle tests (Node.js 22.6+ / 24)
```

## Deploy to a Local Rocket.Chat Server

```bash
npm install -g @rocket.chat/apps-cli
rc-apps deploy --url http://localhost:3000 --username <admin> --password <password>
```
