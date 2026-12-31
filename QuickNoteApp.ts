import {
  IAppAccessors,
  IConfigurationExtend,
  IHttp,
  ILogger,
  IModify,
  IPersistence,
  IRead,
} from "@rocket.chat/apps-engine/definition/accessors";
import { App } from "@rocket.chat/apps-engine/definition/App";
import { IAppInfo } from "@rocket.chat/apps-engine/definition/metadata";
import {
  IUIKitInteractionHandler,
  IUIKitResponse,
  UIKitBlockInteractionContext,
  UIKitViewSubmitInteractionContext,
} from "@rocket.chat/apps-engine/definition/uikit";
import { QuickNoteCommand } from "./src/commands/QuickNoteCommand";
import {
  buildQuickNotesModal,
  extractNoteTextFromState,
  getInputActionId,
  parseModalMetadata,
  QUICK_NOTE_CANCEL_EDIT_ACTION_ID,
  QUICK_NOTE_CLEAR_ACTION_ID,
  QUICK_NOTE_DELETE_ACTION_ID,
  QUICK_NOTE_EDIT_ACTION_ID,
  QUICK_NOTE_MODAL_ID,
} from "./src/modals/quickNotesModal";
import {
  clearUserNotes,
  getUserNotes,
  saveUserNotes,
} from "./src/storage/notesStore";
import {
  deleteNoteByIndex,
  editNoteByIndex,
  NoteEntry,
} from "./src/utils/noteHelpers";

export class QuickNoteApp extends App implements IUIKitInteractionHandler {
  constructor(info: IAppInfo, logger: ILogger, accessors: IAppAccessors) {
    super(info, logger, accessors);
  }

  protected async extendConfiguration(
    configuration: IConfigurationExtend
  ): Promise<void> {
    await configuration.slashCommands.provideSlashCommand(
      new QuickNoteCommand(this.getID())
    );
  }

  public async executeViewSubmitHandler(
    context: UIKitViewSubmitInteractionContext,
    read: IRead,
    _http: IHttp,
    persistence: IPersistence
  ): Promise<IUIKitResponse> {
    const data = context.getInteractionData();
    if (data.view.id !== QUICK_NOTE_MODAL_ID) {
      return context.getInteractionResponder().successResponse();
    }

    const metadata = parseModalMetadata(data.view.private_metadata);
    const currentRevision = metadata.inputRevision ?? 0;
    const currentInputActionId = getInputActionId(currentRevision);
    const state = data.view.state as
      | Record<string, Record<string, string | undefined>>
      | undefined;
    const text = extractNoteTextFromState(state, currentRevision).trim();

    if (!text) {
      return context.getInteractionResponder().viewErrorResponse({
        viewId: QUICK_NOTE_MODAL_ID,
        errors: {
          [currentInputActionId]: "Please enter a note before saving.",
        },
      });
    }

    const currentNotes = await getUserNotes(read, data.user.id);
    let updatedNotes: NoteEntry[];

    if (metadata.editingIndex !== undefined) {
      const { previous, updated } = editNoteByIndex(
        currentNotes,
        metadata.editingIndex,
        text
      );
      if (!previous) {
        return context.getInteractionResponder().viewErrorResponse({
          viewId: QUICK_NOTE_MODAL_ID,
          errors: {
            [currentInputActionId]:
              "That note no longer exists. Click Cancel Edit to return to your list.",
          },
        });
      }
      updatedNotes = updated;
    } else {
      updatedNotes = [
        ...currentNotes,
        { text, createdAt: new Date().toISOString() },
      ];
    }

    await saveUserNotes(persistence, data.user.id, updatedNotes);

    // Rotate both blockId and actionId so Rocket.Chat remounts the input cleanly.
    const updatedModal = buildQuickNotesModal(this.getID(), updatedNotes, {
      inputRevision: currentRevision + 1,
    });
    return context
      .getInteractionResponder()
      .updateModalViewResponse(updatedModal);
  }

  public async executeBlockActionHandler(
    context: UIKitBlockInteractionContext,
    read: IRead,
    _http: IHttp,
    persistence: IPersistence,
    _modify: IModify
  ): Promise<IUIKitResponse> {
    const data = context.getInteractionData();
    const userId = data.user.id;
    const nextRevision = Date.now();

    if (data.actionId === QUICK_NOTE_EDIT_ACTION_ID) {
      const index = Number(data.value);
      const currentNotes = await getUserNotes(read, userId);
      const updatedModal = buildQuickNotesModal(this.getID(), currentNotes, {
        editingIndex: index,
        inputRevision: nextRevision,
      });
      return context
        .getInteractionResponder()
        .updateModalViewResponse(updatedModal);
    }

    if (data.actionId === QUICK_NOTE_CANCEL_EDIT_ACTION_ID) {
      const currentNotes = await getUserNotes(read, userId);
      const updatedModal = buildQuickNotesModal(this.getID(), currentNotes, {
        inputRevision: nextRevision,
      });
      return context
        .getInteractionResponder()
        .updateModalViewResponse(updatedModal);
    }

    if (data.actionId === QUICK_NOTE_DELETE_ACTION_ID) {
      const index = Number(data.value);
      const currentNotes = await getUserNotes(read, userId);
      const { removed, updated } = deleteNoteByIndex(currentNotes, index);

      if (removed) {
        await saveUserNotes(persistence, userId, updated);
      }

      const updatedModal = buildQuickNotesModal(this.getID(), updated, {
        inputRevision: nextRevision,
      });
      return context
        .getInteractionResponder()
        .updateModalViewResponse(updatedModal);
    }

    if (data.actionId === QUICK_NOTE_CLEAR_ACTION_ID) {
      await clearUserNotes(persistence, userId);
      const updatedModal = buildQuickNotesModal(this.getID(), [], {
        inputRevision: nextRevision,
      });
      return context
        .getInteractionResponder()
        .updateModalViewResponse(updatedModal);
    }

    return context.getInteractionResponder().successResponse();
  }
}
