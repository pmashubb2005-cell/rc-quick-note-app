import test from "node:test";
import assert from "node:assert/strict";
import {
  formatNotesList,
  parseQuickNoteArgs,
} from "../src/utils/noteHelpers.ts";

test("parseQuickNoteArgs returns help when no arguments are given", () => {
  assert.deepEqual(parseQuickNoteArgs([]), { action: "help" });
  assert.deepEqual(parseQuickNoteArgs(["   "]), { action: "help" });
});

test("parseQuickNoteArgs recognizes list, clear, and help subcommands", () => {
  assert.deepEqual(parseQuickNoteArgs(["list"]), { action: "list" });
  assert.deepEqual(parseQuickNoteArgs(["CLEAR"]), { action: "clear" });
  assert.deepEqual(parseQuickNoteArgs(["Help"]), { action: "help" });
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
    "**Your quick notes (2):**\n1. Review PR #1527\n2. Join Friday Tea Time"
  );
});
