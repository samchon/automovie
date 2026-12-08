import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareReadPreparedScalar } from "../prepareReadPreparedScalar";

/** Apply the sampled input's displacement to the nominal world-space goal. */
export function prepareFollowInput(
  source: number,
  { reference, weight }: IAutoMovieMotionHumanPreparedLimb.IInputFollow,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  nominal: IAutoMovieRigidTransform,
) => IAutoMovieRigidTransform {
  const shareAt: (t: number) => number = prepareReadPreparedScalar(weight);
  const relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(reference);
  const rotation: IAutoMovieQuaternion = reference.rotation;
  return (t, inputs, nominal): IAutoMovieRigidTransform => {
    const share: number = Math.min(1, shareAt(t));
    if (share <= 0) return nominal;
    const live: IAutoMovieRigidTransform = inputs[source]!.transform;
    if (
      live.rotation.x === rotation.x &&
      live.rotation.y === rotation.y &&
      live.rotation.z === rotation.z &&
      live.rotation.w === rotation.w
    ) {
      if (AutoMovieEngineVector3.equals(live.position, reference.position))
        return nominal;
      return {
        position: AutoMovieEngineVector3.addScaled(
          nominal.position,
          AutoMovieEngineVector3.subtract(live.position, reference.position),
          share,
        ),
        rotation: nominal.rotation,
      };
    }
    const carried: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(live)(relative(nominal));
    return share === 1
      ? carried
      : {
          position: AutoMovieEngineVector3.prepareLerp(nominal.position, carried.position)(
            share,
          ),
          rotation: AutoMovieEngineQuaternion.prepareSlerp(nominal.rotation, carried.rotation)(
            share,
          ),
        };
  };
}
