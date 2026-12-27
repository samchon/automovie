import type { IAutoMovieRecoveryError } from "@automovie/interface";

import type { IPhotoFitEvidence } from "../../photo/IPhotoFitEvidence";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { PORTRAIT_RECORD_SCHEMA } from "./PORTRAIT_RECORD_SCHEMA";
import { checksumPhotoRecord } from "./checksumPhotoRecord";
import { digestPhotoRecord } from "./digestPhotoRecord";
import { readPhotoField } from "./readPhotoField";

/**
 * Read a portrait record of the earlier form into the present one.
 *
 * It names no field that its values rest on. An assumed scale was always the
 * width of the face, so the measured values rest on that width.
 *
 * @returns Null when the text belongs to another document. A measured field
 *   that the parameters no longer have is left out and named in `findings`.
 */
export async function restorePortraitRecord(
  subject: IPhotoFitEvidence.ISubject,
  text: string,
  scale: IPhotoFitEvidence["scale"],
  rows: readonly unknown[],
): Promise<IPhotoFitEvidence | null> {
  const saved: { field: string; source: string }[] = [];
  for (const row of rows) {
    const field: unknown = readPhotoField(row, "field");
    const source: unknown = readPhotoField(row, "source");
    if (typeof field !== "string" || typeof source !== "string") return null;
    saved.push({ field, source });
  }
  if (new Set(saved.map((row): string => row.field)).size < saved.length)
    return null;
  const payload: object = {
    schema: PORTRAIT_RECORD_SCHEMA,
    scale,
    fields: saved,
  };
  let bound: boolean = false;
  for (const identity of identities(subject.identity))
    bound ||= await checksumPhotoRecord(identity, payload) === text;
  if (!bound) return null;

  const fields: IPhotoFitEvidence.IField[] = [];
  const findings: IAutoMovieRecoveryError.IAdmission[] = [];
  saved.forEach(({ field, source }, index: number): void => {
    const measured: boolean = source === "projection" || source === "corrected";
    const dependsOn: string[] = scale === "assumed" && (measured || source === "domain")
      ? [ASSUMED_FIELD]
      : [];
    const missing: string | undefined = [...(measured ? [field] : []), ...dependsOn].find(
      (path: string): boolean => readPhotoField(subject.parameters, path) === undefined,
    );
    if (missing === undefined) fields.push({ field, source, dependsOn });
    else
      findings.push(recoveryAdmissionFinding(
        `$input.fields[${index}].field`,
        field,
        "a field of the present parameters",
        `The parameters have no "${missing}", so the source of this field was left out.`,
        "Fit the photo again to record the field under its present name.",
      ));
  });
  const record: IPhotoFitEvidence = await digestPhotoRecord(
    subject.identity,
    scale,
    fields,
  );
  return findings.length === 0 ? record : { ...record, findings };
}

/** The only length that such a record could assume. */
const ASSUMED_FIELD: string = "faceWidth";

/** The version of the Human parameters that such records were first bound to. */
const FIRST_IDENTITY_SCHEMA: number = 1;

/** The given identity, and the same parameters as their first version named them. */
function identities(identity: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(identity);
  } catch {
    return [identity];
  }
  const parameters: unknown = readPhotoField(data, "parameters");
  return readPhotoField(data, "schema") === undefined || parameters === undefined
    ? [identity]
    : [identity, JSON.stringify({ schema: FIRST_IDENTITY_SCHEMA, parameters })];
}
