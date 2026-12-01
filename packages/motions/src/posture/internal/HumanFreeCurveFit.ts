import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePoseBones } from "./preparePoseBones";
import type { IHumanFreeCurveFitScope } from "./IHumanFreeCurveFitScope";
import type { IHumanFreeCurveFitFits } from "./IHumanFreeCurveFitFits";
import type { IHumanFreeCurveFitObserved } from "./IHumanFreeCurveFitObserved";
import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import { humanPosturePreparationPrepare } from "./humanPosturePreparationPrepare";
import { prepareHumanPosturePreparationSource } from "./humanPosturePreparationSource";
import type { IHumanPosturePreparationObservation } from "./IHumanPosturePreparationObservation";
import { humanPostureRawEligible } from "./humanPostureRawEligible";
import type { IHumanFreeCurveFitCorrection } from "./IHumanFreeCurveFitCorrection";

/*
 * The fits and physical gates of a free-leg curve (`prepareHumanFreeCurve`):
 * the ordinary cold solve, the independent observation of a native output with
 * its ROM admission, and the correction of an actual target from a prior anchor
 * under the original branch, swivel and rotation gates, read from the curve's
 * body, authoring, angular resolution and ROM scorers. The observed bones of
 * each set of leg goals are prepared once here; nothing is stored on a read.
 * Parameter scope: What the curve builds the fits from.
 * Returns: The fits.
 */
export function prepareHumanFreeCurveFit(
  scope: IHumanFreeCurveFitScope,
): IHumanFreeCurveFitFits {
  const { body, at, tolerance, radians, legality }: IHumanFreeCurveFitScope =
    scope;

  // The observed bones depend only on which legs' goals a posture holds, so
  // each of the three sets and its bound demand is prepared here.
  const left: IObserved = prepareObserved(body, [LEFT]);
  const right: IObserved = prepareObserved(body, [RIGHT]);
  const both: IObserved = prepareObserved(body, [LEFT, RIGHT]);
  const prepare: ReturnType<typeof humanPosturePreparationPrepare> =
    humanPosturePreparationPrepare(body, "continuous");
  /*
   * Actual current admission/solve remains the ordinary owner in every
   * fallback.
   */
  function cold(
    ratio: number,
    raw: IAutoMovieMotionHumanPosture = at(ratio),
  ): IHumanPosturePreparationPrepared {
    return prepare(raw, {});
  }

  /*
   * Observe native output independently; no seed or fitted endpoint is a target
   * substitute.
   */
  function observe(
    prepared: IHumanPosturePreparationPrepared,
    raw: IAutoMovieMotionHumanPosture,
  ): IHumanFreeCurveFitAnchor | undefined {
    if (raw.rotation !== undefined || !humanPostureRawEligible(raw))
      return undefined;
    const { leftLeg, rightLeg }: IAutoMovieMotionHumanPosture["limbs"] =
      raw.limbs;
    if (leftLeg === undefined && rightLeg === undefined) return undefined;

    const observed: IObserved =
      leftLeg === undefined ? right : rightLeg === undefined ? left : both;
    const source: IHumanPosturePreparationObservation | undefined =
      observed.source(prepared);
    let bones: IAutoMovieResolvedBones;
    if (source === undefined) {
      const pose: IHumanPosturePreparationPrepared["pose"] = prepared.pose;
      for (const joint of pose.joints)
        if (!legal(joint.bone, joint.flexion, joint.abduction, joint.twist))
          return undefined;
      bones = observed.read(pose);
    } else {
      for (let i: number = 0; i < source.names.length; ++i)
        if (
          !legal(
            source.names[i]!,
            source.values[3 * i]!,
            source.values[3 * i + 1]!,
            source.values[3 * i + 2]!,
          )
        )
          return undefined;
      bones = source.bones;
    }
    const rotations: IAutoMovieQuaternion[] = [];
    // The legs in the order their goals are written.
    const legs: readonly ILeg[] = Object.keys(raw.limbs).map(
      (limb: string): ILeg => (limb === "leftLeg" ? LEFT : RIGHT),
    );
    for (const leg of legs) {
      const goal: IAutoMovieHumanLimbGoal = leg.goal(raw.limbs)!;
      const hip: IAutoMovieResolvedBone = bones[leg.hip]!;
      const knee: IAutoMovieResolvedBone = bones[leg.knee]!;
      const foot: IAutoMovieResolvedBone = bones[leg.foot]!;
      const length: number =
        AutoMovieEngineVector3.distance(hip.worldPosition, knee.worldPosition) +
        AutoMovieEngineVector3.distance(knee.worldPosition, foot.worldPosition);
      const precision: number = length * radians;
      if (
        precision <= 0 ||
        AutoMovieEngineVector3.distance(foot.worldPosition, goal.point) >
          precision
      )
        return undefined;
      if (
        goal.rotation !== undefined &&
        (AutoMovieEngineQuaternion.angleAfterNormalize(
          foot.worldRotation,
          AutoMovieEngineQuaternion.normalize(goal.rotation),
        ) *
          180) /
          Math.PI >
          AutoMovieEngineRomTolerance
      )
        return undefined;
      const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        goal.point,
        hip.worldPosition,
      );
      const distance: number = AutoMovieEngineVector3.length(reach);
      if (distance <= precision) return undefined;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        reach,
        1 / distance,
      );
      function off(point: IAutoMovieVector3): IAutoMovieVector3 {
        const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          point,
          hip.worldPosition,
        );
        return AutoMovieEngineVector3.subtract(
          offset,
          AutoMovieEngineVector3.scale(
            axis,
            AutoMovieEngineVector3.dot(offset, axis),
          ),
        );
      }
      const bent: IAutoMovieVector3 = off(knee.worldPosition);
      const asked: IAutoMovieVector3 = off(goal.bend);
      if (
        AutoMovieEngineVector3.length(bent) <= precision ||
        AutoMovieEngineVector3.length(asked) <= precision ||
        AutoMovieEngineVector3.dot(bent, asked) <= 0
      )
        return undefined;
      rotations.push(hip.worldRotation, knee.worldRotation, foot.worldRotation);
    }
    const seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] =
      prepared.source.solved.seeds;
    if (
      legs.some((leg: ILeg): boolean => {
        const seed: Seed = leg.seed(seeds);
        return seed === null || seed === undefined;
      })
    )
      return undefined;
    return { seeds, rotations };
  }

  /*
   * Whether a joint's coordinates lie within its range of motion.
   */
  function legal(
    bone: AutoMovieHumanoidBone,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): boolean {
    return (
      (legality[AutoMovieEngineBoneIndex[bone]]?.({ bone, flexion, abduction, twist }) ?? Infinity) <=
      AutoMovieEngineRomTolerance
    );
  }

  /*
   * Fit this actual target and retain the original physical and local-basin
   * gates.
   */
  function correct(
    ratio: number,
    prior: IHumanFreeCurveFitAnchor,
    raw: IAutoMovieMotionHumanPosture = at(ratio),
  ): IHumanFreeCurveFitCorrection {
    const before: Seeds = prior.seeds;
    const prepared: IHumanPosturePreparationPrepared = prepare(raw, {
      ...(before.leftArm === null || before.leftArm === undefined
        ? {}
        : { leftArm: { ...before.leftArm, tolerance } }),
      ...(before.rightArm === null || before.rightArm === undefined
        ? {}
        : { rightArm: { ...before.rightArm, tolerance } }),
      ...(before.leftLeg === null || before.leftLeg === undefined
        ? {}
        : { leftLeg: { ...before.leftLeg, tolerance } }),
      ...(before.rightLeg === null || before.rightLeg === undefined
        ? {}
        : { rightLeg: { ...before.rightLeg, tolerance } }),
    });
    // A limb the solve wrote no seed for is not asked; one it wrote as none is
    // outside the bracket.
    const inside: boolean = Object.entries(
      prepared.source.solved.seeds,
    ).every(([limb, seed]: [string, Seed]): boolean =>
      interior(
        seed,
        limb === "leftArm"
          ? before.leftArm
          : limb === "rightArm"
            ? before.rightArm
            : limb === "leftLeg"
              ? before.leftLeg
              : before.rightLeg,
      ),
    );
    if (!inside) {
      return { kind: "refine" };
    }
    const value: IHumanFreeCurveFitAnchor | undefined = observe(prepared, raw);
    if (value === undefined) return { kind: "unusable" };
    const continuous: boolean =
      value.rotations.length === prior.rotations.length &&
      value.rotations.every(
        (rotation: IAutoMovieQuaternion, i: number): boolean =>
          (AutoMovieEngineQuaternion.angleAfterNormalize(
            rotation,
            prior.rotations[i]!,
          ) *
            180) /
            Math.PI <=
          AutoMovieEngineHingedArmSwivel.STEP,
      );
    if (!continuous) {
      return { kind: "refine" };
    }
    return { kind: "accepted", prepared, anchor: value };
  }

  /*
   * Whether a limb's fit stays on the prior branch inside its one-step bracket.
   */
  function interior(seed: Seed, before: Seed): boolean {
    return (
      seed !== null &&
      seed !== undefined &&
      before !== null &&
      before !== undefined &&
      seed.branch === before.branch &&
      Math.abs(seed.swivel - before.swivel) <
        AutoMovieEngineHingedArmSwivel.STEP - tolerance
    );
  }
  return { cold, observe, correct };
}

type Seeds = IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];

type Seed = Seeds[AutoMovieHumanLimb];

/*
 * A leg: its bones, their indices, and its goal and seed among a posture's.
 */
interface ILeg {
  names: readonly AutoMovieHumanoidBone[];
  hip: number;
  knee: number;
  foot: number;
  goal: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined;
  seed: (seeds: Seeds) => Seed;
}

const LEFT: ILeg = {
  names: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  hip: AutoMovieEngineBoneIndex.leftUpperLeg,
  knee: AutoMovieEngineBoneIndex.leftLowerLeg,
  foot: AutoMovieEngineBoneIndex.leftFoot,
  goal: (limbs) => limbs.leftLeg,
  seed: (seeds) => seeds.leftLeg,
};

const RIGHT: ILeg = {
  names: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
  hip: AutoMovieEngineBoneIndex.rightUpperLeg,
  knee: AutoMovieEngineBoneIndex.rightLowerLeg,
  foot: AutoMovieEngineBoneIndex.rightFoot,
  goal: (limbs) => limbs.rightLeg,
  seed: (seeds) => seeds.rightLeg,
};

/*
 * Some legs' bound demand, and the prepared postures' observation of it.
 */
interface IObserved extends IHumanFreeCurveFitObserved {
  source:ReturnType<typeof prepareHumanPosturePreparationSource>;
}

function prepareObserved(
  body: IAutoMovieMotionHumanBody,
  legs: readonly ILeg[],
): IObserved {
  const names: readonly AutoMovieHumanoidBone[] = legs.flatMap(
    (leg: ILeg): readonly AutoMovieHumanoidBone[] => leg.names,
  );
  return {
    names,
    read: preparePoseBones(body, names),
    source: prepareHumanPosturePreparationSource(body, names),
  };
}
