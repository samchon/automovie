import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/**
 * One foot steps ahead from `stride` to `plant` and comes back from `release` to the end.
 *
 * @param side The stepping foot.
 * @param ahead How far, in metres or in lengths of the performer's own body.
 * @returns The footfalls.
 */
export function throwStride(
  side: AutoMovieHumanSide, ahead: IAutoMovieMotionFrameTargetProportional.IDistance,
): IAutoMovieMotionHumanOperand<string> {
  const home: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: side === "left" ? "soleLeft" : "soleRight",
  };
  return AutoMovieMotionHumanBase.footwork<string>({
    start: "start",
    end: "end",
    steps: [
      {
        side,
        point: "sole",
        leave: "stride",
        time: "plant",
        target: { type: "proportional", of: home, axes: "heading", z: ahead },
      },
      { side, point: "sole", leave: "release", time: "end", target: home },
    ],
  });
}
