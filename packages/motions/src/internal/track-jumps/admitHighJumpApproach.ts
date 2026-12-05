import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ITrackRunUp } from "../track-approach/ITrackRunUp";
import type { IHighJumpBar } from "./IHighJumpBar";

/** Require the planted take-off foot farther from the bar on the entered approach. */
export function admitHighJumpApproach(bar: IHighJumpBar, approach: ITrackRunUp): void {
  // The bar's vertical plane, its horizontal normal turned toward the
  // runner's side of it, and on which side of the runner that plane lies.
  const left: IAutoMovieVector3 = {
    x: approach.heading.z,
    y: 0,
    z: -approach.heading.x,
  };
  const normal: IAutoMovieVector3 = { x: -bar.axis.z, y: 0, z: bar.axis.x };
  const toward: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(bar.point, approach.ankle),
    normal,
  );
  const side: number =
    AutoMovieEngineVector3.dot(normal, left) * Math.sign(toward);
  const away: AutoMovieHumanSide = side > 0 ? "right" : "left";
  if (approach.foot !== away)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "takeoffFoot",
      value: approach.foot,
      feasible: { kind: "alternatives", values: [away] },
      reason: `the crossbar's plane lies on the runner's ${side > 0 ? "left" : "right"}, so the ${approach.foot} foot is the one nearer it`,
      fix: `take off from the ${away} foot, or curve the approach in from the bar's other side`,
    });
}
