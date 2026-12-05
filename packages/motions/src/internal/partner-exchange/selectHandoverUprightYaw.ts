import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { chooseHandoverUprightYaw } from "./chooseHandoverUprightYaw";
import { prepareHandoverTip } from "./prepareHandoverTip";

/**
 * Choose the wrist turn that keeps the held prop upright along the path.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter at: The posture at a second with the hand turned by a yaw, degrees.
 * Parameter start: The path's first second.
 * Parameter end: The path's last second.
 * Parameter ends: The turns at the two ends, degrees; a missing last end is
 * chosen as the instants between are.
 * Returns: The turn at a second, degrees.
 */
export function selectHandoverUprightYaw(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  at: (t: number, yaw: number) => IAutoMovieMotionHumanPosture,
  start: number,
  end: number,
  ends: readonly [number, number | undefined],
): (t: number) => number {
  const tipped: ReturnType<typeof prepareHandoverTip> =
    prepareHandoverTip(body, side);
  return chooseHandoverUprightYaw(
    (t: number): ((yaw: number) => number) =>
      (yaw: number): number =>
        tipped(at(t, yaw)),
    start,
    end,
    ends,
  );
}
