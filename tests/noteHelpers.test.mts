import test from "node:test";
import assert from "node:assert/strict";
import {
  deleteNoteByIndex,
  editNoteByIndex,
  formatNotesList,
  formatSearchResults,
  parseQuickNoteArgs,
} from "../src/utils/noteHelpers.ts";

test("parseQuickNoteArgs returns help when no arguments are given", () => {
  assert.deepEqual(parseQuickNoteArgs([]), { action: "help" });
  assert.deepEqual(parseQuickNoteArgs(["   "]), { action: "help" });
});

test("parseQuickNoteArgs recognizes list, modal, ui, clear, and help subcommands", () => {
  assert.deepEqual(parseQuickNoteArgs(["list"]), { action: "list" });
  assert.deepEqual(parseQuickNoteArgs(["modal"]), { action: "modal" });
  assert.deepEqual(parseQuickNoteArgs(["UI"]), { action: "modal" });
  assert.deepEqual(parseQuickNoteArgs(["CLEAR"]), { action: "clear" });
  assert.deepEqual(parseQuickNoteArgs(["Help"]), { action: "help" });
});

test("parseQuickNoteArgs recognizes edit subcommand and validates arguments", () => {
  assert.deepEqual(parseQuickNoteArgs(["edit", "2", "Updated", "note"]), {
    action: "edit",
    index: 2,
    text: "Updated note",
  });
  assert.deepEqual(parseQuickNoteArgs(["edit", "0", "Nope"]), {
    action: "add",
    text: "edit 0 Nope",
  });
  assert.deepEqual(parseQuickNoteArgs(["edit", "2"]), {
    action: "add",
    text: "edit 2",
  });
});

test("editNoteByIndex updates valid entries and rejects invalid index or blank text", () => {
  const notes = [
    { text: "Old first", createdAt: "2026-12-27T06:00:00.000Z" },
    { text: "Second", createdAt: "2026-12-27T06:05:00.000Z" },
  ];

  const badIndex = editNoteByIndex(notes, 3, "Updated");
  assert.equal(badIndex.previous, null);
  assert.deepEqual(badIndex.updated, notes);

  const blank = editNoteByIndex(notes, 1, "   ");
  assert.equal(blank.previous, null);
  assert.deepEqual(blank.updated, notes);

  const edited = editNoteByIndex(notes, 1, "New first");
  assert.equal(edited.previous?.text, "Old first");
  assert.equal(edited.updated[0].text, "New first");
  assert.equal(edited.updated[0].createdAt, "2026-12-27T06:00:00.000Z");
  assert.equal(edited.updated[1].text, "Second");
});

test("parseQuickNoteArgs recognizes search and delete subcommands", () => {
  assert.deepEqual(parseQuickNoteArgs(["search", "GSoC", "proposal"]), {
    action: "search",
    query: "GSoC proposal",
  });
  assert.deepEqual(parseQuickNoteArgs(["DELETE", "2"]), {
    action: "delete",
    index: 2,
  });
  assert.deepEqual(parseQuickNoteArgs(["delete", "0"]), {
    action: "add",
    text: "delete 0",
  });
  assert.deepEqual(parseQuickNoteArgs(["delete", "milk"]), {
    action: "add",
    text: "delete milk",
  });
});

test("parseQuickNoteArgs treats multi-word input as an add note action", () => {
  assert.deepEqual(parseQuickNoteArgs(["list", "GSoC", "tasks"]), {
    action: "add",
    text: "list GSoC tasks",
  });
});

test("formatNotesList formats empty and populated note lists", () => {
  assert.match(formatNotesList([]), /don't have any saved notes/i);
  assert.equal(
    formatNotesList([
      { text: "Review PR #1527", createdAt: "2026-12-27T06:00:00.000Z" },
      { text: "Join Friday Tea Time", createdAt: "2026-12-27T06:05:00.000Z" },
    ]),
    "*Your quick notes (2):*\n1. Review PR #1527\n2. Join Friday Tea Time"
  );
});

test("formatSearchResults matches case-insensitively and preserves note numbers", () => {
  const notes = [
    { text: "Prepare GSoC 2027 proposal", createdAt: "2026-12-27T06:00:00.000Z" },
    { text: "Join Friday Tea Time", createdAt: "2026-12-27T06:05:00.000Z" },
    { text: "Draft GSoC timeline", createdAt: "2026-12-27T06:10:00.000Z" },
  ];

  assert.equal(
    formatSearchResults(notes, "gsoc"),
    '*Matching notes for "gsoc" (2):*\n1. Prepare GSoC 2027 proposal\n3. Draft GSoC timeline'
  );
  assert.equal(formatSearchResults(notes, "missing"), 'No notes matched "missing".');
});

test("deleteNoteByIndex removes valid entries and ignores out-of-range indices", () => {
  const notes = [
    { text: "First", createdAt: "2026-12-27T06:00:00.000Z" },
    { text: "Second", createdAt: "2026-12-27T06:05:00.000Z" },
  ];

  const outOfRange = deleteNoteByIndex(notes, 3);
  assert.equal(outOfRange.removed, null);
  assert.deepEqual(outOfRange.updated, notes);

  const deleted = deleteNoteByIndex(notes, 1);
  assert.equal(deleted.removed?.text, "First");
  assert.deepEqual(deleted.updated, [notes[1]]);
});
