import {
  IHttp,
  IModify,
  IPersistence,
  IRead,
} from "@rocket.chat/apps-engine/definition/accessors";
import {
  RocketChatAssociationModel,
  RocketChatAssociationRecord,
} from "@rocket.chat/apps-engine/definition/metadata";
import {
  ISlashCommand,
  SlashCommandContext,
} from "@rocket.chat/apps-engine/definition/slashcommands";
import {
  deleteNoteByIndex,
  formatNotesList,
  formatSearchResults,
  HELP_TEXT,
  NoteEntry,
  parseQuickNoteArgs,
} from "../utils/noteHelpers";

interface StoredNotes {
  notes: NoteEntry[];
}

export class QuickNoteCommand implements ISlashCommand {
  public command = "quicknote";
  public i18nParamsExample = "add_list_search_delete_clear_or_help";
  public i18nDescription =
    "Save, list, search, delete, or clear personal quick notes.";
  public providesPreview = false;

  public async executor(
    context: SlashCommandContext,
    read: IRead,
    modify: IModify,
    _http: IHttp,
    persistence: IPersistence
  ): Promise<void> {
    const sender = context.getSender();
    const room = context.getRoom();
    const association = new RocketChatAssociationRecord(
      RocketChatAssociationModel.USER,
      sender.id
    );

    const parsed = parseQuickNoteArgs(context.getArguments());
    const persistenceRead = read.getPersistenceReader();
    const existingRecords = (await persistenceRead.readByAssociation(
      association
    )) as StoredNotes[];
    const currentNotes: NoteEntry[] = existingRecords[0]?.notes ?? [];

    let responseText: string;

    switch (parsed.action) {
      case "add": {
        const updatedNotes: NoteEntry[] = [
          ...currentNotes,
          { text: parsed.text, createdAt: new Date().toISOString() },
        ];
        await persistence.updateByAssociation(
          association,
          { notes: updatedNotes },
          true
        );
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
      case "delete": {
        const { removed, updated } = deleteNoteByIndex(
          currentNotes,
          parsed.index
        );
        if (!removed) {
          responseText = `Note #${parsed.index} not found. You currently have ${currentNotes.length} saved note(s).`;
        } else if (updated.length === 0) {
          await persistence.removeByAssociation(association);
          responseText = `Deleted note #${parsed.index}: "${removed.text}"`;
        } else {
          await persistence.updateByAssociation(
            association,
            { notes: updated },
            true
          );
          responseText = `Deleted note #${parsed.index}: "${removed.text}"`;
        }
        break;
      }
      case "clear": {
        await persistence.removeByAssociation(association);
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

    const message = modify
      .getCreator()
      .startMessage()
      .setRoom(room)
      .setSender(sender)
      .setText(responseText);

    await modify.getNotifier().notifyUser(sender, message.getMessage());
  }
}
