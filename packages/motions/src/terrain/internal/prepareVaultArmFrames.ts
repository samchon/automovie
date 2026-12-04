import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../internal/arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanSampledTrajectory } from "../../internal/posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Prepare the preceding support's arm frames across a fixed named vault. Keep
 * every published stance event as an exact interpolation knot. Sample two wrist
 * axes and reconstruct their basis to remain stable through turns.
 */
export function prepareVaultArmFrames(
  body: IAutoMovieMotionHumanBody,
  supported: IAutoMovieMotionHumanActionPlan,
): (t: number) => (side: AutoMovieHumanSide) => prepareVaultArmFrames.IFrame {
  const end: number = supported.end;
  const read: (t: number) => number[] = prepareHumanSampledTrajectory({
    start: 0,
    end,
    marks: supported.events.map((event): number => event.time),
    sample: prepareSample(body, supported),
    step: HUMAN_ARM_TRAJECTORY_STEP,
    // The film's position resolution bounds the trajectory's fit to its frames.
    tolerance: {
      kind: "absolute",
      absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
    },
  });
  const left = prepareArm(0);
  const right = prepareArm(12);
  return (
    t: number,
  ): ((side: AutoMovieHumanSide) => prepareVaultArmFrames.IFrame) => {
    const sample: number[] = read(t);
    return (side: AutoMovieHumanSide): prepareVaultArmFrames.IFrame =>
      side === "left" ? left(sample) : right(sample);
  };
}

/*
 * Both arms' sample of the preceding support at a second.
 */
function prepareSample(
  body: IAutoMovieMotionHumanBody,
  supported: IAutoMovieMotionHumanActionPlan,
): (t: number) => number[] {
  const select: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(ARMS);
  const resolve = prepareResolveHumanPosture(body, ARMS);
  const left = prepareArmSample("left");
  const right = prepareArmSample("right");
  return (t: number): number[] => {
    const bones: IAutoMovieResolvedBones = select.map(
      resolve(supported.posture(t)).pose,
    );
    return [...left(bones), ...right(bones)];
  };
}

/*
 * One arm's contiguous sample: the wrist, the elbow and the wrist's two axes.
 */
function prepareArmSample(
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => number[] {
  const hand: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const forearm: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
  return (bones: IAutoMovieResolvedBones): number[] => {
    const wrist: IAutoMovieResolvedBone = bones[hand]!;
    return [
      ...components(wrist.worldPosition),
      ...components(bones[forearm]!.worldPosition),
      ...components(
        AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, X),
      ),
      ...components(
        AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, Y),
      ),
    ];
  };
}

/*
 * One arm's frame from a prepared curve's sample.
 */
function prepareArm(
  index: number,
): (sample: readonly number[]) => prepareVaultArmFrames.IFrame {
  const wrist = prepareAt(index);
  const elbow = prepareAt(index + 3);
  const first = prepareAt(index + 6);
  const second = prepareAt(index + 9);
  return (sample: readonly number[]): prepareVaultArmFrames.IFrame => {
    const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      first(sample),
    );
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(x, second(sample)),
    );
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.cross(z, x);
    return {
      wrist: wrist(sample),
      elbow: elbow(sample),
      rotation: AutoMovieEngineMath.quaternionFromBasis(x, y, z),
    };
  };
}

/*
 * Frames read by the vault's reaching and peeling wrist goals.
 */
export namespace prepareVaultArmFrames {
  /*
   * The displayed arm frame, in world metres and unit quaternion axes.
   */
  export interface IFrame {
    /*
     * The displayed wrist position.
     */
    wrist: IAutoMovieVector3;
    /*
     * The bend goal's reference at the displayed elbow.
     */
    elbow: IAutoMovieVector3;
    /*
     * The displayed wrist orientation.
     */
    rotation: IAutoMovieQuaternion;
  }
}

/*
 * World frames of the wrists and elbows at one prepared support sample.
 */
const ARMS: readonly AutoMovieHumanoidBone[] = [
  "leftHand",
  "leftLowerArm",
  "rightHand",
  "rightLowerArm",
];

/*
 * Axis pair used to sample orientation without quaternion sign changes.
 */
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/*
 * The other measured axis of each wrist's orthonormal frame.
 */
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Flatten a vector into this prepared curve's contiguous sample.
 */
function components(v: IAutoMovieVector3): [number, number, number] {
  return [v.x, v.y, v.z];
}

/*
 * Read one vector from a prepared curve's sample.
 */
function prepareAt(
  i: number,
): (sample: readonly number[]) => IAutoMovieVector3 {
  const j: number = i + 1;
  const k: number = i + 2;
  return (sample: readonly number[]): IAutoMovieVector3 => ({
    x: sample[i]!,
    y: sample[j]!,
    z: sample[k]!,
  });
}
