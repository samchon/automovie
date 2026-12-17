import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import type { IHumanRideHandsMaterialGrip } from "../riding/IHumanRideHandsMaterialGrip";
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
    const orientation = rotation ?? rotationOf({
      fingers,
      palm: AutoMovieCoreVector3.scale(grip.normal, -1),
    });
    const material: IHumanRideHandsMaterialGrip = grip;
    const arm: IAutoMovieHumanLimbGoal = {
      point,
      rotation: orientation,
      bend: hangOf(posture),
      ...(contact === undefined ? {} : { contact }),
      planted: true,
    };
    // A crossed grip turns about the shaft through the palm. Keeping
    // the wrist planted instead moves the palm when the joint turns.
    if (contact === undefined && material.cross !== undefined &&
      material.palmDepth !== undefined && grip.axis !== undefined) {
      const inverse = AutoMovieCoreQuaternion.inverse(orientation);
      arm.contact = AutoMovieCoreQuaternion.rotateVector(
        inverse, AutoMovieCoreVector3.subtract(grip.point, point),
      );
      arm.freedom = {
        type: "cylinder",
        axis: AutoMovieCoreQuaternion.rotateVector(inverse, grip.axis),
      };
      arm.reach = "exact";
      arm.elbow = "strain";
    }
    return arm;
  };
}
