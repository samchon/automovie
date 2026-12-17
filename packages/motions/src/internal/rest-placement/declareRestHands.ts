import type {
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { declareRestArm } from "./declareRestArm";

/** The reach of every hand that leaves the side, or nothing when none does. */
export function declareRestHands(
  left: IAutoMovieMotionHumanRest.Place,
  right: IAutoMovieMotionHumanRest.Place,
):
  | IAutoMovieMotionHumanPartReachArm<"lowered" | "placed" | "end">
  | IAutoMovieMotionHumanPartReachBoth<"lowered" | "placed" | "end">
  | undefined {
  if (left === "crossed" || right === "crossed")
    return AutoMovieMotionHumanBend.crossed({ folded: "placed" });
  if (left !== "side" && right !== "side")
    return AutoMovieMotionHumanReach.both({
      left: declareRestArm("left", left, right),
      right: declareRestArm("right", right, left),
    });
  if (left !== "side")
    return AutoMovieMotionHumanReach.arm(declareRestArm("left", left, right));
  if (right !== "side")
    return AutoMovieMotionHumanReach.arm(declareRestArm("right", right, left));
  return undefined;
}
