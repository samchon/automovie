import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/**
 * Whether an entry foot stands on the floor: planted, with its ankle within
 * half a thigh's radius of its standing height. A foot planted on a rest,
 * hanging or in flight does not.
 * Parameter body: The body.
 * Parameter foot: The foot's displayed entry state.
 * Returns: Whether it stands on the floor.
 */
export function humanMountGrounded(
  body: IAutoMovieMotionHumanBody,
  foot: IAutoMovieMotionHumanEntryState.IFoot,
): boolean {
  return (
    foot.planted &&
    foot.ankle.y <= body.measure.ankleHeight + 0.5 * body.measure.thighRadius
  );
}
