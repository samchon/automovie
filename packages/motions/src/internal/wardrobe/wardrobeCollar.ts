import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { COAT_PARTNER_COLLAR } from "./COAT_PARTNER_COLLAR";

/**
 * The same collar frame serves the dresser who holds a jacket and the
 * performer who threads its sleeve without a dependency on the dresser.
 */
export function wardrobeCollar(
  context: IAutoMovieMotionHumanActionContext,
  entity: string = context.subject,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  const root: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: { type: "root", entity } },
  )(0);
  const left: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", entity, link: "leftUpperArm" },
  })(0);
  const right: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", entity, link: "rightUpperArm" },
  })(0);
  const errors: IAutoMovieMotionError[] = [root, left, right].flatMap(
    (
      frame: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>>,
    ): readonly IAutoMovieMotionError[] =>
      frame.success ? [] : frame.errors,
  );
  if (!root.success || !left.success || !right.success)
    return withContactWarnings({ success: false, value: null, errors }, root, left, right);
  const value: IAutoMovieRigidTransform = {
    position: AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.prepareLerp(left.value.position, right.value.position)(
        0.5,
      ),
      AutoMovieCoreQuaternion.rotateVector(
        root.value.rotation,
        COAT_PARTNER_COLLAR,
      ),
    ),
    rotation: root.value.rotation,
  };
  return withContactWarnings({ success: true, value }, root, left, right);
}
