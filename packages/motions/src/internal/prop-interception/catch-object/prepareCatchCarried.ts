import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCatchBodyAt } from "./prepareCatchBodyAt";

/**
 * A point stated on the body at the contact, carried to where the body the
 * carrier moves holds it at a second: the same place on the body, translated
 * and turned with it. The point itself without a carrier.
 */
export function prepareCatchCarried(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
  moving: Pick<IAutoMovieMotionHumanActionContext.ICarrier, "posture"> | undefined,
  contact: number,
  stance?: IAutoMovieMotionHumanPosture,
): (
  point: IAutoMovieVector3,
  t: number,
  posture?: IAutoMovieMotionHumanPosture,
) => IAutoMovieVector3 {
  if (moving === undefined)
    return (point: IAutoMovieVector3): IAutoMovieVector3 => point;
  if (stance !== undefined) {
    const turn = AutoMovieCoreQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    });
    return (
      point: IAutoMovieVector3,
      t: number,
      posture?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieVector3 => {
      const to: IAutoMovieMotionHumanPosture = posture ?? moving.posture(t);
      return AutoMovieCoreVector3.add(
        to.root,
        AutoMovieCoreQuaternion.rotateVector(
          turn(to.yaw - stance.yaw),
          AutoMovieCoreVector3.subtract(point, stance.root),
        ),
      );
    };
  }
  const bodyAt = prepareCatchBodyAt(context);
  const from: IAutoMovieRigidTransform = bodyAt(contact);
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    from.rotation,
  );
  return (point: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
    const to: IAutoMovieRigidTransform = bodyAt(t);
    return AutoMovieCoreVector3.add(
      to.position,
      AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.multiply(to.rotation, inverse),
        AutoMovieCoreVector3.subtract(point, from.position),
      ),
    );
  };
}
