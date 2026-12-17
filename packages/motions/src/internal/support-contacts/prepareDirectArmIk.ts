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
 * Direct closed-form two-bone arm IK (`ozz-animation` `744eb9d99f`,
 * `IKTwoBoneJob`) with forearm pronation/supination transfer, decomposed to
 * clinical `[flexion, abduction, twist]` angles.
 *
 * Returns `true` and writes `joints[upper|lower|effector]` ONLY when the exact
 * analytical solution reaches the wrist target, stays strictly within joint ROM
 * without clamping, and satisfies the wrist's locked twist within 1 deg;
 * otherwise returns `false` so callers fall back cleanly.
 */
export function prepareDirectArmIk(
  body: IAutoMovieMotionHumanBody,
  clampEffectorMargin: number = 0,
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
    const chainConstants = body.chains[`${side}Arm`];
    if (chainConstants === undefined) return undefined;
    const hingeSign: number = side === "left" ? 1 : -1;
    const twoBone = AutoMovieCoreMotionTwoBone.prepare({
      mid: chainConstants.lowerOffset,
      end: chainConstants.effectorOffset,
      hinge: {
        x: hingeSign * chainConstants.hinge.x,
        y: hingeSign * chainConstants.hinge.y,
        z: hingeSign * chainConstants.hinge.z,
      },
      base: { root: identity, mid: chainConstants.lowerRotation },
    });
    if (!twoBone.success) return undefined;
    const { upper, lower, effector } = chainConstants.chain;
    const parentBone: AutoMovieHumanoidBone =
      side === "left" ? "leftShoulder" : "rightShoulder";
    const parentIndex: number = AutoMovieCoreBoneIndex[parentBone];
    const upperIndex: number = AutoMovieCoreBoneIndex[upper];
    const lowerBasis = chainConstants.rig.jointBasis(
      lower,
      "directArmIk lower",
    );
    const decompUpper =
      AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
        chainConstants.rig.jointBasis(upper, "directArmIk upper"),
        AutoMovieCoreHumanoidRestFrame[upper],
        chainConstants.upperDomain,
      );
    const decompLower =
      AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
        lowerBasis,
        AutoMovieCoreHumanoidRestFrame[lower],
        chainConstants.lowerDomain,
      );
    const composeLower =
      AutoMovieCoreKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        lowerBasis,
        AutoMovieCoreHumanoidRestFrame[lower],
      );
    const decompEffector =
      AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
        chainConstants.rig.jointBasis(effector, "directArmIk effector"),
        AutoMovieCoreHumanoidRestFrame[effector],
      );
    const invLowerRotation: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.inverse(chainConstants.lowerRotation);
    function withinAxis(
      value: number,
      range: { min: number; max: number } | null | undefined,
      lockedTolerance: number,
      clampMargin: number = 0,
    ): number | null {
      if (range === null) return Math.abs(value) <= lockedTolerance ? 0 : null;
      if (range === undefined) return value;
      if (value >= range.min && value <= range.max) return value;
      if (clampMargin > 0) {
        if (value < range.min && range.min - value <= clampMargin)
          return range.min;
        if (value > range.max && value - range.max <= clampMargin)
          return range.max;
      }
      return null;
    }
    function admitJoint(
      angles: { flexion: number; abduction: number; twist: number },
      bone: AutoMovieHumanoidBone,
      lockedTolerance: number,
      clampMargin: number = 0,
    ): readonly [number, number, number] | null {
      const rom = AutoMovieCoreDefaultHumanoidRom[bone];
      const f: number | null = withinAxis(
        angles.flexion,
        rom?.flexion,
        lockedTolerance,
        clampMargin,
      );
      if (f === null) return null;
      const a: number | null = withinAxis(
        angles.abduction,
        rom?.abduction,
        lockedTolerance,
        clampMargin,
      );
      if (a === null) return null;
      const t: number | null = withinAxis(
        angles.twist,
        rom?.twist,
        lockedTolerance,
        clampMargin,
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
      const parent: IAutoMovieResolvedBone | undefined = bones[parentIndex];
      const shoulder: IAutoMovieResolvedBone | undefined = bones[upperIndex];
      if (parent === undefined || shoulder === undefined) return false;
      const pole: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        bendPoint,
        shoulder.worldPosition,
      );
      if (AutoMovieCoreVector3.length(pole) <= 1e-4) return false;
      const upperRestWorld: IAutoMovieQuaternion =
        AutoMovieCoreQuaternion.multiply(
          parent.worldRotation,
          chainConstants.upperRotation,
        );
      const placed = twoBone.value.at({
        parent: { position: shoulder.worldPosition, rotation: upperRestWorld },
        target: targetPoint,
        pole,
      });
      if (!placed.reached) return false;
      const upperJoint = admitJoint(decompUpper(placed.root), upper, 1);
      if (upperJoint === null) return false;
      const qLowerLocal0: IAutoMovieQuaternion =
        AutoMovieCoreQuaternion.multiply(invLowerRotation, placed.mid);
      const lowerAngles0 = decompLower(qLowerLocal0);
      const upperWorldRot: IAutoMovieQuaternion =
        AutoMovieCoreQuaternion.multiply(upperRestWorld, placed.root);
      const evalWithForearmTwist = (twistDeg: number) => {
        const lowerCand = {
          flexion: lowerAngles0.flexion,
          abduction: 0,
          twist: twistDeg,
        };
        const lowerJoint = admitJoint(lowerCand, lower, 1);
        if (lowerJoint === null) return null;
        const qLowerWorld: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(
            upperWorldRot,
            AutoMovieCoreQuaternion.multiply(
              chainConstants.lowerRotation,
              composeLower({
                flexion: lowerJoint[0],
                abduction: lowerJoint[1],
                twist: lowerJoint[2],
              }),
            ),
          );
        const effRestWorld: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(
            qLowerWorld,
            chainConstants.effectorBaseRotation,
          );
        const qEffLocal: IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.inverse(effRestWorld),
            targetRotation,
          );
        return { lowerJoint, effAngles: decompEffector(qEffLocal) };
      };
      let best = evalWithForearmTwist(lowerAngles0.twist);
      if (best === null) return false;
      // Transfer wrist axial twist into forearm pronation/supination.
      if (Math.abs(best.effAngles.twist) > 0.25) {
        const dt: number = best.effAngles.twist;
        const pos = evalWithForearmTwist(best.lowerJoint[2] + dt);
        const neg = evalWithForearmTwist(best.lowerJoint[2] - dt);
        const abs0: number = Math.abs(best.effAngles.twist);
        const absP: number = pos === null
          ? Infinity
          : Math.abs(pos.effAngles.twist);
        const absN: number = neg === null
          ? Infinity
          : Math.abs(neg.effAngles.twist);
        if (pos !== null && absP < abs0 && absP <= absN) best = pos;
        else if (neg !== null && absN < abs0) best = neg;
      }
      const effJoint = admitJoint(
        best.effAngles,
        effector,
        1,
        clampEffectorMargin,
      );
      if (effJoint === null) return false;
      joints[upper] = upperJoint;
      joints[lower] = best.lowerJoint;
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
