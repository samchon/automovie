import { AutoMovieEngineBernsteinSubdivision64 } from "@automovie/engine";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryChartAssembly,
  IAutoMovieRecoveryChartLeafAssembly,
} from "@automovie/interface";

import { assembleRecoveryChartLeaf } from "./assembleRecoveryChartLeaf";

/**
 * Assemble fitted chart coefficients through the declared shared boundary
 * registry.
 */
export function assembleRecoveryChart(
  charts: IAutoMovieRecoveryChartAssembly.ICharts,
): IAutoMovieRecoveryChartAssembly.IResult {
  if (
    charts.length &&
    charts.every(
      (chart: (typeof charts)[number]): boolean =>
        chart.leafLayout !== undefined,
    )
  )
    return assembleRecoveryChartLeaf(
      charts.map(
        (
          chart: (typeof charts)[number],
        ): IAutoMovieRecoveryChartLeafAssembly.ICharts[number] => ({
          ...chart,
          leafLayout: chart.leafLayout!,
        }),
      ),
    );
  const controlsMm: Readonly<AutoMovieVector3Tuple>[] = [],
    patches: IRecoveryChartAssemblyPatch[] = [],
    diagnostics: string[] = [];
  const ids: Map<string, number> = new Map(),
    spans: Map<string, IRecoveryChartAssemblySpansEntry> = new Map(),
    boundaryUses: Map<string, number> = new Map(),
    endpoints: Map<string, Readonly<AutoMovieVector3Tuple>> = new Map();
  let maximumCanonicalRestrictionDifferenceMm: number = 0;
  function install(
    key: string,
    point: Readonly<AutoMovieVector3Tuple>,
  ): number {
    const existing: number | undefined = ids.get(key);
    if (existing !== undefined) {
      const old: Readonly<AutoMovieVector3Tuple> = controlsMm[existing]!;
      if (old.some((x: number, k: number): boolean => x !== point[k]))
        throw new Error(
          "One declared canonical coefficient has conflicting values",
        );
      return existing;
    }
    const id: number = controlsMm.length;
    controlsMm.push(point);
    ids.set(key, id);
    return id;
  }
  for (const chart of charts) {
    const nu: number = chart.partition.u.length - 1,
      nv: number = chart.partition.v.length - 1,
      stride: number = 3 * nu + 1,
      local: number[] = new Array<number>(chart.controlsMm.length).fill(-1);
    if (
      chart.boundaries.length !== 4 ||
      chart.controlsMm.length !== stride * (3 * nv + 1)
    )
      throw new Error(
        "A fitted tensor chart and four complete boundary authorities are required",
      );
    for (let side: number = 0; side < 4; side++) {
      const binding: (typeof chart.boundaries)[number] =
          chart.boundaries[side]!,
        knots: readonly number[] =
          side === 0 || side === 2 ? chart.partition.u : chart.partition.v,
        bindingKnots: readonly number[] = binding.knots,
        canonicalKnots: readonly number[] = binding.canonicalKnots;
      const ownKnotIndex: Map<number, number> = new Map();
      for (let i: number = 0; i < bindingKnots.length; ++i)
        if (!ownKnotIndex.has(bindingKnots[i]!))
          ownKnotIndex.set(bindingKnots[i]!, i);
      const canonicalKnotIndex: Map<number, number> = new Map();
      for (let i: number = 0; i < canonicalKnots.length; ++i)
        if (!canonicalKnotIndex.has(canonicalKnots[i]!))
          canonicalKnotIndex.set(canonicalKnots[i]!, i);
      function locateCanonicalSpan(parameter: number): number {
        if (parameter === 1) return canonicalKnots.length - 2;
        let low: number = 1;
        let high: number = canonicalKnots.length;
        while (low < high) {
          const mid: number = (low + high) >>> 1;
          if (parameter < canonicalKnots[mid]!) high = mid;
          else low = mid + 1;
        }
        return low - 1;
      }
      function canonicalParameter(value: number): number {
        const own: number | undefined = ownKnotIndex.get(value);
        return own === undefined
          ? binding.reversed
            ? 1 - value
            : value
          : canonicalKnots[
              binding.reversed ? bindingKnots.length - 1 - own : own
            ]!;
      }
      function endpoint(parameter: number): Readonly<AutoMovieVector3Tuple> {
        const key: string = `${binding.id}.at.${parameter}`,
          previous: Readonly<AutoMovieVector3Tuple> | undefined =
            endpoints.get(key);
        if (previous) return previous;
        const knot: number | undefined = canonicalKnotIndex.get(parameter),
          which: number = locateCanonicalSpan(parameter);
        const original: AutoMovieCubicBezierControls3 =
            binding.canonicalCurve.spans[which]!,
          localParameter: number =
            (parameter - canonicalKnots[which]!) /
            (canonicalKnots[which + 1]! - canonicalKnots[which]!);
        const point: Readonly<AutoMovieVector3Tuple> =
          knot !== undefined
            ? parameter === 1
              ? original[3]
              : original[0]
            : AutoMovieEngineBernsteinSubdivision64.split(
                original.map(
                  (
                    p: Readonly<AutoMovieVector3Tuple>,
                  ): [number, number, number] => [p[0], p[1], p[2]],
                ),
                localParameter,
              )[0][3]!;
        endpoints.set(key, point);
        return point;
      }
      boundaryUses.set(binding.id, (boundaryUses.get(binding.id) ?? 0) + 1);
      for (let interval: number = 0; interval + 1 < knots.length; interval++) {
        const a: number = canonicalParameter(
          knots[binding.reversed ? interval + 1 : interval]!,
        ),
          b: number = canonicalParameter(
            knots[binding.reversed ? interval : interval + 1]!,
          ),
          key: string = `${binding.id}:${a}:${b}`;
        let span: IRecoveryChartAssemblySpan | undefined = spans.get(key);
        if (!span) {
          const which: number = locateCanonicalSpan(a);
          const start: number = canonicalKnots[which]!,
            end: number = canonicalKnots[which + 1]!;
          if (a < start || b > end || b <= a)
            throw new Error(
              "A canonical boundary interval crosses an unregistered coefficient knot",
            );
          const restricted: AutoMovieVector3Tuple[] =
            AutoMovieEngineBernsteinSubdivision64.restrict(
              binding.canonicalCurve.spans[which]!.map(
                (
                  point: Readonly<AutoMovieVector3Tuple>,
                ): [number, number, number] => [point[0], point[1], point[2]],
              ),
              (a - start) / (end - start),
              (b - start) / (end - start),
            );

          // Restricting a cubic span keeps its four controls.
          const raw: AutoMovieCubicBezierControls3 = [
            restricted[0]!,
            restricted[1]!,
            restricted[2]!,
            restricted[3]!,
          ];
          const net: AutoMovieCubicBezierControls3 = [
            endpoint(a),
            raw[1],
            raw[2],
            endpoint(b),
          ];
          span = { net, uses: 0, boundary: binding.id };
          spans.set(key, span);
        }
        span.uses++;
        for (let k: number = 0; k < 4; k++) {
          const canonical: number = binding.reversed ? 3 - k : k,
            point: Readonly<AutoMovieVector3Tuple> = span.net[canonical]!,
            at: number =
              side === 0
                ? 3 * interval + k
                : side === 2
                  ? 3 * nv * stride + 3 * interval + k
                  : side === 1
                    ? (3 * interval + k) * stride + 3 * nu
                    : (3 * interval + k) * stride;
          const parameter: number = canonical === 0 ? a : b;
          const corner: string | undefined =
            k === 0 && interval === 0
              ? binding.corners[0]
              : k === 3 && interval + 2 === knots.length
                ? binding.corners[1]
                : undefined;
          const controlKey: string =
            corner ??
            (canonical === 0 || canonical === 3
              ? `${binding.id}.at.${parameter}`
              : `${key}.handle.${canonical}`);
          const old: Readonly<AutoMovieVector3Tuple> = chart.controlsMm[at]!;
          maximumCanonicalRestrictionDifferenceMm = Math.max(
            maximumCanonicalRestrictionDifferenceMm,
            Math.hypot(old[0] - point[0], old[1] - point[1], old[2] - point[2]),
          );
          local[at] = install(controlKey, point);
        }
      }
    }
    for (const patch of chart.patches)
      patches.push({
        id: patch.id,
        controlIds: patch.controlIds.map((id: number): number => {
          if (local[id]! < 0)
            local[id] = install(
              `${chart.name}.interior.${id}`,
              chart.controlsMm[id]!,
            );
          return local[id]!;
        }),
      });
  }
  let sharedBoundarySpans: number = 0;
  let unmatchedBoundarySpans: number = 0;
  for (const span of spans.values()) {
    if (span.uses > 1) ++sharedBoundarySpans;
    else if (span.uses === 1 && boundaryUses.get(span.boundary)! > 1)
      ++unmatchedBoundarySpans;
  }
  if (unmatchedBoundarySpans)
    diagnostics.push(
      `${unmatchedBoundarySpans} shared analytic boundary spans have unmatched tessellation partitions; coarse/fine edge samples remain unqualified`,
    );
  if (maximumCanonicalRestrictionDifferenceMm > 0)
    diagnostics.push(
      `Canonical boundary restriction changes fitted tensor boundary controls by at most ${maximumCanonicalRestrictionDifferenceMm} mm; add this binary64 estimate to reported observation residuals`,
    );
  return {
    controlsMm,
    patches,
    diagnostics,
    maximumCanonicalRestrictionDifferenceMm,
    sharedBoundarySpans,
    unmatchedBoundarySpans,
  };
}

interface IRecoveryChartAssemblyPatch {
  id: string;
  controlIds: number[];
}

interface IRecoveryChartAssemblySpansEntry {
  net: AutoMovieCubicBezierControls3;
  uses: number;
  boundary: string;
}

interface IRecoveryChartAssemblySpan {
  net: AutoMovieCubicBezierControls3;
  uses: number;
  boundary: string;
}
