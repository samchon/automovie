import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionHydrodynamics,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolveHydrodynamicForce,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Prepare segment forces, buoyant trim and longitudinal stroke travel. */
export namespace HumanWater {
  /** Bind segment geometry and the fins before reading a pose and velocity. */
  export function prepareSum(
    body: IAutoMovieMotionHumanBody,
    water: IAutoMovieMotionHumanWater,
  ): (
    bones: IAutoMovieResolvedBones,
    velocity: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanWater.ISum {
    const segments: readonly ISegment[] = prepareSegments(body, water);
    const volume: number = segments.reduce(
      (sum: number, segment: ISegment): number => sum + segment.volume,
      0,
    );
    const finDrag: ReturnType<typeof prepareFinDrag> = prepareFinDrag(water);
    return (
      bones: IAutoMovieResolvedBones,
      velocity: IAutoMovieVector3,
    ): IAutoMovieMotionHumanWater.ISum => {
      let lift: number = 0;
      let drag: IAutoMovieVector3 = { ...ZERO };
      let submerged: number = 0;
      for (const segment of segments) {
        const force: IAutoMovieResolveHydrodynamicForce.IForce =
          segment.resolve({ centre: segment.centreAt(bones), velocity });
        lift += force.buoyancy.y;
        drag = AutoMovieEngineVector3.add(drag, force.drag);
        submerged += force.submerged;
      }
      return {
        buoyancy: { x: 0, y: lift, z: 0 },
        drag: AutoMovieEngineVector3.add(drag, finDrag(bones, velocity)),
        submerged,
        volume,
      };
    };
  }

  /** Bind the body and read the highest still placement that supports it. */
  export function prepareFloat(
    body: IAutoMovieMotionHumanBody,
    water: IAutoMovieMotionHumanWater,
  ): (bones: IAutoMovieResolvedBones) => number | null {
    const weight: number = body.profile.mass * AutoMovieEngineGravity.STANDARD;
    const { surface, density } = water;
    const segments: readonly ISegment[] = prepareSegments(body, {
      surface: 0,
      density,
    });
    // The side of an equal-volume cube bounds the equivalent sphere's radius.
    // JoltPhysics 7f019b7, SphereShape::GetSubmergedVolume.
    const reaches: readonly number[] = segments.map(
      (segment: ISegment): number => Math.cbrt(segment.volume),
    );
    return (bones: IAutoMovieResolvedBones): number | null => {
      const heights: readonly number[] = segments.map(
        (segment: ISegment): number => segment.centreAt(bones).y - surface,
      );
      let low: number = Infinity;
      let high: number = -Infinity;
      for (const [i, height] of heights.entries()) {
        const reach: number = reaches[i]!;
        low = Math.min(low, -height - reach);
        high = Math.max(high, -height + reach);
      }
      const supportsWeight: (offset: number) => boolean = (
        offset: number,
      ): boolean => {
        let lift: number = 0;
        for (const [i, segment] of segments.entries())
          lift += segment.resolve({
            centre: { x: 0, y: heights[i]! + offset, z: 0 },
            velocity: ZERO,
          }).buoyancy.y;
        return lift >= weight;
      };
      if (!supportsWeight(low)) return null;
      return AutoMovieEngineMath.bracketedBisection(
        supportsWeight,
        low,
        high,
        1e-6,
        "lower",
      );
    };
  }

  /**
   * Integrate heading travel over the prescribed stroke in local seconds.
   *
   * Sample each segment's position and immersed drag on the stroke's 120
   * intervals. Difference the positions at internal knots and hold zero
   * prescribed velocity at either end. Interpolate both quantities during
   * integration. Nakashima et al. (2007) §2 uses prescribed segment motion and
   * segment fluid loads. This solve keeps only the heading component of drag.
   *
   * @see https://doi.org/10.1299/jfst.2.56
   */
  export function prepareStroke(
    body: IAutoMovieMotionHumanBody,
    water: IAutoMovieMotionHumanWater,
  ): (
    stroke: IAutoMovieMotionHumanWater.IStroke,
  ) => IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const segments: readonly ISegment[] = prepareSegments(body, water);
    const inverseMass: number = 1 / body.profile.mass;
    return ({
      duration,
      direction,
      bonesAt,
    }: IAutoMovieMotionHumanWater.IStroke): IAutoMovieIntegrateMotionTrajectory.ITrajectory => {
      AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
      const step: number = duration / STROKE_INTERVALS;
      const times: readonly number[] = Array.from(
        { length: STROKE_INTERVALS + 1 },
        (_value: unknown, i: number): number =>
          i === STROKE_INTERVALS ? duration : i * step,
      );
      const centres: readonly (readonly IAutoMovieVector3[])[] = times.map(
        (time: number): readonly IAutoMovieVector3[] => {
          const bones: IAutoMovieResolvedBones = bonesAt(time);
          return segments.map(
            (segment: ISegment): IAutoMovieVector3 => segment.centreAt(bones),
          );
        },
      );
      const knots: readonly (readonly IStrokeKnot[])[] = centres.map(
        (
          positions: readonly IAutoMovieVector3[],
          k: number,
        ): readonly IStrokeKnot[] => {
          const first: readonly IAutoMovieVector3[] | undefined =
            centres[k - 1];
          const last: readonly IAutoMovieVector3[] | undefined = centres[k + 1];
          const inverseSpan: number =
            first === undefined || last === undefined
              ? 0
              : 1 / (times[k + 1]! - times[k - 1]!);
          return positions.map(
            (centre: IAutoMovieVector3, i: number): IStrokeKnot => ({
              velocity:
                first === undefined || last === undefined
                  ? ZERO
                  : AutoMovieEngineVector3.scale(
                      AutoMovieEngineVector3.subtract(last[i]!, first[i]!),
                      inverseSpan,
                    ),
              resistance:
                -AutoMovieEngineVector3.dot(
                  segments[i]!.resolve({ centre, velocity: direction }).drag,
                  direction,
                ) * inverseMass,
            }),
          );
        },
      );
      const readRate: IAutoMovieIntegrateMotionTrajectory.IProps["f"] =
        prepareStrokeRate(times, knots, direction);
      return AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        x0: [0, 0],
        start: 0,
        end: duration,
        h: step,
        f: readRate,
      });
    };
  }
}

/** A segment placed from one canonical bone slot. */
interface ISegment {
  volume: number;
  centreAt: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;
  resolve: ReturnType<typeof AutoMovieEngineMotionHydrodynamics.prepareResolve>;
}

/** Bind each authored bone and its water geometry once. */
function prepareSegments(
  body: IAutoMovieMotionHumanBody,
  water: IAutoMovieMotionHumanWater,
): readonly ISegment[] {
  const segments: ISegment[] = [];
  const { surface, density } = water;
  for (const [i, segment] of body.profile.segments.entries()) {
    const volume: number = AutoMovieEngineMotionHydrodynamics.volume(segment);
    if (volume <= 0) continue;
    const { bone, point } = body.massModel.segments[i]!;
    const slot: number = AutoMovieEngineBoneIndex[bone];
    segments.push({
      volume,
      centreAt: (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
        const posed: IAutoMovieResolvedBone = bones[slot]!;
        return AutoMovieEngineVector3.add(
          posed.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(posed.worldRotation, point),
        );
      },
      resolve: AutoMovieEngineMotionHydrodynamics.prepareResolve({
        volume,
        surface,
        density,
      }),
    });
  }
  return segments;
}

/** Bind the force coefficient of a plate along the sole. */
function prepareFinDrag(
  water: IAutoMovieMotionHumanWater,
): (
  bones: IAutoMovieResolvedBones,
  velocity: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const {
    surface,
    density = AutoMovieEngineMotionHydrodynamics.WATER,
    fins = 0,
  } = water;
  if (fins <= 0) return (): IAutoMovieVector3 => ({ ...ZERO });
  // Hoerner, Fluid-Dynamic Drag (1965), a flat plate normal to the flow.
  const resistance: number = -0.5 * density * 1.17 * fins;
  return (
    bones: IAutoMovieResolvedBones,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    let drag: IAutoMovieVector3 = { ...ZERO };
    for (const slot of FEET) {
      const foot: IAutoMovieResolvedBone | undefined = bones[slot];
      if (foot === undefined || foot.worldPosition.y > surface) continue;
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        foot.worldRotation,
        SOLE_NORMAL,
      );
      const across: number = AutoMovieEngineVector3.dot(velocity, normal);
      drag = AutoMovieEngineVector3.add(
        drag,
        AutoMovieEngineVector3.scale(
          normal,
          resistance * Math.abs(across) * across,
        ),
      );
    }
    return drag;
  };
}

/** Prescribed velocity and quadratic resistance per unit body mass at a knot. */
interface IStrokeKnot {
  velocity: IAutoMovieVector3;
  resistance: number;
}

/** Coefficients for a segment's prescribed velocity and drag on one span. */
interface IStrokeSpan {
  first: IStrokeKnot;
  delta: IStrokeKnot;
}

/** Bind the fixed drag and velocity endpoints before reading the trajectory rate. */
function prepareStrokeRate(
  times: readonly number[],
  knots: readonly (readonly IStrokeKnot[])[],
  direction: IAutoMovieVector3,
): IAutoMovieIntegrateMotionTrajectory.IProps["f"] {
  const spans: readonly (readonly IStrokeSpan[])[] = knots
    .slice(0, -1)
    .map((first: readonly IStrokeKnot[], k: number): readonly IStrokeSpan[] =>
      first.map((knot: IStrokeKnot, i: number): IStrokeSpan => {
        const next: IStrokeKnot = knots[k + 1]![i]!;
        return {
          first: knot,
          delta: {
            velocity: AutoMovieEngineVector3.subtract(
              next.velocity,
              knot.velocity,
            ),
            resistance: next.resistance - knot.resistance,
          },
        };
      }),
    );
  const inverseSpans: readonly number[] = times
    .slice(0, -1)
    .map((time: number, k: number): number => 1 / (times[k + 1]! - time));
  const locate: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      (k: number): number => times[k]!,
      "next",
    );
  return (
    t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const k: number = locate(t);
    const u: number = (t - times[k]!) * inverseSpans[k]!;
    const speed: number = x[1]!;
    const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      direction,
      speed,
    );
    let acceleration: number = 0;
    for (const { first, delta } of spans[k]!) {
      const relative: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        travel,
        AutoMovieEngineVector3.add(
          first.velocity,
          AutoMovieEngineVector3.scale(delta.velocity, u),
        ),
      );
      acceleration -=
        (first.resistance + delta.resistance * u) *
        AutoMovieEngineVector3.length(relative) *
        AutoMovieEngineVector3.dot(relative, direction);
    }
    return { dx: [speed, acceleration] };
  };
}

const STROKE_INTERVALS: number = 120;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const SOLE_NORMAL: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FEET: readonly number[] = [
  AutoMovieEngineBoneIndex.leftFoot,
  AutoMovieEngineBoneIndex.rightFoot,
];
