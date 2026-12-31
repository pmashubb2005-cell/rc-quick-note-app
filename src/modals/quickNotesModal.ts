import type { ButtonElement, LayoutBlock } from "@rocket.chat/ui-kit";
import type { NoteEntry } from "../utils/noteHelpers";

export const QUICK_NOTE_MODAL_ID = "quicknote-modal";
export const QUICK_NOTE_INPUT_BLOCK_PREFIX = "quicknote_input_block";
export const QUICK_NOTE_INPUT_ACTION_ID = "quicknote_text";
export const QUICK_NOTE_EDIT_ACTION_ID = "quicknote_edit";
export const QUICK_NOTE_CANCEL_EDIT_ACTION_ID = "quicknote_cancel_edit";
export const QUICK_NOTE_DELETE_ACTION_ID = "quicknote_delete";
export const QUICK_NOTE_CLEAR_ACTION_ID = "quicknote_clear";
export const QUICK_NOTE_SUBMIT_ACTION_ID = "quicknote_submit";
export const QUICK_NOTE_CLOSE_ACTION_ID = "quicknote_close";

export interface ModalMetadata {
  editingIndex?: number;
  inputRevision?: number;
}

export interface QuickNotesModalOptions {
  editingIndex?: number;
  inputRevision?: number;
}

export interface QuickNotesModalView {
  id: string;
  title: { type: "plain_text"; text: string };
  submit: ButtonElement;
  close: ButtonElement;
  private_metadata: string;
  blocks: LayoutBlock[];
}

export function getInputBlockId(inputRevision = 0): string {
  return inputRevision > 0
    ? `${QUICK_NOTE_INPUT_BLOCK_PREFIX}_${inputRevision}`
    : QUICK_NOTE_INPUT_BLOCK_PREFIX;
}

export function parseModalMetadata(raw?: string): ModalMetadata {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as ModalMetadata;
    const result: ModalMetadata = {};
    if (
      typeof parsed.editingIndex === "number" &&
      Number.isSafeInteger(parsed.editingIndex) &&
      parsed.editingIndex >= 1
    ) {
      result.editingIndex = parsed.editingIndex;
    }
    if (
      typeof parsed.inputRevision === "number" &&
      Number.isSafeInteger(parsed.inputRevision) &&
      parsed.inputRevision >= 0
    ) {
      result.inputRevision = parsed.inputRevision;
    }
    return result;
  } catch {
    return {};
  }
}

export function getInputActionId(inputRevision = 0): string {
  return inputRevision > 0
    ? `${QUICK_NOTE_INPUT_ACTION_ID}_${inputRevision}`
    : QUICK_NOTE_INPUT_ACTION_ID;
}

export function extractNoteTextFromState(
  state: Record<string, Record<string, string | undefined>> | undefined,
  inputRevision = 0
): string {
  if (!state) {
    return "";
  }
  const expectedBlockId = getInputBlockId(inputRevision);
  const expectedActionId = getInputActionId(inputRevision);
  const blockState =
    expectedBlockId in state
      ? state[expectedBlockId]
      : state[
          Object.keys(state).find((key) =>
            key.startsWith(QUICK_NOTE_INPUT_BLOCK_PREFIX)
          ) ?? ""
        ];
  if (!blockState) {
    return "";
  }
  if (expectedActionId in blockState) {
    return blockState[expectedActionId] ?? "";
  }
  const matchingActionKey = Object.keys(blockState).find((key) =>
    key.startsWith(QUICK_NOTE_INPUT_ACTION_ID)
  );
  return matchingActionKey ? (blockState[matchingActionKey] ?? "") : "";
}

export function buildQuickNotesModal(
  appId: string,
  notes: NoteEntry[],
  options: QuickNotesModalOptions = {}
): QuickNotesModalView {
  const inputRevision = options.inputRevision ?? 0;
  const editingIndex =
    options.editingIndex &&
    options.editingIndex >= 1 &&
    options.editingIndex <= notes.length
      ? options.editingIndex
      : undefined;
  const isEditing = editingIndex !== undefined;
  const inputBlockId = getInputBlockId(inputRevision);
  const inputActionId = getInputActionId(inputRevision);
  const initialValue = isEditing ? notes[editingIndex - 1].text : "";

  const blocks: LayoutBlock[] = [
    {
      type: "input",
      blockId: inputBlockId,
      label: {
        type: "plain_text",
        text: isEditing
          ? `Edit note #${editingIndex}`
          : "Add a new quick note",
      },
      element: {
        type: "plain_text_input",
        appId,
        blockId: inputBlockId,
        actionId: inputActionId,
        placeholder: { type: "plain_text", text: "Write your note here..." },
        initialValue,
        multiline: true,
      },
    },
  ];

  if (isEditing) {
    blocks.push({
      type: "actions",
      blockId: "quicknote_edit_controls",
      elements: [
        {
          type: "button",
          appId,
          blockId: "quicknote_edit_controls",
          actionId: QUICK_NOTE_CANCEL_EDIT_ACTION_ID,
          text: { type: "plain_text", text: "Cancel Edit" },
        },
      ],
    });
  }

  blocks.push({ type: "divider" });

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
      const isCurrentEdit = editingIndex === number;
      blocks.push({
        type: "section",
        blockId: `quicknote_item_${number}`,
        text: {
          type: "mrkdwn",
          text: isCurrentEdit
            ? `*${number}.* ${note.text} _(editing)_`
            : `*${number}.* ${note.text}`,
        },
      });
      blocks.push({
        type: "actions",
        blockId: `quicknote_item_actions_${number}`,
        elements: [
          {
            type: "button",
            appId,
            blockId: `quicknote_item_actions_${number}`,
            actionId: QUICK_NOTE_EDIT_ACTION_ID,
            text: { type: "plain_text", text: "Edit" },
            value: String(number),
          },
          {
            type: "button",
            appId,
            blockId: `quicknote_item_actions_${number}`,
            actionId: QUICK_NOTE_DELETE_ACTION_ID,
            text: { type: "plain_text", text: "Delete" },
            value: String(number),
            style: "danger",
          },
        ],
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
      text: {
        type: "plain_text",
        text: isEditing ? "Save Changes" : "Save Note",
      },
    },
    close: {
      type: "button",
      appId,
      blockId: QUICK_NOTE_MODAL_ID,
      actionId: QUICK_NOTE_CLOSE_ACTION_ID,
      text: { type: "plain_text", text: "Close" },
    },
    private_metadata: JSON.stringify({
      ...(isEditing ? { editingIndex } : {}),
      inputRevision,
    } satisfies ModalMetadata),
    blocks,
  };
}
