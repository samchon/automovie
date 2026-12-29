import { AutoMovieGeometryBernsteinSubdivision64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartLeafControls,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { RecoveryTensorSide } from "../tensor-sides/RecoveryTensorSide";

/**
 * Prepare fixed outer-collar coefficients from the declared fitted boundary
 * cubics.
 */
export function prepareRecoveryChartLeafBoundary(
  input: IAutoMovieRecoveryChartLeafFit.IInput,
  registry: IAutoMovieRecoveryChartLeafControls.IResult,
): IAutoMovieResult<(Readonly<AutoMovieVector3Tuple> | null)[], IAutoMovieRecoveryError.IAdmission, null> {
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "An outer collar whose coefficient authorities agree at shared edges and corners.",
      reason,
      "Use consistent boundary coefficients and partition knots at their original authorities.",
    );
  }
  const controls: (Readonly<AutoMovieVector3Tuple> | null)[] = new Array(
      registry.controls,
    ).fill(null),
    endpoints: Map<string, Readonly<AutoMovieVector3Tuple>> = new Map();
  // Reuse per-side span lookup cursor and prepared span control nets across edges.
  const sideCursors: number[] = [0, 0, 0, 0];
  const spanNets: Map<number, [number, number, number][]>[] = [
    new Map(),
    new Map(),
    new Map(),
    new Map(),
  ];
  for (const edge of registry.edges) {
    if (edge.line !== 0 && edge.line !== 1) continue;
    const side: RecoveryTensorSide.Index = RecoveryTensorSide.at(
      edge.axis,
      edge.line,
    );
    const knots: readonly number[] = input.knots[side]!;
    const lastSpan: number = knots.length - 2;
    let span: number = -1;
    let kLo: number = 0;
    let kHi: number = 0;
    if (lastSpan >= 0) {
      let cursor: number = sideCursors[side]!;
      if (cursor > lastSpan) cursor = 0;
      const curLo: number = knots[cursor]!;
      const curHi: number = knots[cursor + 1]!;
      if (edge.start >= curLo && edge.start < curHi) {
        span = cursor;
        kLo = curLo;
        kHi = curHi;
      } else if (cursor < lastSpan && edge.start >= curHi && edge.start < knots[cursor + 2]!) {
        span = cursor + 1;
        kLo = curHi;
        kHi = knots[cursor + 2]!;
      } else {
        let low: number = 1;
        let high: number = knots.length;
        while (low < high) {
          const mid: number = (low + high) >>> 1;
          if (edge.start < knots[mid]!) high = mid;
          else low = mid + 1;
        }
        span = low < knots.length ? low - 1 : -1;
        if (span >= 0) {
          kLo = knots[span]!;
          kHi = knots[span + 1]!;
        }
      }
      if (span >= 0) sideCursors[side] = span;
    }
    if (span < 0 || edge.end > kHi)
      return refuse(
        `$input.knots[${side}]`, { start: edge.start, end: edge.end, span },
        "An outer collar edge crosses its canonical boundary cubic",
      );
    const start: number = (edge.start - kLo) / (kHi - kLo);
    const end: number = (edge.end - kLo) / (kHi - kLo);
    const sideCache = spanNets[side]!;
    let original: [number, number, number][] | undefined = sideCache.get(span);
    if (original === undefined) {
      original = input.curves[side]!.curve.spans[span]!.map(
        (p: Readonly<AutoMovieVector3Tuple>): [number, number, number] => [
          p[0],
          p[1],
          p[2],
        ],
      );
      sideCache.set(span, original);
    }
    const net: [number, number, number][] =
      AutoMovieGeometryBernsteinSubdivision64.restrict(original, start, end);
    for (let k: number = 0; k < 4; k++) {
      let point: Readonly<AutoMovieVector3Tuple> = net[k]!;
      if (k === 0 || k === 3) {
        const phase: number = k === 0 ? edge.start : edge.end,
          local: number = k === 0 ? start : end;
        const uv: [number, number] = RecoveryTensorSide.point(side, phase),
          key: string = uv.join(":");
        const isCorner: boolean =
          (uv[0] === 0 || uv[0] === 1) && (uv[1] === 0 || uv[1] === 1);
        const old: Readonly<AutoMovieVector3Tuple> | undefined =
          endpoints.get(key);
        if (old !== undefined && !isCorner) {
          point = old;
        } else {
          const canonical: Readonly<AutoMovieVector3Tuple> =
            local === 0
              ? original[0]!
              : local === 1
                ? original[3]!
                : AutoMovieGeometryBernsteinSubdivision64.split(
                    original,
                    local,
                  )[0][3]!;
          if (
            old !== undefined &&
            isCorner &&
            old.some((x: number, axis: number): boolean => x !== canonical[axis])
          )
            return refuse(
              `$input.curves[${side}]`, { uv, previous: old, canonical },
              "Authoritative chart curves disagree at a shared corner",
            );
          point = old ?? canonical;
          endpoints.set(key, point);
        }
      }
      const id: number = edge.controlIds[k]!,
        old: Readonly<AutoMovieVector3Tuple> | null = controls[id]!;
      if (
        old &&
        old.some((x: number, axis: number): boolean => x !== point[axis])
      )
        return refuse(`$input.curves[${side}]`, { control: id, previous: old, current: point }, "A fixed collar coefficient has conflicting owners");
      controls[id] = point;
    }
  }
  return { success: true, value: controls };
}
