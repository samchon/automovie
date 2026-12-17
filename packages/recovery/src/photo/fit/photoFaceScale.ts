import type { IPhotoFaceMarks } from "./IPhotoFaceMarks";

/**
 * Read millimetres per pixel in one photo. An absent reference permits
 * relative fitting. An invalid explicit reference returns NaN so callers
 * cannot silently substitute another scale.
 */
export function photoFaceScale(
  marks: IPhotoFaceMarks,
  stature?: number,
): number | undefined {
  const { length, pixels, levels } = marks;
  const reference: boolean = length !== undefined || pixels !== undefined;
  if (
    !reference &&
    (stature === undefined ||
    levels.floor === undefined ||
    levels.stature === undefined)
  )
    return undefined;
  const millimetres: number | undefined = reference ? length : stature;
  const span: number | undefined = reference
    ? pixels
    : levels.floor! - levels.stature!;
  if (
    millimetres === undefined ||
    span === undefined ||
    !(millimetres > 0 &&
    span > 0)
  )
    return NaN;
  const scale: number = millimetres / span;
  return scale > 0 && Number.isFinite(scale) ? scale : NaN;
}
