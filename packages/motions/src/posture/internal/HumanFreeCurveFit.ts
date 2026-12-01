import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanLimb, AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanResolveHumanPosture, IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieSwivelNear, IAutoMovieVector3, IAutoMoviePoseResolution } from "@automovie/interface";

import { preparePoseBones } from "./preparePoseBones";
import type { IHumanFreeCurveFitScope } from "./IHumanFreeCurveFitScope";
import type { IHumanFreeCurveFitFits } from "./IHumanFreeCurveFitFits";
import type { IHumanFreeCurveFitObserved } from "./IHumanFreeCurveFitObserved";
import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import { humanPosturePreparationPrepare } from "./humanPosturePreparationPrepare";
import { humanPosturePreparationSource } from "./humanPosturePreparationSource";
import type { IHumanPosturePreparationObservation } from "./IHumanPosturePreparationObservation";
import { humanPostureRawEligible } from "./humanPostureRawEligible";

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
export function HumanFreeCurveFit(
  scope: IHumanFreeCurveFitScope,
): IHumanFreeCurveFitFits {
  const { body, at, tolerance, radians, legality }: IHumanFreeCurveFitScope =
    scope;

  // The observed bones depend only on which legs' goals a posture holds, so
  // each of the three sets and its bound demand is prepared here.
  const sets: Record<ObservedSide, IHumanFreeCurveFitObserved> = {
    left: observedOf(body, ["left"]),
    right: observedOf(body, ["right"]),
    both: observedOf(body, ["left", "right"]),
  };
  /*
   * Actual current admission/solve remains the ordinary owner in every
   * fallback.
   */
  function cold(
    share: number,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
    raw: IAutoMovieMotionHumanPosture = at(share),
  ): IHumanPosturePreparationPrepared {
    return humanPosturePreparationPrepare(
      body,
      raw,
      "continuous",
      {},
      resolution,
    );
  }

  /*
   * Observe native output independently; no seed or fitted endpoint is a target
   * substitute.
   */
  function observe(
    prepared: IHumanPosturePreparationPrepared,
    raw: IAutoMovieMotionHumanPosture,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
  ): IHumanFreeCurveFitAnchor | undefined {
    if (raw.rotation !== undefined || !humanPostureRawEligible(raw))
      return undefined;
    const limbs: [AutoMovieHumanLimb, IAutoMovieHumanLimbGoal][] =
      Object.entries(raw.limbs) as [
        AutoMovieHumanLimb,
        IAutoMovieHumanLimbGoal,
      ][];
    if (limbs.length === 0) return undefined;

    const left: boolean = raw.limbs.leftLeg !== undefined;
    const right: boolean = raw.limbs.rightLeg !== undefined;
    const observed: IHumanFreeCurveFitObserved =
      sets[left && right ? "both" : left ? "left" : "right"];
    const names: ReadonlySet<AutoMovieHumanoidBone> = observed.names;
    const source: IHumanPosturePreparationObservation | undefined =
      humanPosturePreparationSource(prepared, names, resolution);
    let bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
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
    for (const [limb, goal] of limbs) {
      const side: AutoMovieHumanSide = limb === "leftLeg" ? "left" : "right";
      const hip: IAutoMovieResolvedBone = bones.get(`${side}UpperLeg`)!;
      const knee: IAutoMovieResolvedBone = bones.get(`${side}LowerLeg`)!;
      const foot: IAutoMovieResolvedBone = bones.get(`${side}Foot`)!;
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
      limbs.some(
        ([limb]: [AutoMovieHumanLimb, IAutoMovieHumanLimbGoal]): boolean =>
          seeds[limb] === null || seeds[limb] === undefined,
      )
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
      (legality.get(bone)?.({ bone, flexion, abduction, twist }) ?? Infinity) <=
      AutoMovieEngineRomTolerance
    );
  }

  /*
   * Fit this actual target and retain the original physical and local-basin
   * gates.
   */
  function correct(
    share: number,
    prior: IHumanFreeCurveFitAnchor,
    resolution: IAutoMoviePoseResolution.ISource | undefined,
    raw: IAutoMovieMotionHumanPosture = at(share),
  ): IHumanFreeCurveFitCorrection {
    const near: IAutoMovieMotionHumanResolveHumanPosture.INear =
      Object.fromEntries(
        Object.entries(prior.seeds).flatMap(
          ([limb, seed]: [
            string,
            IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"][AutoMovieHumanLimb],
          ]): [AutoMovieHumanLimb, IAutoMovieSwivelNear][] =>
            seed === null || seed === undefined
              ? []
              : [[limb as AutoMovieHumanLimb, { ...seed, tolerance }]],
        ),
      );
    const prepared: IHumanPosturePreparationPrepared =
      humanPosturePreparationPrepare(
        body,
        raw,
        "continuous",
        near,
        resolution,
      );
    const seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] =
      prepared.source.solved.seeds;
    const interior: boolean = Object.entries(seeds).every(
      ([limb, seed]: [
        string,
        IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"][AutoMovieHumanLimb],
      ]): boolean => {
        const before: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"][AutoMovieHumanLimb] =
          prior.seeds[limb as AutoMovieHumanLimb];
        return (
          seed !== null &&
          seed !== undefined &&
          before !== null &&
          before !== undefined &&
          seed.branch === before.branch &&
          Math.abs(seed.swivel - before.swivel) <
            AutoMovieEngineHingedArmSwivel.STEP - tolerance
        );
      },
    );
    if (!interior) {
      return { kind: "refine" };
    }
    const value: IHumanFreeCurveFitAnchor | undefined = observe(prepared, raw, resolution);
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
  return { cold, observe, correct };
}

/*
 * Only a validated correction carries a current preparation and numerical
 * anchor.
 */
export type IHumanFreeCurveFitCorrection =
  | IAcceptedCorrection
  | IRefineCorrection
  | IUnusableCorrection;

interface IRefineCorrection {
  kind: "refine";
}

interface IUnusableCorrection {
  kind: "unusable";
}

/*
 * Which legs' goals a posture holds.
 */
type ObservedSide = "left" | "right" | "both";

/*
 * The hip, knee and ankle bones of some legs, and their bound demand.
 */
function observedOf(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
): IHumanFreeCurveFitObserved {
  const names: Set<AutoMovieHumanoidBone> = new Set();
  for (const side of sides) {
    names.add(`${side}UpperLeg`);
    names.add(`${side}LowerLeg`);
    names.add(`${side}Foot`);
  }
  return { names, read: preparePoseBones(body, names) };
}

interface IAcceptedCorrection {
  kind: "accepted";
  prepared: IHumanPosturePreparationPrepared;
  anchor: IHumanFreeCurveFitAnchor;
}
