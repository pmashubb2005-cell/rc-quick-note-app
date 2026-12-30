import type { ButtonElement, LayoutBlock } from "@rocket.chat/ui-kit";
import type { NoteEntry } from "../utils/noteHelpers";

export const QUICK_NOTE_MODAL_ID = "quicknote-modal";
export const QUICK_NOTE_INPUT_BLOCK_ID = "quicknote_input_block";
export const QUICK_NOTE_INPUT_ACTION_ID = "quicknote_text";
export const QUICK_NOTE_DELETE_ACTION_ID = "quicknote_delete";
export const QUICK_NOTE_CLEAR_ACTION_ID = "quicknote_clear";
export const QUICK_NOTE_SUBMIT_ACTION_ID = "quicknote_submit";
export const QUICK_NOTE_CLOSE_ACTION_ID = "quicknote_close";

export interface QuickNotesModalView {
  id: string;
  title: { type: "plain_text"; text: string };
  submit: ButtonElement;
  close: ButtonElement;
  blocks: LayoutBlock[];
}

export function buildQuickNotesModal(
  appId: string,
  notes: NoteEntry[]
): QuickNotesModalView {
  const blocks: LayoutBlock[] = [
    {
      type: "input",
      blockId: QUICK_NOTE_INPUT_BLOCK_ID,
      label: { type: "plain_text", text: "Add a new quick note" },
      element: {
        type: "plain_text_input",
        appId,
        blockId: QUICK_NOTE_INPUT_BLOCK_ID,
        actionId: QUICK_NOTE_INPUT_ACTION_ID,
        placeholder: { type: "plain_text", text: "Write your note here..." },
        multiline: true,
      },
    },
    { type: "divider" },
  ];

  if (notes.length === 0) {
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: "_No saved notes yet. Type a note above and click *Save Note*._",
      },
    });
  } else {
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Saved notes (${notes.length})*`,
      },
    });

    notes.forEach((note, idx) => {
      const number = idx + 1;
      blocks.push({
        type: "section",
        blockId: `quicknote_item_${number}`,
        text: {
          type: "mrkdwn",
          text: `*${number}.* ${note.text}`,
        },
        accessory: {
          type: "button",
          appId,
          blockId: `quicknote_item_${number}`,
          actionId: QUICK_NOTE_DELETE_ACTION_ID,
          text: { type: "plain_text", text: "Delete" },
          value: String(number),
          style: "danger",
        },
      });
    });

    blocks.push({ type: "divider" });
    blocks.push({
      type: "actions",
      blockId: "quicknote_footer_actions",
      elements: [
        {
          type: "button",
          appId,
          blockId: "quicknote_footer_actions",
          actionId: QUICK_NOTE_CLEAR_ACTION_ID,
          text: { type: "plain_text", text: "Clear all notes" },
          style: "danger",
        },
      ],
    });
  }

  return {
    id: QUICK_NOTE_MODAL_ID,
    title: { type: "plain_text", text: "Quick Notes" },
    submit: {
      type: "button",
      appId,
      blockId: QUICK_NOTE_MODAL_ID,
      actionId: QUICK_NOTE_SUBMIT_ACTION_ID,
      text: { type: "plain_text", text: "Save Note" },
    },
    close: {
      type: "button",
      appId,
      blockId: QUICK_NOTE_MODAL_ID,
      actionId: QUICK_NOTE_CLOSE_ACTION_ID,
      text: { type: "plain_text", text: "Close" },
    },
    blocks,
  };
}
