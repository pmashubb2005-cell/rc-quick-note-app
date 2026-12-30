import {
  IHttp,
  IModify,
  IPersistence,
  IRead,
} from "@rocket.chat/apps-engine/definition/accessors";
import {
  ISlashCommand,
  SlashCommandContext,
} from "@rocket.chat/apps-engine/definition/slashcommands";
import { UIKitSurfaceType } from "@rocket.chat/apps-engine/definition/uikit";
import { buildQuickNotesModal } from "../modals/quickNotesModal";
import {
  clearUserNotes,
  getUserNotes,
  saveUserNotes,
} from "../storage/notesStore";
import {
  deleteNoteByIndex,
  editNoteByIndex,
  formatNotesList,
  formatSearchResults,
  HELP_TEXT,
  NoteEntry,
  parseQuickNoteArgs,
} from "../utils/noteHelpers";

export class QuickNoteCommand implements ISlashCommand {
  public command = "quicknote";
  public i18nParamsExample = "add_list_search_edit_delete_modal_clear_or_help";
  public i18nDescription =
    "Save, list, search, edit, delete, clear, or manage quick notes in a modal.";
  public providesPreview = false;

  constructor(private readonly appId: string) {}

  public async executor(
    context: SlashCommandContext,
    read: IRead,
    modify: IModify,
    _http: IHttp,
    persistence: IPersistence
  ): Promise<void> {
    const sender = context.getSender();
    const room = context.getRoom();
    const parsed = parseQuickNoteArgs(context.getArguments());
    const currentNotes = await getUserNotes(read, sender.id);

    if (parsed.action === "modal") {
      const triggerId = context.getTriggerId();
      if (!triggerId) {
        await this.notify(
          modify,
          room,
          sender,
          "Unable to open the Quick Notes modal without a UI trigger. Try `/quicknote list` instead."
        );
        return;
      }

      const modal = buildQuickNotesModal(this.appId, currentNotes);
      await modify
        .getUiController()
        .openSurfaceView(
          { type: UIKitSurfaceType.MODAL, ...modal },
          { triggerId },
          sender
        );
      return;
    }

    let responseText: string;

    switch (parsed.action) {
      case "add": {
        const updatedNotes: NoteEntry[] = [
          ...currentNotes,
          { text: parsed.text, createdAt: new Date().toISOString() },
        ];
        await saveUserNotes(persistence, sender.id, updatedNotes);
        responseText = `Saved note #${updatedNotes.length}: "${parsed.text}"`;
        break;
      }
      case "list": {
        responseText = formatNotesList(currentNotes);
        break;
      }
      case "search": {
        responseText = formatSearchResults(currentNotes, parsed.query);
        break;
      }
      case "edit": {
        const { previous, updated } = editNoteByIndex(
          currentNotes,
          parsed.index,
          parsed.text
        );
        if (!previous) {
          responseText = `Note #${parsed.index} not found. You currently have ${currentNotes.length} saved note(s).`;
        } else {
          await saveUserNotes(persistence, sender.id, updated);
          responseText = `Updated note #${parsed.index}: "${parsed.text}"`;
        }
        break;
      }
      case "delete": {
        const { removed, updated } = deleteNoteByIndex(
          currentNotes,
          parsed.index
        );
        if (!removed) {
          responseText = `Note #${parsed.index} not found. You currently have ${currentNotes.length} saved note(s).`;
        } else {
          await saveUserNotes(persistence, sender.id, updated);
          responseText = `Deleted note #${parsed.index}: "${removed.text}"`;
        }
        break;
      }
      case "clear": {
        await clearUserNotes(persistence, sender.id);
        responseText =
          currentNotes.length > 0
            ? `Cleared ${currentNotes.length} saved note(s).`
            : "No saved notes to clear.";
        break;
      }
      case "help":
      default: {
        responseText = HELP_TEXT;
        break;
      }
    }

    await this.notify(modify, room, sender, responseText);
  }

  private async notify(
    modify: IModify,
    room: ReturnType<SlashCommandContext["getRoom"]>,
    sender: ReturnType<SlashCommandContext["getSender"]>,
    text: string
  ): Promise<void> {
    const message = modify
      .getCreator()
      .startMessage()
      .setRoom(room)
      .setSender(sender)
      .setText(text);

    await modify.getNotifier().notifyUser(sender, message.getMessage());
  }
}
