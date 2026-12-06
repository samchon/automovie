import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * Test the structural support frame identity, independent of point offsets and
 * event labels.
 */
export function sameFrame(
  a: IAutoMovieMotionHumanContactWindow.ISupport,
  b: IAutoMovieMotionHumanContactWindow.ISupport,
): boolean {
  if (a.kind === "ground") return b.kind === "ground";
  if (a.kind === "prop")
    return (
      b.kind === "prop" &&
      a.subject === b.subject &&
      (a.point === undefined || b.point === undefined || a.point === b.point)
    );
  return (
    b.kind === "person" &&
    a.subject === b.subject &&
    // Each destination declares the other as `never`, so equal fields mean
    // the same region or the same bone.
    a.region === b.region &&
    a.bone === b.bone
  );
}
