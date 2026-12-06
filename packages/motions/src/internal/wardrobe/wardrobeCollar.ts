import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { COAT_PARTNER_COLLAR } from "./COAT_PARTNER_COLLAR";

/**
 * The same collar frame serves the dresser who holds a jacket and the
 * performer who threads its sleeve without a dependency on the dresser.
 */
export function wardrobeCollar(
  context: IAutoMovieMotionHumanActionContext,
  entity: string = context.subject,
): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "root", entity } },
  )(0).rotation;
  const left: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", entity, link: "leftUpperArm" },
  })(0).position;
  const right: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", entity, link: "rightUpperArm" },
  })(0).position;
  return {
    position: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.prepareLerp(left, right)(0.5),
      AutoMovieEngineQuaternion.rotateVector(rotation, COAT_PARTNER_COLLAR),
    ),
    rotation,
  };
}
