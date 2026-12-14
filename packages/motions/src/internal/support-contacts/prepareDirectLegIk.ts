import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreDefaultHumanoidRom,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematicsJointRotation,
  AutoMovieCoreMotionTwoBone,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Direct closed-form two-bone leg IK (`ozz-animation` `744eb9d99f`,
 * `IKTwoBoneJob`) decomposed to clinical `[flexion, abduction, twist]` angles.
 *
 * Returns `true` and writes `joints[upper|lower|effector]` ONLY when the exact
 * analytical solution reaches the target, stays strictly within joint ROM
 * without clamping, and satisfies the ankle's locked twist within 1 deg after
 * hip-swivel compensation; otherwise returns `false` so callers fall back to
 * full swivel search cleanly.
 */
export function prepareDirectLegIk(
  body: IAutoMovieMotionHumanBody,
): (
  side: AutoMovieHumanSide,
  bones: IAutoMovieResolvedBones,
  targetPoint: IAutoMovieVector3,
  targetRotation: IAutoMovieQuaternion,
  bendPoint: IAutoMovieVector3,
  joints: IAutoMovieMotionHumanPosture["joints"],
) => boolean {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  function prepareSide(side: AutoMovieHumanSide) {
    const chainConstants = body.chains[`${side}Leg`];
    if (chainConstants === undefined) return undefined;
    const twoBone = AutoMovieCoreMotionTwoBone.prepare({
      mid: chainConstants.lowerOffset,
      end: chainConstants.effectorOffset,
      hinge: {
        x: -chainConstants.hinge.x,
        y: -chainConstants.hinge.y,
        z: -chainConstants.hinge.z,
      },
      base: { root: identity, mid: chainConstants.lowerRotation },
    });
    if (!twoBone.success) return undefined;
    const { upper, lower, effector } = chainConstants.chain;
    const decompUpper =
      AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
        chainConstants.rig.jointBasis(upper, "directLegIk upper"),
        AutoMovieCoreHumanoidRestFrame[upper],
        chainConstants.upperDomain,
      );
    const decompLower =
      AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
        chainConstants.rig.jointBasis(lower, "directLegIk lower"),
        AutoMovieCoreHumanoidRestFrame[lower],
        chainConstants.lowerDomain,
      );
    const decompEffector =
      AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
        chainConstants.rig.jointBasis(effector, "directLegIk effector"),
        AutoMovieCoreHumanoidRestFrame[effector],
      );
    const invLowerRotation: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.inverse(chainConstants.lowerRotation);
    const upperIndex: number = AutoMovieCoreBoneIndex[upper];
    const lowerIndex: number = AutoMovieCoreBoneIndex[lower];
    const hipsIndex: number = AutoMovieCoreBoneIndex.hips;
    const effLockedTwist: boolean =
      AutoMovieCoreDefaultHumanoidRom[effector]?.twist === null;
    function withinAxis(
      value: number,
      range: { min: number; max: number } | null | undefined,
      lockedTolerance: number,
    ): number | null {
      if (range === null) return Math.abs(value) <= lockedTolerance ? 0 : null;
      if (range === undefined) return value;
      return value >= range.min && value <= range.max ? value : null;
    }
    function admitJoint(
      angles: { flexion: number; abduction: number; twist: number },
      bone: AutoMovieHumanoidBone,
      lockedTolerance: number,
    ): readonly [number, number, number] | null {
      const rom = AutoMovieCoreDefaultHumanoidRom[bone];
      const f: number | null = withinAxis(
        angles.flexion,
        rom?.flexion,
        lockedTolerance,
      );
      if (f === null) return null;
      const a: number | null = withinAxis(
        angles.abduction,
        rom?.abduction,
        lockedTolerance,
      );
      if (a === null) return null;
      const t: number | null = withinAxis(
        angles.twist,
        rom?.twist,
        lockedTolerance,
      );
      if (t === null) return null;
      return [f, a, t];
    }
    return (
      bones: IAutoMovieResolvedBones,
      targetPoint: IAutoMovieVector3,
      targetRotation: IAutoMovieQuaternion,
      bendPoint: IAutoMovieVector3,
      joints: IAutoMovieMotionHumanPosture["joints"],
    ): boolean => {
      const hips: IAutoMovieResolvedBone | undefined = bones[hipsIndex];
      const hip: IAutoMovieResolvedBone | undefined = bones[upperIndex];
      if (hips === undefined || hip === undefined) return false;
      const toTarget: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        targetPoint,
        hip.worldPosition,
      );
      const targetLen: number = AutoMovieCoreVector3.length(toTarget);
      let pole: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        bendPoint,
        hip.worldPosition,
      );
      if (targetLen > 1e-4) {
        const axis: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
          toTarget,
          1 / targetLen,
        );
        const proj: number = AutoMovieCoreVector3.dot(pole, axis);
        const perp: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
          pole,
          axis,
          -proj,
        );
        if (AutoMovieCoreVector3.length(perp) < 0.03 * targetLen) {
          const lowerBone: IAutoMovieResolvedBone | undefined = bones[lowerIndex];
          if (lowerBone === undefined) return false;
          const hingeWorld: IAutoMovieVector3 =
            AutoMovieCoreQuaternion.rotateVector(
              lowerBone.worldRotation,
              chainConstants.hinge,
            );
          const forwardPole: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
            axis,
            hingeWorld,
          );
          if (AutoMovieCoreVector3.length(forwardPole) <= 1e-4) return false;
          pole = forwardPole;
        }
      }
      const upperRestWorld: IAutoMovieQuaternion =
        AutoMovieCoreQuaternion.multiply(
          hips.worldRotation,
          chainConstants.upperRotation,
        );
      const parentFrame = {
        position: hip.worldPosition,
        rotation: upperRestWorld,
      };
      const evalAt = (twist: number) => {
        const placed = twoBone.value.at({
          parent: parentFrame,
          target: targetPoint,
          pole,
          ...(twist === 0 ? {} : { twist }),
        });
        const qLowerLocal: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(invLowerRotation, placed.mid);
        const lowerWorldRot: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.multiply(upperRestWorld, placed.root),
            placed.mid,
          );
        const effRestWorld: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(
            lowerWorldRot,
            chainConstants.effectorBaseRotation,
          );
        const qEffLocal: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.inverse(effRestWorld),
            targetRotation,
          );
        return {
          placed,
          qLowerLocal,
          effAngles: decompEffector(qEffLocal),
        };
      };
      let best = evalAt(0);
      if (!best.placed.reached) return false;
      if (effLockedTwist && Math.abs(best.effAngles.twist) > 0.25) {
        const t0: number = best.effAngles.twist;
        if (Math.abs(t0) > 25) return false;
        const pos = evalAt(t0);
        const neg = evalAt(-t0);
        const abs0: number = Math.abs(t0);
        const absP: number = Math.abs(pos.effAngles.twist);
        const absN: number = Math.abs(neg.effAngles.twist);
        if (absP < abs0 && absP <= absN) best = pos;
        else if (absN < abs0) best = neg;
      }
      const upperJoint = admitJoint(decompUpper(best.placed.root), upper, 1);
      if (upperJoint === null) return false;
      const lowerJoint = admitJoint(decompLower(best.qLowerLocal), lower, 1);
      if (lowerJoint === null) return false;
      const effJoint = admitJoint(best.effAngles, effector, 1);
      if (effJoint === null) return false;
      joints[upper] = upperJoint;
      joints[lower] = lowerJoint;
      joints[effector] = effJoint;
      return true;
    };
  }
  const solvers: Readonly<Record<AutoMovieHumanSide, ReturnType<typeof prepareSide>>> = {
    left: prepareSide("left"),
    right: prepareSide("right"),
  };
  return (
    side: AutoMovieHumanSide,
    bones: IAutoMovieResolvedBones,
    targetPoint: IAutoMovieVector3,
    targetRotation: IAutoMovieQuaternion,
    bendPoint: IAutoMovieVector3,
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): boolean => {
    const solve = solvers[side];
    if (solve === undefined) return false;
    return solve(bones, targetPoint, targetRotation, bendPoint, joints);
  };
}
