import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import type { IHumanMountRiderWrist } from "./IHumanMountRiderWrist";
import { prepareHumanMountRiderWrist } from "./prepareHumanMountRiderWrist";

/** A planted wrist and elbow pole shared by entry, grasp closure and riding. */
export function prepareHumanMountRiderGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbowClearance: number = 0,
): (
  posture: IAutoMovieMotionHumanPosture,
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
) => IAutoMovieHumanLimbGoal {
  const wrist = prepareHumanMountRiderWrist(body);
  const rotationOf: ReturnType<typeof prepareRotation> = prepareRotation(side);
  const hangOf: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(
      body,
      side,
      0.2 + elbowClearance / body.measure.upperArm,
    );
  return (posture, grip): IAutoMovieHumanLimbGoal => {
    const { point, fingers, contact, rotation }: IHumanMountRiderWrist =
      wrist(posture, grip);
    return {
      point,
      rotation: rotation ?? rotationOf({
        fingers,
        palm: AutoMovieCoreVector3.scale(grip.normal, -1),
      }),
      bend: hangOf(posture),
      ...(contact === undefined ? {} : { contact }),
      planted: true,
    };
  };
}
