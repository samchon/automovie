import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieBinary64Dyadic,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryDiskBoundaryPreparation,
  IAutoMovieRecoveryDiskChart,
} from "../contracts";

import { recoveryNorm } from "../least-squares/recoveryNorm";
/**
 * Choose a stable starting occurrence on an oriented private disk boundary
 * and measure its physical length exactly.
 */
export function prepareRecoveryDiskBoundary(
  input: IAutoMovieRecoveryDiskChart.IInput,
  fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
): IAutoMovieRecoveryDiskBoundaryPreparation.IResult {
  // How far the border turns within the surface: a half turn less the angles that
  // the triangles fill there. Folding the surface does not change it. In single
  // precision, equal corners stay equal whatever the order of the triangles.
  const filled: Map<number, number> = new Map(
    input.boundaryCycle.map((id: number): [number, number] => [id, 0]),
  );
  for (const triangle of input.triangles)
    for (let k: number = 0; k < 3; k++) {
      const before: number | undefined = filled.get(triangle[k]!);
      if (before === undefined) continue;
      const p: Readonly<AutoMovieVector3Tuple> = input.verticesMm[triangle[k]!]!,
        a: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
          input.verticesMm[triangle[(k + 1) % 3]!]!,
          p,
        ),
        b: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
          input.verticesMm[triangle[(k + 2) % 3]!]!,
          p,
        );
      filled.set(
        triangle[k]!,
        before +
          AutoMovieGeometryMath.atan2(
            AutoMovieGeometrySolidVector.norm(
              AutoMovieGeometrySolidVector.cross(a, b),
            ),
            AutoMovieGeometrySolidVector.dot(a, b),
          ),
      );
    }
  const turns: number[] = input.boundaryCycle.map((id: number): number =>
    Math.fround(180 - (filled.get(id)! * 180) / Math.PI),
  );
  const features: number[] = turns
    .map((turn: number, i: number): number =>
      turn >= input.cornerDegrees ? i : -1,
    )
    .filter((i: number): boolean => i >= 0);
  const candidates: number[] = features.length
    ? features
    : input.boundaryCycle.map((_: number, i: number): number => i);
  const words: string[] = input.boundaryCycle.map(
    (id: number): string => input.vertexKeys[id]!,
  );
  const alphabet: Map<string, number> = new Map(
    [...new Set(words)]
      .sort(AutoMovieGeometryText.compareCodeUnits)
      .map((key: string, i: number): [string, number] => [key, i]),
  );
  let ranks: number[] = words.map((key: string): number => alphabet.get(key)!);
  // Doubling ranks compares whole cyclic key words without choosing an ordinal.
  // Coherent boundary direction is part of the input; reversing a cut boundary
  // can choose a different occurrence of a repeated physical anchor key.
  for (let span: number = 1; span < words.length; span *= 2) {
    function compare(a: number, b: number): number {
      return (
        ranks[a]! - ranks[b]! ||
        ranks[(a + span) % words.length]! - ranks[(b + span) % words.length]!
      );
    }
    const order: number[] = words
        .map((_: string, i: number): number => i)
        .sort(compare),
      next: number[] = new Array(words.length);
    let rank: number = 0;
    next[order[0]!] = rank;
    for (let i: number = 1; i < order.length; i++) {
      if (compare(order[i - 1]!, order[i]!) !== 0) rank++;
      next[order[i]!] = rank;
    }
    ranks = next;
  }
  let anchor: number = candidates[0]!;
  for (const i of candidates) {
    const greaterTurn: boolean =
        features.length > 0 && turns[i]! > turns[anchor]!,
      tiedTurn: boolean = !features.length || turns[i] === turns[anchor];
    if (greaterTurn || (tiedTurn && ranks[i]! < ranks[anchor]!)) anchor = i;
  }
  if (
    candidates.some(
      (i: number): boolean =>
        i !== anchor &&
        (!features.length || turns[i] === turns[anchor]) &&
        ranks[i] === ranks[anchor],
    )
  )
    fail(
      "the physical boundary key-word cannot distinguish tied anchor occurrences",
      "ambiguous",
    );
  const cycle: number[] = input.boundaryCycle.map(
    (_: number, i: number): number =>
      input.boundaryCycle[(anchor + i) % input.boundaryCycle.length]!,
  );
  const lengths: number[] = cycle.map((id: number, i: number): number =>
    recoveryNorm(
      input.verticesMm[id]!.map(
        (x: number, k: number): number =>
          input.verticesMm[cycle[(i + 1) % cycle.length]!]![k]! - x,
      ),
    ),
  );
  if (lengths.some((length: number): boolean => length <= 0))
    fail(
      "a physical boundary edge is collapsed or unrepresentable",
      "collapsed",
    );
  // Exact dyadic addition keeps the side lengths and canonical edge fractions
  // independent of floating-point summation order and source-array numbering.
  // Edge lengths are nonnegative, so the shared signed decoder's significands
  // are the unsigned ones.
  const parts: IAutoMovieBinary64Dyadic[] = lengths.map(
    (length: number): IAutoMovieBinary64Dyadic =>
      AutoMovieGeometryMath.decomposeFiniteBinary64(length),
  ),
    exponent: number = parts.reduce(
      (minimum: number, part: IAutoMovieBinary64Dyadic): number =>
        Math.min(minimum, part.exponent),
      Infinity,
    );
  const units: bigint[] = parts.map(
      (part: IAutoMovieBinary64Dyadic): bigint =>
        part.significand << BigInt(part.exponent - exponent),
    ),
    total: bigint = units.reduce(
      (sum: bigint, value: bigint): bigint => sum + value,
      0n,
    );
  function scaled(value: bigint): IPrepareRecoveryDiskBoundaryScaledResult {
    const shift: number = Math.max(0, value.toString(2).length - 53);
    return { mantissa: Number(value >> BigInt(shift)), shift };
  }
  const perimeterParts: IPrepareRecoveryDiskBoundaryScaledResult =
      scaled(total),
    perimeterMm: number =
      perimeterParts.mantissa *
        AutoMovieGeometryMath.pow(2, exponent + perimeterParts.shift);
  if (perimeterMm <= 0)
    fail("physical boundary perimeter is unrepresentable", "collapsed");
  return {
    turns,
    features,
    anchor,
    cycle,
    units,
    total,
    scaled,
    perimeterMm,
  };
}

interface IPrepareRecoveryDiskBoundaryScaledResult {
  mantissa: number;
  shift: number;
}
