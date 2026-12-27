import type { IAutoMovieRecoveryPhotoSubject } from "../../internal/contracts";

import { HUMAN_PHOTO_SUBJECT } from "../HUMAN_PHOTO_SUBJECT";
import type { IPhotoFaceMarks } from "./IPhotoFaceMarks";

/**
 * Read millimetres per pixel in one photo of a level camera. An absent
 * reference permits relative fitting. An invalid explicit reference returns null
 * so callers cannot silently substitute another scale.
 *
 * @param known The length of the subject's first scale measure, such as a
 *   person's stature, millimetres.
 */
export function photoFaceScale(
  marks: IPhotoFaceMarks,
  known?: number,
  subject: Pick<IAutoMovieRecoveryPhotoSubject, "distances" | "scales"> = HUMAN_PHOTO_SUBJECT,
): number | null | undefined {
  const { length, pixels, levels } = marks;
  const reference: boolean = length !== undefined || pixels !== undefined;
  const link: IAutoMovieRecoveryPhotoSubject.IDistance | undefined = subject.distances.find(
    ({ field }: IAutoMovieRecoveryPhotoSubject.IDistance): boolean => field === subject.scales[0],
  );
  const from: number | undefined = link && levels[link.from];
  const to: number | undefined = link && levels[link.to];
  if (
    !reference &&
    (known === undefined ||
    from === undefined ||
    to === undefined)
  )
    return undefined;
  const millimetres: number | undefined = reference ? length : known;
  const span: number | undefined = reference ? pixels : from! - to!;
  if (
    millimetres === undefined ||
    span === undefined ||
    millimetres <= 0 ||
    span <= 0
  )
    return null;
  const scale: number = millimetres / span;
  // Detects arithmetic overflow in the millimetres-per-pixel quotient.
  return scale > 0 && scale < Infinity ? scale : null;
}
