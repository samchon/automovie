import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountOffSupportsRead } from "./IHumanMountOffSupportsRead";
import type { IHumanMountOffSupportsFrame } from "./IHumanMountOffSupportsFrame";

/**
 * Keep a displayed pose in the material's coordinates until release. The
 * actual release is prepared once, so a free pose never reads the carrier.
 */
export function prepareHumanMountOffSupportsFrame(
  read: IHumanMountOffSupportsRead,
  start: number,
  release: number,
  world: IAutoMovieRigidTransform,
  fixed: boolean = false,
): IHumanMountOffSupportsFrame {
  if (fixed || release <= 0)
    return { end: world, velocity: HUMAN_MOUNT_OFF_SUPPORTS_STILL, spin: HUMAN_MOUNT_OFF_SUPPORTS_STILL, at: () => world };
  const local: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(read(start))(world);
  function at(t: number): IAutoMovieRigidTransform {
    return t <= 0
      ? world
      : AutoMovieEngineRigidTransform.prepareCompose(read(start + t))(local);
  }
  const end: IAutoMovieRigidTransform = at(release);
  // The same left-sided derivative as motion entry, using only the named
  // material while it still bore the body. No request crosses release.
  const h: number = Math.min(
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
    release / 2,
  );
  const near: IAutoMovieRigidTransform = at(release - h);
  const far: IAutoMovieRigidTransform = at(release - 2 * h);
  function rate(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(AutoMovieEngineVector3.scale(a, 4), b),
      1 / (2 * h),
    );
  }
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    end.rotation,
  );
  function delta(other: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
        AutoMovieEngineQuaternion.multiply(other.rotation, inverse),
      ),
      -1,
    );
  }
  const velocity: IAutoMovieVector3 = rate(
    AutoMovieEngineVector3.subtract(end.position, near.position),
    AutoMovieEngineVector3.subtract(end.position, far.position),
  );
  return {
    end,
    velocity,
    spin: rate(delta(near), delta(far)),
    at: (t: number): IAutoMovieRigidTransform => t >= release ? end : at(t),
  };
}

/**
 * A stationary frame has neither linear nor angular motion.
 */
const HUMAN_MOUNT_OFF_SUPPORTS_STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
