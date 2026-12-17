import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareRelateHumanRotation } from "../action-preparation/prepareRelateHumanRotation";
import type { IHumanKeyReader } from "./IHumanKeyReader";
import type { IHumanKeyTrack } from "./IHumanKeyTrack";
import { encodeHumanPolynomial } from "./encodeHumanPolynomial";
import { polynomialThroughReads } from "./polynomialThroughReads";
import type { IKey } from "./prepare-human-curve/IKey";
import type { ISegment } from "./prepare-human-curve/ISegment";
import { prepareHumanKeyReader } from "./prepareHumanKeyReader";

/**
 * Prepare one channel's stop, pass and velocity keys as polynomial segments.
 *
 * Engine key rules determine tangents. A mixed-degree result pads shorter
 * segments to the highest degree, rotation segments use a relative rotation
 * vector, and a single held key has degree zero.
 *
 * @param channel The scalar, vector or rotation keys.
 * @param rootStops Allow the closed-form encoding for absolute root stops.
 * @param read The admitted reader for authored keys, otherwise bind generated keys here.
 */
export function prepareHumanCurve(
  channel: IHumanKeyTrack,
  rootStops: boolean = false,
  read: IHumanKeyReader = generatedReader(channel),
): IAutoMovieMotionHumanPreparedCurve {
  const keys: readonly IKey[] = channel.keys;
  const times: number[] = keys.map(({ time }: IKey): number => time);
  const width: 1 | 3 | 4 =
    channel.type === "scalar" ? 1 : channel.type === "vector" ? 3 : 4;
  if (width !== 4 && read.rate !== undefined) {
    const curve: IAutoMovieMotionHumanPreparedCurve | null = encodeHumanPolynomial(
      times,
      keys,
      width,
      read.at,
      read.rate,
      rootStops,
    );
    if (curve === null)
      throw new Error(`Unrepresentable generated ${channel.type} polynomial`);
    return curve;
  }
  const values: number = width === 4 ? 3 : width;
  const segments: readonly ISegment[] =
    keys.length === 1
      ? [{ start: keys[0]!.time, span: 0, degree: 0 }]
      : keys.slice(1).map(
          (next: IKey, i: number): ISegment => ({
            start: keys[i]!.time,
            span: next.time - keys[i]!.time,
            degree: keys[i]!.type === "stop" && next.type === "stop" ? 5 : 3,
          }),
        );
  const degree: 0 | 3 | 5 =
    keys.length === 1
      ? 0
      : segments.some((segment: ISegment): boolean => segment.degree === 5)
        ? 5
        : 3;
  const origins: number[] = [];
  const coefficients: number[] = [];
  for (const { start, span, degree: own } of segments) {
    const origin: readonly number[] = read.at(start);
    if (width === 4) origins.push(...origin);
    const relate: (value: readonly number[]) => readonly number[] =
      width === 4
        ? prepareRelateHumanRotation(origin)
        : (value: readonly number[]): readonly number[] => value;
    const reads: (readonly number[])[] = [relate(origin)];
    for (let x: number = 1; x <= own; ++x)
      reads.push(relate(read.at(start + (x * span) / own)));
    for (let v: number = 0; v < values; ++v) {
      const component: number = v;
      const polynomial: number[] = polynomialThroughReads(
        reads.map((value: readonly number[]): number => value[component]!),
        span,
      );
      for (let p: number = 0; p <= degree; ++p)
        coefficients.push(polynomial[p] ?? 0);
    }
  }
  return {
    times,
    width,
    degree,
    coefficients,
    ...(width === 4 ? { origins } : {}),
  };
}

/** Authored channels supply their admitted reader. Internally generated keys
 * must already be a valid channel on the law's own clock. */
function generatedReader(channel: IHumanKeyTrack): IHumanKeyReader {
  const prepared: ReturnType<typeof prepareHumanKeyReader> = prepareHumanKeyReader(
    channel,
  );
  if (!prepared.success)
    throw new Error(`Invalid generated ${channel.type} curve: ${prepared.errors[0]!.reason}`);
  return prepared.value;
}
