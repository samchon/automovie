import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { solveHumanBehindHeadTurn } from "../body-kinematics/solveHumanBehindHeadTurn";
import { solveHumanCarryAbduction } from "../body-kinematics/solveHumanCarryAbduction";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";

/**
 * The solves a frame target's places need, each solved once, in the target's
 * own shape: every place the target names, through its offsets, mirrors and
 * turns, that is a carrying arm or a palm behind the head. A place without a
 * side is left to the read that refuses it.
 */
export function solveHumanFramePlaces(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IHumanFrameSolves {
  switch (target.type) {
    case "offset":
    case "ring":
      return { of: solveHumanFramePlaces(context, target.of) };
    case "surfacePatch":
      return {
        ...("kind" in target.of
          ? {}
          : { of: solveHumanFramePlaces(context, target.of) }),
        ...(target.placement.type === "offset"
          ? {}
          : { toward: solveHumanFramePlaces(context, target.placement.toward) }),
      };
    case "mirror":
      return {
        of: solveHumanFramePlaces(context, target.of),
        plane: solveHumanFramePlaces(context, target.plane),
      };
    case "turn":
      return {
        of: solveHumanFramePlaces(context, target.of),
        from: solveHumanFramePlaces(context, target.from),
        to: solveHumanFramePlaces(context, target.to),
      };
    case "between":
      return {
        a: solveHumanFramePlaces(context, target.a),
        b: solveHumanFramePlaces(context, target.b),
      };
    case "aimed":
      return {
        at: solveHumanFramePlaces(context, target.at),
        toward: solveHumanFramePlaces(context, target.toward),
        roll: solveHumanFramePlaces(context, target.roll),
      };
    case "place":
      if (target.side === undefined) return {};
      if (target.name === "carry" && (target.limb ?? "arm") === "arm")
        return {
          carry: solveHumanCarryAbduction(
            context.body,
            target.side,
            AutoMovieMotionHumanDefaults.value(context, {
              key: "carry.elbow",
            }).value as number,
          ),
        };
      if (target.name === "behindHead")
        return {
          behindHead: solveHumanBehindHeadTurn(context.body, target.side),
        };
      return {};
    case "held":
    case "link":
    case "root":
    case "segment":
    case "site":
    case "surface":
    case "world":
    case "worn":
      return {};
  }
}
