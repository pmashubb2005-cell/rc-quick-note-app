import test from "node:test";
import assert from "node:assert/strict";
import {
  deleteNoteByIndex,
  editNoteByIndex,
  formatNotesList,
  formatSearchResults,
  HELP_TEXT,
  parseQuickNoteArgs,
  type NoteEntry,
} from "../src/utils/noteHelpers.ts";

/**
 * End-to-end simulation of the /quicknote persistence lifecycle
 * (add -> add -> search -> delete -> list -> clear -> list) across isolated users.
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
      case "search":
        return formatSearchResults(current, parsed.query);
      case "edit": {
        const { previous, updated } = editNoteByIndex(
          current,
          parsed.index,
          parsed.text
        );
        if (!previous) {
          return `Note #${parsed.index} not found. You currently have ${current.length} saved note(s).`;
        }
        store.set(userId, updated);
        return `Updated note #${parsed.index}: "${parsed.text}"`;
      }
      case "delete": {
        const { removed, updated } = deleteNoteByIndex(current, parsed.index);
        if (!removed) {
          return `Note #${parsed.index} not found. You currently have ${current.length} saved note(s).`;
        }
        if (updated.length === 0) {
          store.delete(userId);
        } else {
          store.set(userId, updated);
        }
        return `Deleted note #${parsed.index}: "${removed.text}"`;
      }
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

  // Alice sees both saved notes and can search/delete individually
  assert.equal(
    run("alice", ["list"]),
    "*Your quick notes (2):*\n1. Prepare GSoC proposal\n2. Join Friday Tea Time"
  );
  assert.equal(
    run("alice", ["search", "tea"]),
    '*Matching notes for "tea" (1):*\n2. Join Friday Tea Time'
  );
  assert.equal(
    run("alice", ["edit", "2", "Join", "Community", "Call"]),
    'Updated note #2: "Join Community Call"'
  );
  assert.equal(
    run("alice", ["delete", "5"]),
    "Note #5 not found. You currently have 2 saved note(s)."
  );
  assert.equal(
    run("alice", ["delete", "1"]),
    'Deleted note #1: "Prepare GSoC proposal"'
  );
  assert.equal(
    run("alice", ["list"]),
    "*Your quick notes (1):*\n1. Join Community Call"
  );

  // Clearing Alice's remaining note removes only hers
  assert.equal(run("alice", ["clear"]), "Cleared 1 saved note(s).");
  assert.match(run("alice", ["list"]), /don't have any saved notes/i);
});
