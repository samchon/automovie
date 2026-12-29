import {
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartLeafAssembly,
  IAutoMovieRecoveryError,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { RecoveryTensorSide } from "../tensor-sides/RecoveryTensorSide";

/**
 * Publish a fitted rectangular leaf atlas using declared canonical boundary
 * intervals.
 */
export function assembleRecoveryChartLeaf(
  charts: IAutoMovieRecoveryChartLeafAssembly.ICharts,
): IAutoMovieResult<IAutoMovieRecoveryChartLeafAssembly.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  const controlsMm: Readonly<AutoMovieVector3Tuple>[] = [],
    patches: IAutoMovieBicubicAtlasGeometry["patches"] = [],
    boundaryAuthorities: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
    > = [],
    boundaryBindings: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
    > = [];
  const authorities: Map<
      string,
      NonNullable<IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]>[number]
    > = new Map(),
    uses: Map<string, number> = new Map();
  let maximumCanonicalRestrictionDifferenceMm: number = 0;
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "Fitted leaf coefficients and a positive oriented restriction inside a registered authority.",
      reason,
      "Use the fitted leaf and its original chart boundary registry.",
    );
  }
  for (const [chartIndex, chart] of charts.entries()) {
    const chartPath: string = `$input.charts[${chartIndex}]`;
    if (chart.boundaries.length !== 4)
      return refuse(`${chartPath}.boundaries`, chart.boundaries.length, "A fitted leaf chart requires four boundary authorities");
    const offset: number = controlsMm.length;
    for (const point of chart.controlsMm) controlsMm.push(point);
    const controlCount: number = chart.controlsMm.length;
    for (let index: number = 0; index < chart.patches.length; index++) {
      const patch: (typeof chart.patches)[number] = chart.patches[index]!;
      const srcIds: readonly number[] = patch.controlIds;
      const mappedIds: number[] = new Array<number>(srcIds.length);
      for (let j: number = 0; j < srcIds.length; j++) {
        const id: number = srcIds[j]!;
        if (!Number.isSafeInteger(id) || id < 0 || id >= controlCount)
          return refuse(
            `${chartPath}.patches[${index}].controlIds`,
            patch.controlIds,
            "A leaf patch addresses an unknown fitted coefficient",
          );
        mappedIds[j] = offset + id;
      }
      patches.push({
        id: patch.id,
        controlIds: mappedIds,
      });
    }
    const local: Map<string, IRecoveryChartLeafAssemblyLocalEntry> = new Map();
    const pieceCursors: number[] = [0, 0, 0, 0];
    const knotCursors: number[] = [0, 0, 0, 0];
    for (let index: number = 0; index < chart.leafLayout.edges.length; index++) {
      const edge: (typeof chart.leafLayout.edges)[number] =
        chart.leafLayout.edges[index]!;
      const edgePath: string = `${chartPath}.leafLayout.edges[${index}]`;
      const edgeIds: readonly [number, number, number, number] = edge.controlIds;
      for (let j: number = 0; j < 4; j++) {
        const id: number = edgeIds[j]!;
        if (!Number.isSafeInteger(id) || id < 0 || id >= controlCount)
          return refuse(
            `${edgePath}.controlIds`,
            edge.controlIds,
            "A leaf edge addresses an unknown fitted coefficient",
          );
      }
      let authority: string = `${chart.name}.master.${edge.id}`,
        start: number = 0,
        end: number = 1,
        normalFan: string = chart.name;
      let ids: readonly [number, number, number, number] = [
        offset + edge.controlIds[0],
        offset + edge.controlIds[1],
        offset + edge.controlIds[2],
        offset + edge.controlIds[3],
      ];
      if (edge.line === 0 || edge.line === 1) {
        const side: RecoveryTensorSide.Index = RecoveryTensorSide.at(
          edge.axis,
          edge.line,
        );
        normalFan = `${chart.name}.boundary-bank.${side}`;
        const whole: (typeof chart.boundaries)[number] & {
          pieces?: {
            start: number;
            end: number;
            knots: number[];
            boundary: (typeof chart.boundaries)[number];
          }[];
        } = chart.boundaries[side]!;
        let piece: NonNullable<typeof whole.pieces>[number] | undefined;
        if (whole.pieces) {
          const pieces = whole.pieces;
          const count: number = pieces.length;
          let cursor: number = pieceCursors[side]!;
          if (cursor >= count) cursor = 0;
          const cur = pieces[cursor];
          if (cur && edge.start >= cur.start && edge.end <= cur.end) {
            piece = cur;
          } else if (
            cursor + 1 < count &&
            edge.start >= pieces[cursor + 1]!.start &&
            edge.end <= pieces[cursor + 1]!.end
          ) {
            cursor += 1;
            piece = pieces[cursor];
          } else {
            // Binary search ordered pieces by start/end, with exact range verification.
            let loP: number = 0;
            let hiP: number = count;
            while (loP < hiP) {
              const mid: number = (loP + hiP) >>> 1;
              if (pieces[mid]!.end < edge.start) loP = mid + 1;
              else hiP = mid;
            }
            if (
              loP < count &&
              edge.start >= pieces[loP]!.start &&
              edge.end <= pieces[loP]!.end
            ) {
              cursor = loP;
              piece = pieces[loP];
            } else {
              for (let pIdx: number = 0; pIdx < count; ++pIdx) {
                const candidate = pieces[pIdx]!;
                if (edge.start >= candidate.start && edge.end <= candidate.end) {
                  cursor = pIdx;
                  piece = candidate;
                  break;
                }
              }
            }
          }
          pieceCursors[side] = cursor;
        }
        if (whole.pieces && !piece)
          return refuse(
            edgePath,
            { edge, boundary: whole.id },
            "An outer leaf crosses a registered common boundary arc",
          );
        const boundary: (typeof chart.boundaries)[number] =
          piece?.boundary ?? whole;
        normalFan =
          `${chart.name}.arc.${boundary.id}.walk.${RecoveryTensorSide.walk(side) * (boundary.reversed ? -1 : 1)}`;
        const sourceKnots: readonly number[] = piece?.knots ?? boundary.knots;
        function findKnotIndex(value: number): number {
          const len: number = sourceKnots.length;
          if (len === 0) return -1;
          let cursor: number = knotCursors[side]!;
          if (cursor >= len) cursor = 0;
          const curVal: number = sourceKnots[cursor]!;
          if (curVal === value) return cursor;
          if (cursor + 1 < len) {
            const nextVal: number = sourceKnots[cursor + 1]!;
            if (nextVal === value) {
              knotCursors[side] = cursor + 1;
              return cursor + 1;
            }
          }
          let loK: number = 0;
          let hiK: number = len - 1;
          while (loK <= hiK) {
            const mid: number = (loK + hiK) >>> 1;
            const atMid: number = sourceKnots[mid]!;
            if (atMid === value) {
              knotCursors[side] = mid;
              return mid;
            }
            if (atMid < value) loK = mid + 1;
            else hiK = mid - 1;
          }
          return -1;
        }
        function parameter(value: number): number {
          const knot: number = findKnotIndex(value);
          const local: number = piece
            ? value === piece.start
              ? 0
              : value === piece.end
                ? 1
                : (value - piece.start) / (piece.end - piece.start)
            : value;
          return knot >= 0
            ? boundary.canonicalKnots[
                boundary.reversed ? boundary.knots.length - 1 - knot : knot
              ]!
            : boundary.reversed
              ? 1 - local
              : local;
        }
        const a: number = parameter(edge.start),
          b: number = parameter(edge.end),
          lower: number = Math.min(a, b),
          upper: number = Math.max(a, b);
        const canonicalKnots: readonly number[] = boundary.canonicalKnots;
        let low: number = 1;
        let high: number = canonicalKnots.length;
        while (low < high) {
          const mid: number = (low + high) >>> 1;
          if (lower < canonicalKnots[mid]!) high = mid;
          else low = mid + 1;
        }
        const span: number = low < canonicalKnots.length ? low - 1 : -1;
        if (span < 0 || upper <= lower || upper > canonicalKnots[span + 1]!)
          return refuse(
            edgePath,
            { edge, boundary: boundary.id, start: a, end: b },
            "An outer leaf master crosses a canonical cubic knot",
          );
        const lo: number = boundary.canonicalKnots[span]!,
          hi: number = boundary.canonicalKnots[span + 1]!;
        authority = `${boundary.id}.span.${span}`;
        start = (a - lo) / (hi - lo);
        end = (b - lo) / (hi - lo);
        const existing:
          | NonNullable<
              IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
            >[number]
          | undefined = authorities.get(authority);
        if (existing) ids = existing.controlIds;
        else {
          const row: (typeof boundary.canonicalCurve.spans)[number] | undefined = boundary.canonicalCurve.spans[span];
          if (!row)
            return refuse(edgePath, { edge, boundary: boundary.id, span }, "An outer leaf master addresses a missing canonical cubic span");
          function append(point: Readonly<AutoMovieVector3Tuple>): number {
            const id: number = controlsMm.length;
            controlsMm.push(point);
            return id;
          }
          ids = [
            append(row[0]),
            append(row[1]),
            append(row[2]),
            append(row[3]),
          ];
        }
      }
      if (!authorities.has(authority)) {
        const record: NonNullable<
          IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
        >[number] = {
          id: authority,
          controlIds: ids,
        };
        authorities.set(authority, record);
        boundaryAuthorities.push(record);
      }
      local.set(edge.id, { authority, start, end, normalFan });
    }
    const byPatch: Map<string, (typeof chart.patches)[number]> = new Map(
      chart.patches.map(
        (
          patch: (typeof chart.patches)[number],
        ): [string, (typeof chart.patches)[number]] => [patch.id, patch],
      ),
    );
    for (const [index, binding] of chart.leafLayout.bindings.entries()) {
      const path: string = `${chartPath}.leafLayout.bindings[${index}]`;
      const master: IRecoveryChartLeafAssemblyMaster | undefined = local.get(
        binding.edge,
      );
      const patch: (typeof chart.patches)[number] | undefined = byPatch.get(
        binding.patch,
      );
      if (!master || !patch)
        return refuse(path, binding, "A leaf binding addresses a missing fitted patch or master edge");
      const start: number =
        binding.start === 0
          ? master.start
          : binding.start === 1
            ? master.end
            : (1 - binding.start) * master.start + binding.start * master.end;
      const end: number =
        binding.end === 0
          ? master.start
          : binding.end === 1
            ? master.end
            : (1 - binding.end) * master.start + binding.end * master.end;
      // Detects arithmetic overflow in linear endpoint interpolation.
      if (
        start === end ||
        Math.abs(start) === Infinity ||
        Math.abs(end) === Infinity
      )
        return refuse(
          path,
          { binding, start, end },
          "A positive leaf binding collapses in its public canonical chart",
        );
      const record: NonNullable<
        IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
      >[number] = {
        patch: binding.patch,
        side: binding.side,
        authority: master.authority,
        start,
        end,
        normalFan: master.normalFan,
      };
      boundaryBindings.push(record);
      uses.set(master.authority, (uses.get(master.authority) ?? 0) + 1);
      const authIds: readonly [number, number, number, number] =
        authorities.get(master.authority)!.controlIds;
      const p0: Readonly<AutoMovieVector3Tuple> = controlsMm[authIds[0]]!;
      const p1: Readonly<AutoMovieVector3Tuple> = controlsMm[authIds[1]]!;
      const p2: Readonly<AutoMovieVector3Tuple> = controlsMm[authIds[2]]!;
      const p3: Readonly<AutoMovieVector3Tuple> = controlsMm[authIds[3]]!;
      const net: [number, number, number][] =
        AutoMovieGeometryBernsteinSubdivision64.restrict(
          [
            [p0[0], p0[1], p0[2]],
            [p1[0], p1[1], p1[2]],
            [p2[0], p2[1], p2[2]],
            [p3[0], p3[1], p3[2]],
          ],
          Math.min(start, end),
          Math.max(start, end),
        );
      if (start > end) net.reverse();
      for (let k: number = 0; k < 4; k++) {
        const point: Readonly<AutoMovieVector3Tuple> =
          chart.controlsMm[
            patch.controlIds[RecoveryTensorSide.control(binding.side, 4, 4, k)]!
          ]!;
        maximumCanonicalRestrictionDifferenceMm = Math.max(
          maximumCanonicalRestrictionDifferenceMm,
          AutoMovieGeometryMath.hypot(
            point[0] - net[k]![0],
            point[1] - net[k]![1],
            point[2] - net[k]![2],
          ),
        );
      }
    }
  }
  let sharedBoundarySpans: number = 0;
  for (const count of uses.values()) if (count > 1) ++sharedBoundarySpans;
  const value: IAutoMovieRecoveryChartLeafAssembly.IResult = {
    controlsMm,
    patches,
    boundaryAuthorities,
    boundaryBindings,
    maximumCanonicalRestrictionDifferenceMm,
    sharedBoundarySpans,
    unmatchedBoundarySpans: 0,
    diagnostics: [
      "Canonical interval requests conform coarse/fine edges independently of patch tensor partitions; source-free position owners and chart analytic normal fans remain distinct.",
      "Full-path boundary identity does not establish partial-path sharing across unrelated quarter charts; those external authorities remain unqualified.",
    ],
  };
  return { success: true, value };
}

interface IRecoveryChartLeafAssemblyLocalEntry {
  authority: string;
  start: number;
  end: number;
  normalFan: string;
}

interface IRecoveryChartLeafAssemblyMaster {
  authority: string;
  start: number;
  end: number;
  normalFan: string;
}
