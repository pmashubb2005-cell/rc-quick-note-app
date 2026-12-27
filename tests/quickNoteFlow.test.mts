import test from "node:test";
import assert from "node:assert/strict";
import {
  formatNotesList,
  HELP_TEXT,
  parseQuickNoteArgs,
  type NoteEntry,
} from "../src/utils/noteHelpers.ts";

/**
 * End-to-end simulation of the /quicknote persistence lifecycle
 * (add -> add -> list -> clear -> list) across isolated users.
 */
function createNoteSession() {
  const store = new Map<string, NoteEntry[]>();

  return function runCommand(userId: string, rawArgs: string[]): string {
    const parsed = parseQuickNoteArgs(rawArgs);
    const current = store.get(userId) ?? [];

    switch (parsed.action) {
      case "add": {
        const updated = [
          ...current,
          { text: parsed.text, createdAt: new Date().toISOString() },
        ];
        store.set(userId, updated);
        return `Saved note #${updated.length}: "${parsed.text}"`;
      }
      case "list":
        return formatNotesList(current);
      case "clear": {
        store.delete(userId);
        return current.length > 0
          ? `Cleared ${current.length} saved note(s).`
          : "No saved notes to clear.";
      }
      case "help":
      default:
        return HELP_TEXT;
    }
  };
}

test("full /quicknote lifecycle works and keeps notes isolated per user", () => {
  const run = createNoteSession();

  assert.equal(run("alice", []), HELP_TEXT);
  assert.equal(
    run("alice", ["Prepare", "GSoC", "proposal"]),
    'Saved note #1: "Prepare GSoC proposal"'
  );
  assert.equal(
    run("alice", ["Join", "Friday", "Tea", "Time"]),
    'Saved note #2: "Join Friday Tea Time"'
  );

  // Bob's notes are completely isolated from Alice's
  assert.match(run("bob", ["list"]), /don't have any saved notes/i);
  assert.equal(run("bob", ["clear"]), "No saved notes to clear.");

  // Alice sees both saved notes
  assert.equal(
    run("alice", ["list"]),
    "**Your quick notes (2):**\n1. Prepare GSoC proposal\n2. Join Friday Tea Time"
  );

  // Clearing Alice's notes removes only hers
  assert.equal(run("alice", ["clear"]), "Cleared 2 saved note(s).");
  assert.match(run("alice", ["list"]), /don't have any saved notes/i);
});
