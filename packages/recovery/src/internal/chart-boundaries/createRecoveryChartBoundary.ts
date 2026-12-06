import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryChartBoundary,
} from "@automovie/interface";
import { fitRecoveryBezierPolyline } from "../polyline-fitting/fitRecoveryBezierPolyline";
import { isReversedRecoveryWord } from "./isReversedRecoveryWord";

/** Create a boundary owner for one fit policy in millimetres. */
export function createRecoveryChartBoundary(
  policy: IAutoMovieRecoveryChartBoundary.IPolicy,
): IAutoMovieRecoveryChartBoundary.IResult {
  type Value = {
    id: string;
    points: readonly Readonly<AutoMovieVector3Tuple>[];
    fit: IAutoMoviePolylineFit;
    parameters: number[];
    knots: number[];
  };
  interface IBoundaryTrieNode {
    readonly children: Map<string, IBoundaryTrieNode>;
    value?: Value;
  }
  const root: IBoundaryTrieNode = { children: new Map() };
  let registrySize: number = 0;
  function findBoundaryNode(
    canonical: readonly string[],
    create: boolean,
  ): IBoundaryTrieNode | undefined {
    let node: IBoundaryTrieNode = root;
    for (const part of canonical) {
      let next: IBoundaryTrieNode | undefined = node.children.get(part);
      if (next === undefined) {
        if (!create) return undefined;
        next = { children: new Map() };
        node.children.set(part, next);
      }
      node = next;
    }
    return node;
  }
  const corners: Map<string, IRecoveryChartBoundaryCornersEntry> = new Map();
  if (policy.cornerDegrees <= 0 || policy.cornerDegrees >= 180)
    throw new Error(
      "Boundary corner policy must lie strictly between zero and 180 degrees",
    );
  const get: IAutoMovieRecoveryChartBoundary.IResult["get"] = (
    word: readonly string[],
    pointsMm: readonly Readonly<AutoMovieVector3Tuple>[],
  ): IAutoMovieRecoveryChartBoundary.IFittedBoundary => {
    if (
      word.length !== pointsMm.length ||
      word.length < 2 ||
      word.some((id: string): boolean => !id)
    )
      throw new Error(
        "A complete private boundary word and physical observations are required",
      );
    const reversed: boolean = isReversedRecoveryWord(word);
    const canonicalWord: readonly string[] = reversed
      ? [...word].reverse()
      : word;
    const points: Readonly<AutoMovieVector3Tuple>[] = reversed
      ? [...pointsMm].reverse()
      : [...pointsMm];
    function registerCorner(i: number): string {
      const previous: IRecoveryChartBoundaryPrevious | undefined = corners.get(
        word[i]!,
      );
      if (
        previous &&
        previous.point.some(
          (x: number, k: number): boolean => x !== pointsMm[i]![k],
        )
      )
        throw new Error(
          "One private corner identity has conflicting physical observations",
        );
      const corner: IRecoveryChartBoundaryCorner = previous ?? {
        id: `corner.${corners.size}`,
        point: pointsMm[i]!,
      };
      corners.set(word[i]!, corner);
      return corner.id;
    }
    const cornerIds: [string, string] = [
      registerCorner(0),
      registerCorner(word.length - 1),
    ];
    let value: Value | undefined = findBoundaryNode(canonicalWord, false)?.value;
    if (
      value &&
      value.points.some(
        (point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
          point.some((x: number, k: number): boolean => x !== points[i]![k]),
      )
    )
      throw new Error(
        "One private boundary identity has conflicting physical observations",
      );
    if (!value) {
      const corners: number[] = [],
        accepted: IRecoveryChartBoundaryAcceptedItem[] = [];
      for (let i: number = 1; i + 1 < points.length; i++) {
        const a: number[] = points[i]!.map(
          (x: number, k: number): number => x - points[i - 1]![k]!,
        ),
          b: number[] = points[i + 1]!.map(
            (x: number, k: number): number => x - points[i]![k]!,
          );
        const denominator: number = Math.hypot(...a) * Math.hypot(...b);
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (denominator <= 0 || denominator === Infinity)
          throw new Error(
            "A private boundary observation edge is collapsed or unrepresentable",
          );
        const cosine: number =
          a.reduce(
            (sum: number, x: number, k: number): number => sum + x * b[k]!,
            0,
          ) / denominator;
        if (
          (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI >=
          policy.cornerDegrees
        )
          corners.push(i);
      }
      const id: string = `boundary.${registrySize}`,
        fit: IAutoMoviePolylineFit = fitRecoveryBezierPolyline(
          {
            name: id,
            pointsMm: points,
            closed: false,
            corners,
            toleranceMm: policy.toleranceMm,
            maxSpans: policy.maxSpans,
            parameterization: "chord",
          },
          (
            span: number,
            first: number,
            last: number,
            parameters: readonly number[],
          ): void => {
            accepted.push({ span, first, last, parameters });
          },
        );
      const total: number = fit.curve.phaseIntervals.reduce(
        (sum: number, width: number): number => sum + width,
        0,
      ),
        knots: number[] = [0];
      for (const width of fit.curve.phaseIntervals)
        knots.push(knots.at(-1)! + width / total);
      knots[knots.length - 1] = 1;
      const parameters: number[] = new Array(points.length).fill(NaN);
      for (const row of accepted)
        for (let i: number = row.first; i <= row.last; i++)
          parameters[i] =
            knots[row.span]! +
            (knots[row.span + 1]! - knots[row.span]!) *
              row.parameters[i - row.first]!;
      parameters[0] = 0;
      parameters[parameters.length - 1] = 1;
      if (
        parameters.some(
          (x: number, i: number): boolean => i > 0 && x <= parameters[i - 1]!,
        )
      )
        throw new Error(
          "The canonical boundary correspondence is not a strict normalized chart",
        );
      value = { id, points, fit, parameters, knots };
      findBoundaryNode(canonicalWord, true)!.value = value;
      ++registrySize;
    }
    const knots: number[] = reversed
      ? [...value.knots].reverse().map((x: number): number => 1 - x)
      : [...value.knots];
    const curve: IAutoMovieCubicBezierCurve64 = {
      ...value.fit.curve,
      phaseUnit: "normalized",
      phaseIntervals: knots
        .slice(1)
        .map((end: number, i: number): number => end - knots[i]!),
      spans: reversed
        ? [...value.fit.curve.spans]
            .reverse()
            .map(
              (
                span: AutoMovieCubicBezierControls3,
              ): AutoMovieCubicBezierControls3 => [
                span[3],
                span[2],
                span[1],
                span[0],
              ],
            )
        : value.fit.curve.spans,
    };
    const canonicalCurve: IAutoMovieCubicBezierCurve64 = {
      ...value.fit.curve,
      phaseUnit: "normalized",
      phaseIntervals: value.knots
        .slice(1)
        .map((end: number, i: number): number => end - value.knots[i]!),
    };
    return {
      id: value.id,
      reversed,
      corners: cornerIds,
      fit: { ...value.fit, curve },
      parameters: reversed
        ? [...value.parameters].reverse().map((x: number): number => 1 - x)
        : [...value.parameters],
      knots,
      canonicalCurve,
      canonicalKnots: [...value.knots],
    };
  };
  return { get, size: (): number => registrySize };
}

interface IRecoveryChartBoundaryCornersEntry {
  id: string;
  point: Readonly<AutoMovieVector3Tuple>;
}

interface IRecoveryChartBoundaryPrevious {
  id: string;
  point: Readonly<AutoMovieVector3Tuple>;
}

interface IRecoveryChartBoundaryCorner {
  id: string;
  point: Readonly<AutoMovieVector3Tuple>;
}

interface IRecoveryChartBoundaryAcceptedItem {
  span: number;
  first: number;
  last: number;
  parameters: readonly number[];
}
