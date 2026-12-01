import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/*
 * The contacts an action declares open at a film second, grips and strikes
 * aside; both feet on the ground before any action.
 */
export function readHumanSupports(
  segment:
    | Pick<IAutoMovieMotionHumanSegment, "start" | "motion">
    | undefined,
  seconds: number,
): IAutoMovieMotionHumanEntryState.ISupport[] {
  if (segment === undefined)
    return [
      { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
      { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
    ];
  const share: number = Math.min(
    1,
    Math.max(0, (seconds - segment.start) / segment.motion.duration),
  );
  return segment.motion.contacts
    .filter(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
        contact.kind !== "grip" &&
        contact.kind !== "strike" &&
        share >= contact.from - 1e-9 &&
        share <= contact.to + 1e-9,
    )
    .map(
      ({
        from: _from,
        to: _to,
        ...contact
      }: IAutoMovieMotionHumanPreparedContact): IAutoMovieMotionHumanEntryState.ISupport =>
        contact,
    );
}
