import type { IMarks } from "./photoMarks";

/** A crop has its own scale. Never borrow the pixel pitch of another view. */
export function photoFaceScale(marks: IMarks, stature?: number): number | undefined {
  const { length, pixels, levels } = marks;
  if (length !== undefined || pixels !== undefined)
    return length && pixels && length > 0 && pixels > 0 ? length / pixels : NaN;
  if (stature === undefined || levels.floor === undefined || levels.stature === undefined)
    return undefined;
  return stature / (levels.floor - levels.stature);
}
