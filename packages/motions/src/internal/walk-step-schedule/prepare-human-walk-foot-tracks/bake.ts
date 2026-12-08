import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { prepareRelateHumanRotation } from "../../action-preparation/prepareRelateHumanRotation";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanAdaptiveKnots } from "../../posture-curves/prepareHumanAdaptiveKnots";
import { polynomialThroughReads } from "../../prepared-tracks/polynomialThroughReads";
import { type IWalkFootEnd } from "../../walk-foot-contacts/IWalkFootEnd";
import type { IHumanWalkFootTracks } from "../IHumanWalkFootTracks";
import type { IWalkFootSpan } from "./IWalkFootSpan";
import { ZERO_TAIL } from "./ZERO_TAIL";
import { quaternion } from "./quaternion";

/**
 * Fit the shared ankle, attitude and toe path at preparation only, using the
 * existing AutoKnots trajectory (Vitenti et al. 2024). A flat hold is one
 * constant piece. Scaling radians to metres gives all lanes the same error
 * budget at the sole. Playback still reads native polynomial tracks.
 */
export function bake(
  spans: readonly IWalkFootSpan[],
  start: number,
  lever: number,
): Pick<IHumanWalkFootTracks, "position" | "rotation" | "angles"> {
  const toeLever: number = (lever * Math.PI) / 180;
  const times: number[] = [start];
  const position: number[] = [];
  const rotation: number[] = [];
  const angles: number[] = [];
  const origins: number[] = [];
  for (const span of spans) {
    const first: IWalkFootEnd = span.hold ?? span.read!(0);
    const origin: IAutoMovieQuaternion = first.rotation;
    const relative: ReturnType<typeof prepareRelateHumanRotation> =
      prepareRelateHumanRotation(quaternion(origin));
    const duration: number = span.end - span.start;
    const knots: ReturnType<typeof prepareHumanAdaptiveKnots> | undefined =
      span.read === undefined ? undefined : prepareHumanAdaptiveKnots({
        start: 0,
        end: 1,
        finest: Math.min(0.2, HUMAN_ARM_TRAJECTORY_STEP / duration),
        tolerance: { kind: "absolute", absolute: AutoMovieEngineFilmTolerance.REFINEMENT },
        evaluate: (u: number): readonly number[] => {
          const { ankle, rotation, toes }: IWalkFootEnd =
            u === 0 ? first : span.read!(u);
          const v: readonly number[] = relative(quaternion(rotation));
          return [
            ankle.x, ankle.y, ankle.z,
            v[0]! * lever, v[1]! * lever, v[2]! * lever, toes * toeLever,
          ];
        },
      });
    const breaks: readonly number[] = knots?.times ?? [0, 1];
    for (let i: number = 1; i < breaks.length; ++i) {
      const a: number = breaks[i - 1]!;
      const b: number = breaks[i]!;
      const end: number = start + (b === 1 ? span.end : span.start + b * duration);
      const length: number = end - times.at(-1)!;
      times.push(end);
      if (knots === undefined) {
        origins.push(...quaternion(origin));
        position.push(
          first.ankle.x,
          ...ZERO_TAIL,
          first.ankle.y,
          ...ZERO_TAIL,
          first.ankle.z,
          ...ZERO_TAIL,
        );
        rotation.push(0, ...ZERO_TAIL, 0, ...ZERO_TAIL, 0, ...ZERO_TAIL);
        angles.push(first.toes, ...ZERO_TAIL, 0, ...ZERO_TAIL, 0, ...ZERO_TAIL);
        continue;
      }
      const reads: readonly (readonly number[])[] = Array.from(
        { length: 6 },
        (_: unknown, j: number): readonly number[] =>
          j === 0
            ? knots.values[i - 1]!
            : j === 5
              ? knots.values[i]!
              : knots.trajectory.position(a + ((b - a) * j) / 5),
      );
      function at(value: readonly number[]): readonly number[] {
        return quaternion(
          AutoMovieEngineQuaternion.multiply(
            origin,
            AutoMovieEnginePhysicalRotationVector.exp({
              x: value[3]! / lever,
              y: value[4]! / lever,
              z: value[5]! / lever,
            }),
          ),
        );
      }
      const rotated: (value: readonly number[]) => readonly number[] =
        prepareRelateHumanRotation(at(reads[0]!));
      origins.push(...at(reads[0]!));
      const vectors: readonly (readonly number[])[] = reads.map(
        (read: readonly number[]): readonly number[] => rotated(at(read)),
      );
      for (const axis of [0, 1, 2])
        position.push(...polynomialThroughReads(reads.map((r) => r[axis]!), length));
      for (const axis of [0, 1, 2])
        rotation.push(...polynomialThroughReads(vectors.map((r) => r[axis]!), length));
      angles.push(
        ...polynomialThroughReads(reads.map((r) => r[6]! / toeLever), length),
        0,
        ...ZERO_TAIL,
        0,
        ...ZERO_TAIL,
      );
    }
  }
  return {
    position: { times, width: 3, degree: 5, coefficients: position },
    rotation: { times, width: 4, degree: 5, coefficients: rotation, origins },
    angles: { times, width: 3, degree: 5, coefficients: angles },
  };
}
