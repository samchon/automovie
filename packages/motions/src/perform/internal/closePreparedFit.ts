import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { closePreparedLimb } from "./closePreparedLimb";
import { readPreparedRotation } from "./readPreparedRotation";
import { readPreparedScalar } from "./readPreparedScalar";
import { readPreparedVector } from "./readPreparedVector";

/*
 * The joints a limb's prepared fit takes at a second on its goal's frame: the
 * end at its prepared place there, the middle at its prepared swivel, twist and
 * branch. A second outside the stretch reads its nearest end.
 */
export function closePreparedFit(
  body: IAutoMovieMotionHumanBody,
  fit: IAutoMovieMotionHumanPreparedFits.ILimb,
  parent: IAutoMovieRigidTransform,
  goal: IAutoMovieRigidTransform,
  seconds: number,
): IPreparedLimbJoints {
  const at: number = Math.min(fit.to, Math.max(fit.from, seconds));
  const end: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(
    goal,
    {
      position: readPreparedVector(fit.position, at),
      rotation: readPreparedRotation(fit.rotation, at),
    },
  );
  return closePreparedLimb(body, fit.limb, parent, {
    position: end.position,
    rotation: end.rotation,
    swivel: readPreparedScalar(fit.swivel, at),
    twist: readPreparedScalar(fit.twist, at),
    branch: fit.branch,
  });
}
