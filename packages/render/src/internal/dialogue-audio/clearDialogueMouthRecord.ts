import type { IDialogueMouthRecord } from "./IDialogueMouthRecord";

/** Forget every recorded read, before a picture's second is placed. */
export function clearDialogueMouthRecord(record: IDialogueMouthRecord): void {
  record.read.clear();
}
