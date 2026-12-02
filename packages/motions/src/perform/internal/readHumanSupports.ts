import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/*
 * The contacts an action declares open at a film second, grips and strikes
 * aside; both feet on the ground before any action.
 */
export function prepareReadHumanSupports(
  segment:
    | Pick<IAutoMovieMotionHumanSegment, "offset" | "motion">
    | undefined,
): (t: number) => IAutoMovieMotionHumanEntryState.ISupport[] {
  if (segment === undefined)
    return (): IAutoMovieMotionHumanEntryState.ISupport[] => [
      { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
      { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
    ];
  const { offset: start }: Pick<IAutoMovieMotionHumanSegment, "offset"> = segment;
  const { end: duration } = segment.motion;
  const windows: readonly IWindow[] = segment.motion.contacts
    .filter(
      ({ kind }: IAutoMovieMotionHumanPreparedContact): boolean =>
        kind !== "grip" && kind !== "strike",
    )
    .map(
      ({
        start: from,
        end: to,
        ...contact
      }: IAutoMovieMotionHumanPreparedContact): IWindow => ({
        start: from,
        // A contact open at the motion's end stays open past it.
        end: to >= 1 ? Infinity : to,
        contact,
      }),
    );
  return (t: number): IAutoMovieMotionHumanEntryState.ISupport[] => {
    const ratio: number = Math.min(1, Math.max(0, (t - start) / duration));
    return windows
      .filter(
        (window: IWindow): boolean =>
          window.start <= ratio && ratio < window.end,
      )
      .map(
        ({
          contact,
        }: IWindow): IAutoMovieMotionHumanEntryState.ISupport => contact,
      );
  };
}

/*
 * A contact and the shares it is open in.
 */
interface IWindow {
  /* The share it opens at. */
  start: number;

  /* The share it closes at. */
  end: number;

  /* The contact. */
  contact: IAutoMovieMotionHumanEntryState.ISupport;
}
