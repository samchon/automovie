import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

type ClampPreparedJoint = (rotation: IAutoMovieQuaternion) => IAutoMovieJointPose;

interface IBodyClampCache {
  readonly poseResolution: IAutoMovieMotionHumanBody["poseResolution"];
  readonly projection: IAutoMovieMotionHumanBody["projection"];
  readonly projectionValues: IAutoMovieMotionHumanBody["projection"]["values"];
  readonly bones: IAutoMovieMotionHumanBody["bones"];
  readonly readers: Partial<Record<AutoMovieHumanoidBone, ClampPreparedJoint>>;
}

const BODY_CLAMP_CACHE: WeakMap<
  IAutoMovieMotionHumanBody,
  IBodyClampCache
> = new WeakMap();

/**
 * A joint's record at a rotation, read in the chart its range prefers and
 * clamped into that range.
 */
export function prepareClampPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): ClampPreparedJoint {
  let cache: IBodyClampCache | undefined = BODY_CLAMP_CACHE.get(body);
  if (
    cache === undefined ||
    cache.poseResolution !== body.poseResolution ||
    cache.projection !== body.projection ||
    cache.projectionValues !== body.projection.values ||
    cache.bones !== body.bones
  ) {
    cache = {
      poseResolution: body.poseResolution,
      projection: body.projection,
      projectionValues: body.projection.values,
      bones: body.bones,
      readers: {},
    };
    BODY_CLAMP_CACHE.set(body, cache);
  }
  const existing: ClampPreparedJoint | undefined = cache.readers[bone];
  if (existing !== undefined) return existing;
  const axes: IAutoMovieJointAxes | undefined =
    body.poseResolution.jointAxes[bone];
  const rest: IAutoMovieRestFrame | undefined =
    AutoMovieEngineHumanoidRestFrame[bone];
  const domain: IAutoMovieJointRotationDomain = {
    bone,
    constraint: AutoMovieEngineKinematics.getConstraint(
      bone,
      body.bones[AutoMovieEngineBoneIndex[bone]]!.constraint,
    ),
  };
  const decompose: ReturnType<
    typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    axes,
    rest,
    domain,
  );
  const projectValues: IAutoMovieMotionHumanBody["projection"]["values"] =
    body.projection.values;
  const reader: ClampPreparedJoint = (
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieJointPose => {
    const angles: IAutoMovieResolvedJointAngles = decompose(rotation);
    return projectValues(bone, angles.flexion, angles.abduction, angles.twist);
  };
  cache.readers[bone] = reader;
  return reader;
}
