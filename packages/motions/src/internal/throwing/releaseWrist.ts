import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import { armLengths } from "./armLengths";

/** Place the throwing wrist at the release beside the entered shoulder. */
export function releaseWrist(
  side: AutoMovieHumanSide,
  wrist: IAutoMovieVector3,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "link", link: `${side}UpperArm` },
    axes: "heading",
    x: armLengths(side === "left" ? wrist.x : -wrist.x),
    y: armLengths(wrist.y),
    z: armLengths(wrist.z),
  };
}
