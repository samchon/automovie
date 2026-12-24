import { recordPhotoFit } from "../internal/photo-part/recordPhotoFit";
import type { IPhotoFitEvidence } from "./IPhotoFitEvidence";

/**
 * Record where the values of a fitted document came from, or reopen a saved
 * record against it. A record belongs to any parameters: a head, a lamp, a car.
 *
 * To carry a record across an edit, pass the earlier document too. A field keeps
 * its source when its value and all values it was derived from are unchanged.
 *
 * @returns Null for a fit of other values and a stale or malformed record. The
 *   checksum detects mismatches and does not authenticate the author.
 */
export function recordFit(
  subject: IPhotoFitEvidence.ISubject,
  input: IPhotoFitEvidence.IFit | string,
  previous?: IPhotoFitEvidence.ISubject,
): Promise<IPhotoFitEvidence | null> {
  return recordPhotoFit(subject, input, previous);
}
