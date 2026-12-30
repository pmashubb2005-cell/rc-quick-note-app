import {
  IPersistence,
  IRead,
} from "@rocket.chat/apps-engine/definition/accessors";
import {
  RocketChatAssociationModel,
  RocketChatAssociationRecord,
} from "@rocket.chat/apps-engine/definition/metadata";
import { NoteEntry } from "../utils/noteHelpers";

interface StoredNotes {
  notes: NoteEntry[];
}

function getUserAssociation(userId: string): RocketChatAssociationRecord {
  return new RocketChatAssociationRecord(
    RocketChatAssociationModel.USER,
    userId
  );
}

export async function getUserNotes(
  read: IRead,
  userId: string
): Promise<NoteEntry[]> {
  const association = getUserAssociation(userId);
  const existingRecords = (await read
    .getPersistenceReader()
    .readByAssociation(association)) as StoredNotes[];
  return existingRecords[0]?.notes ?? [];
}

export async function saveUserNotes(
  persistence: IPersistence,
  userId: string,
  notes: NoteEntry[]
): Promise<void> {
  const association = getUserAssociation(userId);
  if (notes.length === 0) {
    await persistence.removeByAssociation(association);
    return;
  }
  await persistence.updateByAssociation(association, { notes }, true);
}

export async function clearUserNotes(
  persistence: IPersistence,
  userId: string
): Promise<void> {
  await persistence.removeByAssociation(getUserAssociation(userId));
}
