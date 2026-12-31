import test from "node:test";
import assert from "node:assert/strict";
import {
  buildQuickNotesModal,
  extractNoteTextFromState,
  getInputActionId,
  getInputBlockId,
  parseModalMetadata,
  QUICK_NOTE_CANCEL_EDIT_ACTION_ID,
  QUICK_NOTE_CLEAR_ACTION_ID,
  QUICK_NOTE_DELETE_ACTION_ID,
  QUICK_NOTE_EDIT_ACTION_ID,
  QUICK_NOTE_INPUT_ACTION_ID,
  QUICK_NOTE_MODAL_ID,
} from "../src/modals/quickNotesModal.ts";

const sampleNotes = [
  { text: "Fix PR #1604 review notes", createdAt: "2026-12-30T05:00:00.000Z" },
  { text: "Draft GSoC proposal", createdAt: "2026-12-30T05:05:00.000Z" },
];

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
  assert.equal(inputBlock.blockId, getInputBlockId(0));
  assert.equal(inputBlock.element.actionId, QUICK_NOTE_INPUT_ACTION_ID);

  const actionsBlock = modal.blocks.find((b) => b.type === "actions");
  assert.equal(actionsBlock, undefined);
});

test("buildQuickNotesModal renders edit and delete buttons for saved notes plus clear all", () => {
  const modal = buildQuickNotesModal("app-123", sampleNotes, {
    inputRevision: 2,
  });

  const inputBlock = modal.blocks.find((b) => b.type === "input");
  assert.ok(inputBlock);
  assert.equal(inputBlock.blockId, getInputBlockId(2));
  assert.equal(inputBlock.element.actionId, getInputActionId(2));

  const itemActionBlocks = modal.blocks.filter(
    (b) => b.type === "actions" && b.blockId?.startsWith("quicknote_item_actions_")
  );
  assert.equal(itemActionBlocks.length, 2);
  assert.equal(itemActionBlocks[0].elements[0].actionId, QUICK_NOTE_EDIT_ACTION_ID);
  assert.equal(itemActionBlocks[0].elements[0].value, "1");
  assert.equal(itemActionBlocks[0].elements[1].actionId, QUICK_NOTE_DELETE_ACTION_ID);
  assert.equal(itemActionBlocks[0].elements[1].value, "1");

  const footer = modal.blocks.find(
    (b) => b.type === "actions" && b.blockId === "quicknote_footer_actions"
  );
  assert.ok(footer);
  assert.equal(footer.elements[0].actionId, QUICK_NOTE_CLEAR_ACTION_ID);
});

test("buildQuickNotesModal enters inline edit mode with initialValue and Cancel Edit", () => {
  const modal = buildQuickNotesModal("app-123", sampleNotes, {
    editingIndex: 2,
    inputRevision: 5,
  });

  assert.equal(modal.submit.text.text, "Save Changes");
  assert.deepEqual(parseModalMetadata(modal.private_metadata), {
    editingIndex: 2,
    inputRevision: 5,
  });

  const inputBlock = modal.blocks.find((b) => b.type === "input");
  assert.ok(inputBlock);
  assert.equal(inputBlock.label.text, "Edit note #2");
  assert.equal(inputBlock.element.initialValue, "Draft GSoC proposal");

  const editControls = modal.blocks.find(
    (b) => b.type === "actions" && b.blockId === "quicknote_edit_controls"
  );
  assert.ok(editControls);
  assert.equal(editControls.elements[0].actionId, QUICK_NOTE_CANCEL_EDIT_ACTION_ID);
});

test("extractNoteTextFromState reads rotated blockIds and actionIds cleanly", () => {
  assert.equal(
    extractNoteTextFromState(
      {
        [getInputBlockId(3)]: { [getInputActionId(3)]: "Updated text" },
      },
      3
    ),
    "Updated text"
  );
  assert.equal(
    extractNoteTextFromState(
      {
        [getInputBlockId(99)]: { [getInputActionId(99)]: "Fallback text" },
      },
      1
    ),
    "Fallback text"
  );
  assert.equal(extractNoteTextFromState(undefined, 0), "");
});
