import {
  AutoMovieGeometryMath,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  AutoMovieRecoveryRefusalCode,
  AutoMovieVector3Tuple,
  IAutoMovieBinary64Dyadic,
  IAutoMovieRecoveryDiskBoundaryPreparation,
  IAutoMovieRecoveryDiskChart,
} from "@automovie/interface";

/**
 * Choose a stable starting occurrence on an oriented private disk boundary
 * and measure its four physical perimeter quarters.
 */
export function prepareRecoveryDiskBoundary(
  input: IAutoMovieRecoveryDiskChart.IInput,
  fail: (reason: string, code: AutoMovieRecoveryRefusalCode) => never,
): IAutoMovieRecoveryDiskBoundaryPreparation.IResult {
  const turns: number[] = input.boundaryCycle.map(
    (id: number, i: number): number => {
      const previous: Readonly<AutoMovieVector3Tuple> =
          input.verticesMm[
            input.boundaryCycle[
              (i + input.boundaryCycle.length - 1) % input.boundaryCycle.length
            ]!
          ]!,
        p: Readonly<AutoMovieVector3Tuple> = input.verticesMm[id]!,
        next: Readonly<AutoMovieVector3Tuple> =
          input.verticesMm[
            input.boundaryCycle[(i + 1) % input.boundaryCycle.length]!
          ]!;
      const a: number[] = p.map(
          (x: number, k: number): number => x - previous[k]!,
        ),
        b: number[] = next.map((x: number, k: number): number => x - p[k]!);
      const la: number = Math.hypot(...a),
        lb: number = Math.hypot(...b);
      if (la <= 0 || lb <= 0)
        fail(
          "a physical boundary edge is collapsed or unrepresentable",
          "collapsed",
        );
      for (let k: number = 0; k < 3; k++) {
        a[k] = a[k]! / la;
        b[k] = b[k]! / lb;
      }
      const cross: number = Math.hypot(
        a[1]! * b[2]! - a[2]! * b[1]!,
        a[2]! * b[0]! - a[0]! * b[2]!,
        a[0]! * b[1]! - a[1]! * b[0]!,
      );
      return (
        (Math.atan2(
          cross,
          a.reduce(
            (sum: number, x: number, k: number): number => sum + x * b[k]!,
            0,
          ),
        ) *
          180) /
        Math.PI
      );
    },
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
    Math.hypot(
      ...input.verticesMm[id]!.map(
        (x: number, k: number): number =>
          input.verticesMm[cycle[(i + 1) % cycle.length]!]![k]! - x,
      ),
    ),
  );
  // Exact dyadic addition keeps the quarter targets and canonical edge fractions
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
      perimeterParts.mantissa * 2 ** (exponent + perimeterParts.shift),
    quarterMm: number = perimeterMm / 4;
  if (perimeterMm <= 0 || quarterMm <= 0)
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
    quarterMm,
  };
}

interface IPrepareRecoveryDiskBoundaryScaledResult {
  mantissa: number;
  shift: number;
}
