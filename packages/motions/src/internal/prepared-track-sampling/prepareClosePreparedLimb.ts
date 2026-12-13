import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { prepareBendPreparedLimb } from "./prepareBendPreparedLimb";
import { prepareClampPreparedJoint } from "./prepareClampPreparedJoint";
import { preparePreparedLimbMiddle } from "./preparePreparedLimbMiddle";

type ClosureGoal = IPreparedLimbGoal | (
  Pick<IPreparedLimbGoal, "position" | "swivel" | "twist"> & { wrist: IAutoMovieVector3; rotation?: never }
);

type ClosePreparedLimb = (
  parent: IAutoMovieRigidTransform,
  goal: ClosureGoal,
) => IPreparedLimbJoints;

interface IBodyCloseLimbCache {
  readonly poseResolution: IAutoMovieMotionHumanBody["poseResolution"];
  readonly joint: IAutoMovieMotionHumanBody["poseResolution"]["joint"];
  readonly projection: IAutoMovieMotionHumanBody["projection"];
  readonly projectionValues: IAutoMovieMotionHumanBody["projection"]["values"];
  readonly chains: IAutoMovieMotionHumanBody["chains"];
  readonly bones: IAutoMovieMotionHumanBody["bones"];
  readonly readers: Partial<Record<AutoMovieHumanLimb, ClosePreparedLimb>>;
}

const BODY_CLOSE_LIMB_CACHE: WeakMap<
  IAutoMovieMotionHumanBody,
  IBodyCloseLimbCache
> = new WeakMap();

/**
 * The joint records that put a limb's end on its goal, in closed form: the mid
 * joint's angle by the law of cosines, the root aimed at the target and turned
 * by the swivel about the line to it, the end turned to the goal's rotation
 * (Tolani, Goswami and Badler 2000, sections 3.2.3 and 3.2.4), each clamped
 * into the body's range. A target beyond the limb is approached along its
 * line; one on the limb's root leaves the limb straight. `parent` is the world
 * frame of the bone the limb hangs from. A left limb's swivel turns as its
 * mirror image does. A constant prepared twist in degrees also fixes the
 * hinge geometry for the lifetime of this track.
 */
export function prepareClosePreparedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  preferredTwist: number = 0,
): ClosePreparedLimb {
  let cache: IBodyCloseLimbCache | undefined = BODY_CLOSE_LIMB_CACHE.get(body);
  if (
    cache === undefined ||
    cache.poseResolution !== body.poseResolution ||
    cache.joint !== body.poseResolution.joint ||
    cache.projection !== body.projection ||
    cache.projectionValues !== body.projection.values ||
    cache.chains !== body.chains ||
    cache.bones !== body.bones
  ) {
    cache = {
      poseResolution: body.poseResolution,
      joint: body.poseResolution.joint,
      projection: body.projection,
      projectionValues: body.projection.values,
      chains: body.chains,
      bones: body.bones,
      readers: {},
    };
    BODY_CLOSE_LIMB_CACHE.set(body, cache);
  }
  // Only the default rig reader belongs to the body. Nonzero constants
  // belong to their individual authored tracks.
  const reusable: boolean = Object.is(preferredTwist, 0);
  const existing: ClosePreparedLimb | undefined = reusable ? cache.readers[limb] : undefined;
  if (existing !== undefined) return existing;

  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const { chain, effectorBaseRotation }: IAutoMoviePrepareChainConstants.IConstants =
    constants;
  const middle: ReturnType<typeof preparePreparedLimbMiddle> =
    preparePreparedLimbMiddle(body, constants);
  const clampEnd: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.effector);
  const projectValues: IAutoMovieMotionHumanBody["projection"]["values"] =
    body.projection.values;
  const reader: ClosePreparedLimb = prepareBendPreparedLimb(
    body, limb, preferredTwist, true, finish,
  );
  if (reusable) cache.readers[limb] = reader;
  return reader;

  function finish(
    goal: ClosureGoal,
    frame: IAutoMovieQuaternion,
    upper: IAutoMovieJointPose,
    projected: IAutoMovieJointPose | undefined,
  ): IPreparedLimbJoints {
    const lower: IAutoMovieJointPose = projected!;
    // The end joint hangs from the mid bone as the clamped records pose it.
    return {
      upper,
      lower,
      end: goal.wrist === undefined
        ? clampEnd(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(
                AutoMovieEngineQuaternion.multiply(
                  middle(frame, upper, lower),
                  effectorBaseRotation,
                ),
              ),
              goal.rotation!,
            ),
          )
        : projectValues(
            chain.effector,
            goal.wrist.x,
            goal.wrist.y,
            goal.wrist.z,
          ),
    };
  }
}
