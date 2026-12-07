import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { posePreparedLimb } from "./posePreparedLimb";
import { prepareClampPreparedJoint } from "./prepareClampPreparedJoint";
import { preparePreparedLimbGeometry } from "./preparePreparedLimbGeometry";
import { preparePreparedLimbMiddle } from "./preparePreparedLimbMiddle";
import { ranged } from "./prepare-prepared-limb-geometry/ranged";

type ClosePreparedLimb = (
  parent: IAutoMovieRigidTransform,
  goal: IPreparedLimbGoal,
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
 * mirror image does.
 */
export function prepareClosePreparedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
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
  const existing: ClosePreparedLimb | undefined = cache.readers[limb];
  if (existing !== undefined) return existing;

  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const { chain, effectorBaseRotation }: IAutoMoviePrepareChainConstants.IConstants =
    constants;
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const geometry: ReturnType<typeof preparePreparedLimbGeometry> =
    preparePreparedLimbGeometry(body, constants);
  const middle: ReturnType<typeof preparePreparedLimbMiddle> =
    preparePreparedLimbMiddle(body, constants);
  const clampUpper: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.upper);
  const clampLower: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.lower);
  const clampEnd: (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose =
    prepareClampPreparedJoint(body, chain.effector);
  const projectValues: IAutoMovieMotionHumanBody["projection"]["values"] =
    body.projection.values;
  const axes: IAutoMovieJointAxes | undefined =
    body.poseResolution.jointAxes[chain.lower];
  const distal: boolean =
    axes?.twistPlacement === "distal" ||
    axes?.rotationOrder === "flexion-abduction-twist";
  const zeroTurn: IAutoMovieQuaternion = body.poseResolution.joint({
    bone: chain.lower,
    flexion: null,
    abduction: null,
    twist: 0,
  });
  const zeroMidRest: IAutoMovieQuaternion = distal
    ? constants.lowerRotation
    : AutoMovieEngineQuaternion.multiply(constants.lowerRotation, zeroTurn);
  const zeroEndOffset: IAutoMovieVector3 = distal
    ? AutoMovieEngineQuaternion.rotateVector(zeroTurn, constants.effectorOffset)
    : constants.effectorOffset;
  const zeroSwivel: ReturnType<typeof AutoMovieEngineHingedArmSwivel.prepare> =
    AutoMovieEngineHingedArmSwivel.prepare({
      midOffset: constants.lowerOffset,
      midRest: zeroMidRest,
      endOffset: zeroEndOffset,
      hinge: constants.hinge,
    });
  const range: IAutoMovieHingedChainGeometry["range"] = ranged(body, constants);

  const reader: ClosePreparedLimb = (
    parent: IAutoMovieRigidTransform,
    goal: IPreparedLimbGoal,
  ): IPreparedLimbJoints => {
    const twist: number = (goal.twist * 180) / Math.PI;
    const swivel: number = (goal.swivel * 180) / Math.PI;
    const hinged: IAutoMovieHingedChainGeometry = geometry(
      parent,
      goal.position,
      twist,
    );
    let posed: IAutoMovieHingedArmSwivel.IPoseResultShape;
    if (Object.is(twist, 0)) {
      const target: IAutoMovieHingedArmSwivel.IPreparedTarget = zeroSwivel(
        hinged.upper,
      ).target(hinged.target, range);
      const stops: readonly IAutoMovieHingedArmSwivel.IStop[] | null =
        target.branches();
      if (stops === null) {
        posed = {
          upper: AutoMovieEngineQuaternion.identity(),
          lower: AutoMovieEngineQuaternion.identity(),
        };
      } else {
        const first: IAutoMovieHingedArmSwivel.IStop = stops[0]!;
        const second: IAutoMovieHingedArmSwivel.IStop =
          stops[stops.length - 1]!;
        posed = target.pose(
          second.shortfall < first.shortfall ? second.theta : first.theta,
        )(left ? -swivel : swivel);
      }
    } else {
      posed = posePreparedLimb(hinged, left ? -swivel : swivel);
    }
    const upper: IAutoMovieJointPose = clampUpper(posed.upper);
    const lower: IAutoMovieJointPose = projectValues(
      chain.lower,
      clampLower(posed.lower).flexion,
      null,
      twist,
    );
    // The end joint hangs from the mid bone as the clamped records pose it.
    return {
      upper,
      lower,
      end: goal.wrist === undefined
        ? clampEnd(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(
                AutoMovieEngineQuaternion.multiply(
                  middle(hinged.upper.worldRotation, upper, lower),
                  effectorBaseRotation,
                ),
              ),
              goal.rotation,
            ),
          )
        : projectValues(
            chain.effector,
            goal.wrist.x,
            goal.wrist.y,
            goal.wrist.z,
          ),
    };
  };
  cache.readers[limb] = reader;
  return reader;
}
