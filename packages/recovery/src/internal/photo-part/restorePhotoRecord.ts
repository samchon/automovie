import type { IPhotoFitEvidence } from "../../photo/IPhotoFitEvidence";
import { digestPhotoRecord } from "./digestPhotoRecord";
import { PORTRAIT_RECORD_SCHEMA } from "./PORTRAIT_RECORD_SCHEMA";
import { readPhotoField } from "./readPhotoField";
import { restorePortraitRecord } from "./restorePortraitRecord";

/**
 * Read a saved record of a document.
 *
 * @returns Null when the text is no record or belongs to another document.
 */
export async function restorePhotoRecord(
  subject: IPhotoFitEvidence.ISubject,
  text: string,
): Promise<IPhotoFitEvidence | null> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const scale: unknown = readPhotoField(data, "scale");
  const rows: unknown = readPhotoField(data, "fields");
  if (
    (scale !== null &&
    scale !== "measured" &&
    scale !== "assumed") ||
    !Array.isArray(rows)
  )
    return null;
  if (readPhotoField(data, "schema") === PORTRAIT_RECORD_SCHEMA)
    return restorePortraitRecord(subject, text, scale, rows);
  const fields: IPhotoFitEvidence.IField[] = [];
  const seen: Set<string> = new Set();
  function exists(path: unknown): path is string {
    return typeof path === "string" &&
      readPhotoField(subject.parameters, path) !== undefined;
  }
  for (const row of rows as unknown[]) {
    const field: unknown = readPhotoField(row, "field");
    const source: unknown = readPhotoField(row, "source");
    const base: unknown = readPhotoField(row, "dependsOn");
    if (
      typeof field !== "string" ||
      typeof source !== "string" ||
      !Array.isArray(base) ||
      seen.has(field)
    )
      return null;
    const dependsOn: unknown[] = base;
    // An omitted field can be absent. A measured one and what it rests on cannot.
    if (!dependsOn.every(exists)) return null;
    if ((source === "projection" ||
      source === "corrected") && !exists(field))
      return null;
    seen.add(field);
    fields.push({ field, source, dependsOn });
  }
  const record: IPhotoFitEvidence = await digestPhotoRecord(
    subject.identity,
    scale,
    fields,
  );
  return record.document === text ? record : null;
}
