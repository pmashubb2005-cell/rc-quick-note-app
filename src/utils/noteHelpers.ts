export interface NoteEntry {
  text: string;
  createdAt: string;
}

export type ParsedCommand =
  | { action: "add"; text: string }
  | { action: "list" }
  | { action: "clear" }
  | { action: "help" };

export function parseQuickNoteArgs(args: string[]): ParsedCommand {
  const cleaned = args.map((a) => a.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return { action: "help" };
  }

  const first = cleaned[0].toLowerCase();
  if (first === "list" && cleaned.length === 1) {
    return { action: "list" };
  }
  if (first === "clear" && cleaned.length === 1) {
    return { action: "clear" };
  }
  if (first === "help" && cleaned.length === 1) {
    return { action: "help" };
  }

  return { action: "add", text: cleaned.join(" ") };
}

export function formatNotesList(notes: NoteEntry[]): string {
  if (notes.length === 0) {
    return "You don't have any saved notes yet. Add one with `/quicknote <your note>`.";
  }

  const lines = notes.map((note, idx) => `${idx + 1}. ${note.text}`);
  return `**Your quick notes (${notes.length}):**\n${lines.join("\n")}`;
}

export const HELP_TEXT = [
  "**Quick Note usage:**",
  "- `/quicknote <text>` — Save a personal note",
  "- `/quicknote list` — View your saved notes",
  "- `/quicknote clear` — Delete all your saved notes",
  "- `/quicknote help` — Show this help message",
].join("\n");
