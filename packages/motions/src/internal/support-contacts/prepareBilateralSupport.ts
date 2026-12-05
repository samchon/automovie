import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFrameForward } from "../floor-support/crawl/humanFrameForward";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { opposite as humanArmMirrorOpposite } from "../arm-trajectory/human-arm-mirror/opposite";

/**
 * When both hands and feet take homologous, fully placed sites, transfer the
 * better supported side's clinical angles to the other. The translation fits
 * all four material sites in least squares. The whole-body solver independently
 * scores the candidate on the original constraints.
 */
export function prepareBilateralSupport(
  body: IAutoMovieMotionHumanBody,
): (
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
) => Seed {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (from, contacts, targets) => {
    if (contacts.length !== 4) return undefined;
    let leftHand: Target | undefined;
    let rightHand: Target | undefined;
    let leftFoot: Target | undefined;
    let rightFoot: Target | undefined;
    for (let i: number = 0; i < contacts.length; ++i) {
      const target: Target = targets[i]!;
      const { part } = contacts[i]!;
      if (part === "leftHand") leftHand = leftHand ?? target;
      else if (part === "rightHand") rightHand = rightHand ?? target;
      else if (part === "leftFoot") leftFoot = leftFoot ?? target;
      else if (part === "rightFoot") rightFoot = rightFoot ?? target;
    }
    if (
      leftHand === undefined ||
      rightHand === undefined ||
      leftFoot === undefined ||
      rightFoot === undefined ||
      targets.some(
        (t: Target): boolean =>
          t.on !== undefined || (t.axes !== undefined && t.axes.length !== 3),
      )
    )
      return undefined;
    const forward: IAutoMovieVector3 = humanFrameForward(from.yaw);
    const across: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    const hand: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      leftHand.goal,
      rightHand.goal,
    )(0.5);
    const foot: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      leftFoot.goal,
      rightFoot.goal,
    )(0.5);
    // The longest component path has three midpoint operations, one
    // subtraction, one projection product and two dot-product additions.
    // Include the initial rounding of the supplied world coordinate.
    const tolerance: number =
      Number.EPSILON *
      (1 +
        AutoMovieEngineVector3.length(hand) +
        AutoMovieEngineVector3.length(foot)) *
      8;
    if (
      Math.abs(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(hand, foot),
          across,
        ),
      ) > tolerance
    )
      return undefined;
    for (const [left, right] of [
      [leftHand, rightHand],
      [leftFoot, rightFoot],
    ] as const) {
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        left.goal,
        right.goal,
      );
      if (
        Math.abs(span.y) > tolerance ||
        Math.abs(AutoMovieEngineVector3.dot(span, forward)) > tolerance
      )
        return undefined;
    }
    const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      targets.map(({ bone }: Target): AutoMovieHumanoidBone => bone),
    );
    const misses: readonly ReturnType<typeof prepareError>[] =
      targets.map(prepareError);
    const prior: IAutoMoviePose = resolve(from).pose;
    const frames: Frames = bonesOf(prior);
    let leftError: number = 0;
    let rightError: number = 0;
    misses.forEach((miss: (typeof misses)[number], i: number): void => {
      const delta: IAutoMovieVector3 = miss(frames);
      const squared: number = AutoMovieEngineVector3.dot(delta, delta);
      if (contacts[i]!.part.startsWith("left")) leftError += squared;
      else rightError += squared;
    });
    const side: AutoMovieHumanSide =
      leftError <= rightError ? "left" : "right";
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of prior.joints) {
      const angles: Angles = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
      if (joint.bone.startsWith(side)) {
        joints[joint.bone] = angles;
        joints[humanArmMirrorOpposite(joint.bone)] = angles;
      } else if (
        !joint.bone.startsWith("left") &&
        !joint.bone.startsWith("right")
      )
        joints[joint.bone] = [angles[0], 0, 0];
    }
    const candidate: IAutoMovieMotionHumanPosture = {
      ...from,
      roll: 0,
      joints,
      limbs: {},
    };
    const paired: Frames = bonesOf(resolve(candidate).pose);
    const shift: IAutoMovieVector3 = misses.reduce(
      (
        sum: IAutoMovieVector3,
        miss: (typeof misses)[number],
      ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, miss(paired)),
      { x: 0, y: 0, z: 0 },
    );
    return {
      ...candidate,
      root: AutoMovieEngineVector3.addScaled(
        candidate.root,
        shift,
        1 / targets.length,
      ),
    };
  };
}
type Seed = IAutoMovieMotionHumanPosture | undefined;
type Frames = IAutoMovieResolvedBones;
type Target = IAutoMovieMotionHumanBodyFitTypes.ITarget;

type Angles = NonNullable<IAutoMovieMotionHumanPosture["joints"]["hips"]>;

/**
 * World displacement of the named material point to its actual goal.
 */
function prepareError({
  bone: name,
  point,
  goal,
}: Target): (bones: Frames) => IAutoMovieVector3 {
  const index: number = AutoMovieEngineBoneIndex[name];
  return (bones) => {
    const bone: IAutoMovieResolvedBone = bones[index]!;
    return AutoMovieEngineVector3.subtract(
      goal,
      point === undefined
        ? bone.worldPosition
        : AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, point),
          ),
    );
  };
}
