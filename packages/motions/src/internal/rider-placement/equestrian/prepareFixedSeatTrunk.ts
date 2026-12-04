import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_SHOULDERS } from "../../../posture/internal/HUMAN_BONES_SHOULDERS";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import { prepareFixedSeatHarmonicBest } from "./fixedSeatHarmonic";
import { prepareFixedSeatHarmonic } from "./prepareFixedSeatHarmonic";

/*
 * Prepare the asymmetric upper-body articulation for two fixed working sites.
 * Both shoulders and the torso move within the rig's independent clinical
 * intervals. The caller owns the pelvis and both foot goals, and admits the
 * resulting arm configuration with the ordinary contact and collision criteria.
 * The body fixes the articulated axes, each axis's harmonic readers and the
 * shoulders' ancestors; the posture fixes the entry rows and the root; the
 * sites fix the fit.
 */
export function prepareFixedSeatTrunk(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (sites: Points) => readonly Joints[] {
  const variables: IVariable[] = [];
  const twists: IVariable[] = [];
  for (const bone of TRUNK) {
    const limit: OptionalLimit =
      body.bones[AutoMovieEngineBoneIndex[bone]]?.constraint ??
      AutoMovieEngineDefaultHumanoidRom[bone];
    if (
      !limit ||
      limit.swingTwist ||
      (limit.swingDeg !== undefined && limit.swingDeg !== null)
    )
      return (): (() => readonly Joints[]) => (): readonly Joints[] => [];
    for (let index: number = 0; index < AXES.length; ++index) {
      const axis: Axis = AXES[index]!;
      const range: OptionalRange = limit[axis];
      if (!range || range.max - range.min <= AutoMovieEngineRomTolerance)
        continue;
      if (range.max - range.min >= 360)
        return (): (() => readonly Joints[]) => (): readonly Joints[] => [];
      const half: number = ((range.max - range.min) * RAD) / 2;
      const variable: IVariable = {
        bone,
        range,
        middle: (range.min + range.max) / 2,
        turn: prepareTurn(bone, index),
        read: (joints: Joints): number => (joints[bone] ?? ZERO)[index]!,
        harmonic: prepareFixedSeatHarmonic(half),
        best: prepareFixedSeatHarmonicBest(half),
      };
      variables.push(variable);
      if ((bone === "spine" || bone === "chest") && axis === "twist")
        twists.push(variable);
    }
  }
  if (!variables.length)
    return (): (() => readonly Joints[]) => (): readonly Joints[] => [];
  // Shoulder origins read only their direct ancestors. Finger, wrist and leg
  // records never enter this planning workspace; all remain on the raw action.
  const ancestors: AutoMovieHumanoidBone[] = [];
  for (const shoulder of HUMAN_BONES_SHOULDERS) {
    let ancestor: AutoMovieHumanoidBone | null | undefined =
      body.bones[AutoMovieEngineBoneIndex[shoulder]]?.parent;
    while (ancestor) {
      ancestors.push(ancestor);
      ancestor = body.bones[AutoMovieEngineBoneIndex[ancestor]]?.parent;
    }
  }
  const read: IAutoMovieSkeletonPoseResolution.ITupleReader =
    body.poseResolution.prepareTuples(HUMAN_BONES_SHOULDERS);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): ((sites: Points) => readonly Joints[]) => {
    const entry: Joints = {};
    for (const ancestor of ancestors) {
      const row: Angles | undefined = posture.joints[ancestor];
      if (row !== undefined) entry[ancestor] = row;
    }
    const root: IAutoMoviePose = resolve({
      ...posture,
      limbs: {},
      joints: {},
    }).pose;
    return (sites: Points): readonly Joints[] => {
      function squared(joints: Joints): Pair {
        const bones: IAutoMovieResolvedBones = read(joints)(root);
        const left: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
          sites.left,
        );
        const right: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
          sites.right,
        );
        return [
          AutoMovieEngineVector3.dot(left, left),
          AutoMovieEngineVector3.dot(right, right),
        ];
      }
      const candidates: ICandidate[] = [];
      for (const initial of ["min", "entry", "max"] as const) {
        const joints: Joints = { ...entry };
        if (initial !== "entry")
          for (const variable of twists)
            variable.turn(joints, variable.range[initial]);
        let score: number = maximum(squared(joints));
        for (;;) {
          const previous: number = score;
          let moved: number = 0;
          for (const variable of variables) {
            const { min, max }: IAutoMovieAngleRange = variable.range;
            const before: number = variable.read(joints);
            variable.turn(joints, min);
            const low: Pair = squared(joints);
            variable.turn(joints, variable.middle);
            const centre: Pair = squared(joints);
            variable.turn(joints, max);
            const high: Pair = squared(joints);
            const angle: number =
              variable.middle +
              variable.best(
                variable.harmonic(low[0], centre[0], high[0]),
                variable.harmonic(low[1], centre[1], high[1]),
                (before - variable.middle) * RAD,
              ) /
                RAD;
            moved = Math.max(moved, Math.abs(angle - before));
            variable.turn(joints, angle);
          }
          score = maximum(squared(joints));
          if (score >= previous || moved <= AutoMovieEngineRomTolerance) break;
        }
        candidates.push({ joints, squared: score });
      }
      return candidates
        .sort((a: ICandidate, b: ICandidate): number => a.squared - b.squared)
        .map((candidate: ICandidate): Joints => candidate.joints);
    };
  };
}
type Joints = IAutoMovieMotionHumanPosture["joints"];
type Angles = readonly [number, number, number];
type Pair = readonly [number, number];
type Points = Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>;
type OptionalRange = IAutoMovieAngleRange | null | undefined;
type OptionalLimit = IAutoMovieJointConstraint | undefined;
/*
 * A stationary upper body and the distance used to rank it for actual
 * admission.
 */
interface ICandidate {
  joints: Joints;
  squared: number;
}
type Axis = "flexion" | "abduction" | "twist";

type Trunk = "spine" | "chest" | "leftShoulder" | "rightShoulder";

/*
 * One clinical axis of an ancestor of either requested shoulder: its range,
 * the middle of its range, the writer and reader of its coordinate, and the
 * harmonic readers of its half width.
 */
interface IVariable {
  bone: Trunk;
  range: IAutoMovieAngleRange;
  middle: number;
  turn: (joints: Joints, degrees: number) => void;
  read: (joints: Joints) => number;
  harmonic: ReturnType<typeof prepareFixedSeatHarmonic>;
  best: ReturnType<typeof prepareFixedSeatHarmonicBest>;
}
const RAD: number = Math.PI / 180;
const ZERO: Angles = [0, 0, 0];
const TRUNK: readonly Trunk[] = [
  "spine",
  "chest",
  "leftShoulder",
  "rightShoulder",
];

const AXES: readonly Axis[] = ["flexion", "abduction", "twist"];

/*
 * The greater of the two shoulder-to-site distances squared.
 */
function maximum(reading: Pair): number {
  return Math.max(reading[0], reading[1]);
}

/*
 * Prepare the setting of one coordinate without changing the caller's tuple.
 */
function prepareTurn(
  bone: Trunk,
  index: number,
): (joints: Joints, degrees: number) => void {
  return (joints: Joints, degrees: number): void => {
    const row: [number, number, number] = [...(joints[bone] ?? ZERO)];
    row[index] = degrees;
    joints[bone] = row;
  };
}
