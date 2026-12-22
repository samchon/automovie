import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

const indexResolvedBones = AutoMovieGeometryKinematicsOperations.indexResolvedBones;
const inverse = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const normalize = AutoMovieGeometryQuaternion.normalize;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const subtract = AutoMovieGeometryVector3.subtract;

/*
 * One segmental construction consumes actual fresh rest FK, never a public
 * derived-value flag.
 */
export function massModelFromRest(
  profile: IAutoMoviePhysicalProfile,
  frames: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolveCenterOfMass.IModel {
  const rest: IAutoMovieResolvedBones = indexResolvedBones(frames);
  const segments: IAutoMovieResolveCenterOfMass.ISegment[] =
    profile.segments.map(
      (
        s: IAutoMoviePhysicalSegment,
      ): IAutoMovieResolveCenterOfMass.ISegment => {
        const bone: IAutoMovieResolvedBone | undefined =
          rest[BONE_INDEX[s.bone as AutoMovieHumanoidBone]];
        if (bone === undefined)
          throw new Error(`The mass model needs the rig bone ${s.bone}`);
        const origin: IAutoMovieVector3 = s.neutral.position;
        const world: IAutoMovieVector3 = rotateVector(
          s.neutral.rotation,
          s.centerOfMass,
        );
        world.x = origin.x + world.x;
        world.y = origin.y + world.y;
        world.z = origin.z + world.z;
        const unturn: IAutoMovieQuaternion = inverse(
          bone.worldRotation,
        );
        return {
          bone: bone.bone,
          mass: s.mass,
          point: rotateVector(
            unturn,
            subtract(world, bone.worldPosition),
          ),
          inertia: s.inertia,

          // The principal axes go from the segment's neutral frame to the
          // bone's rest frame as the centre does, so a pose turns them by
          // the bone's world rotation alone.
          axes: normalize(
            multiply(
              unturn,
              multiply(
                s.neutral.rotation,
                s.inertiaRotation,
              ),
            ),
          ),
        };
      },
    );
  const mass: number = segments.reduce(
    (sum: number, s: IAutoMovieResolveCenterOfMass.ISegment): number =>
      sum + s.mass,
    0,
  );
  // Summing large finite segment masses can overflow binary64.
  if (mass <= 0 || AutoMovieGeometryMath.overflowsBinary64(mass))
    throw new Error("The mass model needs a positive total mass");
  return { mass, segments };
}
