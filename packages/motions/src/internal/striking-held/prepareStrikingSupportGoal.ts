import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../arm-targeting/prepareHumanArmTargetGoal";
import { createBareStrikingTool } from "./createBareStrikingTool";
import { prepareStrikingHeldHandOffset } from "./prepareStrikingHeldHandOffset";

/** Prepare the supporting hand's goal in the held prop's current frame. */
export function prepareStrikingSupportGoal(
  body: IAutoMovieMotionHumanBody,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
): (
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  support: IAutoMovieMotionHumanStrikingBlade.ISupport,
) => IAutoMovieHumanLimbGoal {
  const other: AutoMovieHumanSide = tool.side === "left" ? "right" : "left";
  const bare: IAutoMovieMotionHumanStrikingHeld.ITool = createBareStrikingTool(
    body,
    other,
  );
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, other);
  const goal: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, other);
  const hand: ReturnType<typeof prepareStrikingHeldHandOffset> =
    prepareStrikingHeldHandOffset(bare, 0);
  return (
    posture: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    support: IAutoMovieMotionHumanStrikingBlade.ISupport,
  ): IAutoMovieHumanLimbGoal => {
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      frame.rotation,
      tool.axis,
    );
    const edge: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      frame.rotation,
      tool.edge,
    );
    const along: boolean = support.handle === "axis";
    const at: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      frame.point,
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(axis, support.offset.x),
          AutoMovieCoreVector3.scale(edge, support.offset.y),
        ),
        AutoMovieCoreVector3.scale(
          AutoMovieCoreVector3.cross(axis, edge),
          support.offset.z,
        ),
      ),
    );
    return {
      ...goal({
        surface: "grip",
        shape: "fist",
        ...hand(along ? axis : edge, along ? edge : axis)(at),
        bend: hang(posture),
      }),
      elbow: "strain",
    };
  };
}
