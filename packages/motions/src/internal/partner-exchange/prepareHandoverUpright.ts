import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IHandoverUprightFrame } from "./IHandoverUprightFrame";
import { chooseHandoverUprightYaw } from "./chooseHandoverUprightYaw";
import { prepareHandoverPosedYaw } from "./prepareHandoverPosedYaw";
import { prepareHandoverTip } from "./prepareHandoverTip";

/**
 * Reuse the transport, digit shape and posture at each search time. Only the
 * acting wrist's turn changes between yaw candidates at that same time.
 */
export function prepareHandoverUpright(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  at: (t: number) => IHandoverUprightFrame,
  start: number,
  end: number,
  ends: readonly [number, number | undefined],
): (t: number) => number {
  const tipped: ReturnType<typeof prepareHandoverTip> =
    prepareHandoverTip(body, side);
  const placed: ReturnType<typeof prepareHandoverPosedYaw> = prepareHandoverPosedYaw(
    side,
  );
  return chooseHandoverUprightYaw(
    (t: number): ((yaw: number) => number) => {
      const frame: IHandoverUprightFrame = at(t);
      return (yaw: number): number => tipped(placed(frame, yaw));
    },
    start,
    end,
    ends,
  );
}
