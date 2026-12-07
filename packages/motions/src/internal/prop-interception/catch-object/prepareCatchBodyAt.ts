import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";

/**
 * The body the carrier moves, at a second of the action, before the contact as
 * after it: its root's place and heading (`AutoMovieMotionHumanFrame`), turned
 * about the vertical only, so a turning walker turns the ball it gives with
 * while the pelvis's sway in gait does not rock it.
 */
export function prepareCatchBodyAt(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
): (t: number) => IAutoMovieRigidTransform {
  const rootAt = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "root" },
  });
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  return (t: number): IAutoMovieRigidTransform => {
    const root: IAutoMovieRigidTransform = rootAt(t);
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      root.rotation,
      ahead,
    );
    return {
      position: root.position,
      rotation: turn((Math.atan2(forward.x, forward.z) * 180) / Math.PI),
    };
  };
}
