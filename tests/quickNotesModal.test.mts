import test from "node:test";
import assert from "node:assert/strict";
import {
  buildQuickNotesModal,
  QUICK_NOTE_CLEAR_ACTION_ID,
  QUICK_NOTE_DELETE_ACTION_ID,
  QUICK_NOTE_INPUT_ACTION_ID,
  QUICK_NOTE_INPUT_BLOCK_ID,
  QUICK_NOTE_MODAL_ID,
} from "../src/modals/quickNotesModal.ts";

test("buildQuickNotesModal renders empty state without clear action", () => {
  const modal = buildQuickNotesModal("app-123", []);
  assert.equal(modal.id, QUICK_NOTE_MODAL_ID);
  assert.equal(modal.title.text, "Quick Notes");
  assert.equal(modal.submit.type, "button");
  assert.equal(modal.submit.text.text, "Save Note");
  assert.equal(modal.close.type, "button");
  assert.equal(modal.close.text.text, "Close");

  const inputBlock = modal.blocks.find((b) => b.type === "input");
  assert.ok(inputBlock);
  assert.equal(inputBlock.blockId, QUICK_NOTE_INPUT_BLOCK_ID);
  assert.equal(inputBlock.element.actionId, QUICK_NOTE_INPUT_ACTION_ID);

  const actionsBlock = modal.blocks.find((b) => b.type === "actions");
  assert.equal(actionsBlock, undefined);
});

test("buildQuickNotesModal renders saved notes with delete buttons and clear all", () => {
  const modal = buildQuickNotesModal("app-123", [
    { text: "Fix PR #1604 review notes", createdAt: "2026-12-30T05:00:00.000Z" },
    { text: "Draft GSoC proposal", createdAt: "2026-12-30T05:05:00.000Z" },
  ]);

  const itemSections = modal.blocks.filter(
    (b) => b.type === "section" && b.blockId?.startsWith("quicknote_item_")
  );
  assert.equal(itemSections.length, 2);
  assert.equal(itemSections[0].accessory?.actionId, QUICK_NOTE_DELETE_ACTION_ID);
  assert.equal(itemSections[0].accessory?.value, "1");
  assert.equal(itemSections[1].accessory?.value, "2");

  const actionsBlock = modal.blocks.find((b) => b.type === "actions");
  assert.ok(actionsBlock);
  assert.equal(actionsBlock.elements[0].actionId, QUICK_NOTE_CLEAR_ACTION_ID);
});
