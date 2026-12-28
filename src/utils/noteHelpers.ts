export interface NoteEntry {
  text: string;
  createdAt: string;
}

export type ParsedCommand =
  | { action: "add"; text: string }
  | { action: "list" }
  | { action: "search"; query: string }
  | { action: "delete"; index: number }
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
  if (first === "search" && cleaned.length >= 2) {
    return { action: "search", query: cleaned.slice(1).join(" ") };
  }
  if (first === "delete" && cleaned.length === 2 && /^\d+$/.test(cleaned[1])) {
    const index = Number(cleaned[1]);
    if (Number.isSafeInteger(index) && index >= 1) {
      return { action: "delete", index };
    }
  }

  return { action: "add", text: cleaned.join(" ") };
}

export function deleteNoteByIndex(
  notes: NoteEntry[],
  index: number
): { removed: NoteEntry | null; updated: NoteEntry[] } {
  if (index < 1 || index > notes.length) {
    return { removed: null, updated: notes };
  }

  const removed = notes[index - 1];
  const updated = notes.filter((_, idx) => idx !== index - 1);
  return { removed, updated };
}

export function formatNotesList(notes: NoteEntry[]): string {
  if (notes.length === 0) {
    return "You don't have any saved notes yet. Add one with `/quicknote <your note>`.";
  }

  const lines = notes.map((note, idx) => `${idx + 1}. ${note.text}`);
  return `*Your quick notes (${notes.length}):*\n${lines.join("\n")}`;
}

export function formatSearchResults(notes: NoteEntry[], query: string): string {
  const needle = query.toLowerCase();
  const matches = notes
    .map((note, idx) => ({ number: idx + 1, text: note.text }))
    .filter((entry) => entry.text.toLowerCase().includes(needle));

  if (matches.length === 0) {
    return `No notes matched "${query}".`;
  }

  const lines = matches.map((entry) => `${entry.number}. ${entry.text}`);
  return `*Matching notes for "${query}" (${matches.length}):*\n${lines.join("\n")}`;
}

export const HELP_TEXT = [
  "*Quick Note usage:*",
  "- `/quicknote <text>` — Save a personal note",
  "- `/quicknote list` — View your saved notes",
  "- `/quicknote search <keyword>` — Search your saved notes",
  "- `/quicknote delete <number>` — Delete a specific note by number",
  "- `/quicknote clear` — Delete all your saved notes",
  "- `/quicknote help` — Show this help message",
].join("\n");
