import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartEndpoint,
  IAutoMovieRecoveryChartPatchBudgetFailure,
  IAutoMovieRecoveryChartSourcePiece,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryEventCompilationPolicy,
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
  IAutoMovieRecoveryEventDomainCompilation,
} from "../contracts";

import { metresOfRecoveryPoint } from "../curve-conversion/metresOfRecoveryPoint";
import {
  computeRecoveryEventCurveKnots,
} from "../event-curves/computeRecoveryEventCurveKnots";
import {
  readRecoveryEventCurveControls,
} from "../event-curves/readRecoveryEventCurveControls";
import {
  restrictRecoveryEventCurvePiece,
} from "../event-curves/restrictRecoveryEventCurvePiece";
import { sameRecoveryCurvePoint } from "../event-curves/sameRecoveryCurvePoint";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { RECOVERY_METRE_TOLERANCE } from "../operation-settings/RECOVERY_METRE_TOLERANCE";
import { noteRecoverySettings } from "../operation-settings/noteRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { RecoveryTensorSide } from "../tensor-sides/RecoveryTensorSide";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";

/**
 * Compile four named oriented cubic sides into a normalized bicubic Coons
 * domain.
 *
 * The inside follows from the sides alone. No observed point is compared with
 * it, so the atlas carries no `sourceFit`.
 */
export function compileRecoveryEventDomain(
  input: IAutoMovieRecoveryEventChartInput,
  given: IAutoMovieRecoveryEventCompilationPolicy,
):
  | IAutoMovieRecoveryChartPatchBudgetFailure
  | IAutoMovieRecoveryEventDomainCompilation {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const policy: IAutoMovieRecoveryEventCompilationPolicy = settleRecoverySettings(
    given,
    "$policy",
    ["maxPatches", "maxCells", "maxVertices", "toleranceMm"],
    found,
    RECOVERY_METRE_TOLERANCE,
  );
  if (!input.id.trim() || (input.winding !== 1 && input.winding !== -1))
    throw new RecoveryRefusal(
      "invalid-input",
      "A named oriented chart is required",
    );
  const {
    bottom,
    top,
    left,
    right,
  }: IAutoMovieRecoveryEventChartInput["chart"] = input.chart;
  const u: number[] = [...new Set([...computeRecoveryEventCurveKnots(bottom), ...computeRecoveryEventCurveKnots(top)])].sort(
    (a: number, b: number): number => a - b,
  );
  const v: number[] = [...new Set([...computeRecoveryEventCurveKnots(left), ...computeRecoveryEventCurveKnots(right)])].sort(
    (a: number, b: number): number => a - b,
  );
  const corners: [
    Readonly<AutoMovieVector3Tuple>,
    Readonly<AutoMovieVector3Tuple>,
  ][] = [
    [
      readRecoveryEventCurveControls(bottom.pieces[0]!)[0],
      readRecoveryEventCurveControls(left.pieces[0]!)[0],
    ],
    [
      readRecoveryEventCurveControls(bottom.pieces.at(-1)!)[3],
      readRecoveryEventCurveControls(right.pieces[0]!)[0],
    ],
    [
      readRecoveryEventCurveControls(top.pieces[0]!)[0],
      readRecoveryEventCurveControls(left.pieces.at(-1)!)[3],
    ],
    [
      readRecoveryEventCurveControls(top.pieces.at(-1)!)[3],
      readRecoveryEventCurveControls(right.pieces.at(-1)!)[3],
    ],
  ];
  for (const [a, b] of corners)
    if (!sameRecoveryCurvePoint(a, b))
      throw new RecoveryRefusal(
        "conflict",
        "Chart corners require one exact endpoint authority",
      );
  const requiredPatches: number = (u.length - 1) * (v.length - 1);
  if (requiredPatches > policy.maxPatches)
    return noteRecoverySettings({ complete: false, reason: "chart-patch-budget", requiredPatches }, found);
  const recipe: IAutoMovieBicubicAtlasGeometry = {
    type: "bicubic-atlas",
    topologyDomain: input.id,
    controls: [],
    patches: [],
    boundaryAuthorities: [],
    boundaryBindings: [],
    tolerance: policy.toleranceMm * METRES_PER_MILLIMETRE,
    maxCells: policy.maxCells,
    cellBudgetPolicy: "retain-coarse",
    maxVertices: policy.maxVertices,
  };
  const authorities: Map<string, [number, number, number, number]> = new Map();
  const curves: Map<string, readonly Readonly<AutoMovieVector3Tuple>[]> =
    new Map();
  const endpoints: Map<string, IAutoMovieRecoveryChartEndpoint> = new Map();
  const sourcePieces: IAutoMovieRecoveryChartSourcePiece[] = [];
  let maximumConstructedSharedEndpointDifferenceMm: number = 0;
  function add(p: Readonly<AutoMovieVector3Tuple>): number {
    const id: number = recipe.controls.length;
    recipe.controls.push(metresOfRecoveryPoint(p));
    return id;
  }
  function mix(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
    t: number,
  ): Readonly<AutoMovieVector3Tuple> {
    return AutoMovieGeometryBernsteinAlgebra64.value([[...a], [...b]], t);
  }
  const sidePieces: Map<
    IAutoMovieRecoveryEventCurveArc,
    Map<string, IAutoMovieRecoveryEventCurvePiece>
  > = new Map();
  function cellPiece(
    arc: IAutoMovieRecoveryEventCurveArc,
    a: number,
    b: number,
  ): IAutoMovieRecoveryEventCurvePiece {
    let cache: Map<string, IAutoMovieRecoveryEventCurvePiece> | undefined =
      sidePieces.get(arc);
    if (!cache) {
      cache = new Map();
      sidePieces.set(arc, cache);
    }
    const key: string = `${a}:${b}`;
    const previous: IAutoMovieRecoveryEventCurvePiece | undefined =
      cache.get(key);
    if (previous) return previous;
    const p: IAutoMovieRecoveryEventCurvePiece = restrictRecoveryEventCurvePiece(
      arc,
      a,
      b,
    );
    cache.set(key, p);
    return p;
  }
  const derivedControls: Map<
    IAutoMovieRecoveryEventCurvePiece,
    AutoMovieCubicBezierControls3
  > = new Map();
  function coefficients(
    p: IAutoMovieRecoveryEventCurvePiece,
  ): AutoMovieCubicBezierControls3 {
    const previous: AutoMovieCubicBezierControls3 | undefined =
      derivedControls.get(p);
    if (previous) return previous;
    const net: AutoMovieCubicBezierControls3 = readRecoveryEventCurveControls(
      p,
    );
    derivedControls.set(p, net);
    return net;
  }
  function bind(
    patch: string,
    side: 0 | 1 | 2 | 3,
    key: string,
    net: readonly Readonly<AutoMovieVector3Tuple>[],
    names: [string, string],
    reverse: boolean = false,
  ): number[] {
    if (!authorities.has(key)) {
      const ids: number[] = net.map(
        (point: Readonly<AutoMovieVector3Tuple>, i: number): number => {
          if (i !== 0 && i !== 3) return add(point);
          const name: string = names[i === 0 ? 0 : 1];
          if (!endpoints.has(name))
            endpoints.set(name, { position: point, id: add(point) });
          const owner: IAutoMovieRecoveryChartEndpoint = endpoints.get(name)!;
          maximumConstructedSharedEndpointDifferenceMm = Math.max(
            maximumConstructedSharedEndpointDifferenceMm,
            AutoMovieGeometryMath.hypot(
              owner.position[0] - point[0],
              owner.position[1] - point[1],
              owner.position[2] - point[2],
            ),
          );
          if (!sameRecoveryCurvePoint(owner.position, point))
            throw new RecoveryRefusal(
              "conflict",
              `Distinct endpoint values claim one chart endpoint authority: ${name}`,
            );
          return owner.id;
        },
      );
      const tuple: [number, number, number, number] = [
        ids[0]!,
        ids[1]!,
        ids[2]!,
        ids[3]!,
      ];
      authorities.set(key, tuple);
      curves.set(key, net);
      recipe.boundaryAuthorities!.push({ id: key, controlIds: tuple });
    }
    if (
      !net.every((point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
        sameRecoveryCurvePoint(point, curves.get(key)![i]!),
      )
    )
      throw new RecoveryRefusal(
        "conflict",
        `Distinct cubic coefficients claim one chart boundary authority: ${key}`,
      );
    recipe.boundaryBindings!.push({
      patch,
      side,
      authority: key,
      start: reverse ? 1 : 0,
      end: reverse ? 0 : 1,
      normalFan: patch,
    });
    return reverse
      ? [...authorities.get(key)!].reverse()
      : authorities.get(key)!;
  }
  function bindSource(
    patch: string,
    side: 0 | 1 | 2 | 3,
    p: IAutoMovieRecoveryEventCurvePiece,
    names: [string, string],
  ): number[] {
    const backwards: boolean = p.source.start > p.source.end;
    const key: string = `${p.source.authority}.restricted.${Math.min(p.source.start, p.source.end)}:${Math.max(p.source.start, p.source.end)}`;
    return bind(
      patch,
      side,
      key,
      backwards ? [...coefficients(p)].reverse() : coefficients(p),
      backwards ? [names[1], names[0]] : names,
      backwards,
    );
  }
  function pointName(i: number, j: number): string {
    return `${input.id}.point.${input.chart.periodic && i === u.length - 1 ? 0 : i}.${j}`;
  }
  const c00: Readonly<AutoMovieVector3Tuple> = readRecoveryEventCurveControls(
    bottom.pieces[0]!,
  )[0],
    c10: Readonly<AutoMovieVector3Tuple> = readRecoveryEventCurveControls(
      bottom.pieces.at(-1)!,
    )[3],
    c01: Readonly<AutoMovieVector3Tuple> = readRecoveryEventCurveControls(
      top.pieces[0]!,
    )[0],
    c11: Readonly<AutoMovieVector3Tuple> = readRecoveryEventCurveControls(
      top.pieces.at(-1)!,
    )[3];
  for (let j: number = 0; j < v.length - 1; j++)
    for (let i: number = 0; i < u.length - 1; i++) {
      const b: IAutoMovieRecoveryEventCurvePiece = cellPiece(
        bottom,
        u[i]!,
        u[i + 1]!,
      ),
        t: IAutoMovieRecoveryEventCurvePiece = cellPiece(top, u[i]!, u[i + 1]!);
      const l: IAutoMovieRecoveryEventCurvePiece = cellPiece(
        left,
        v[j]!,
        v[j + 1]!,
      ),
        r: IAutoMovieRecoveryEventCurvePiece = cellPiece(
          right,
          v[j]!,
          v[j + 1]!,
        );
      const net: Readonly<AutoMovieVector3Tuple>[] = [];
      for (let y: number = 0; y < 4; y++)
        for (let x: number = 0; x < 4; x++) {
          const U: number =
            x === 0
              ? u[i]!
              : x === 3
                ? u[i + 1]!
                : u[i]! + ((u[i + 1]! - u[i]!) * x) / 3;
          const V: number =
            y === 0
              ? v[j]!
              : y === 3
                ? v[j + 1]!
                : v[j]! + ((v[j + 1]! - v[j]!) * y) / 3;
          const bu: Readonly<AutoMovieVector3Tuple> = mix(
            coefficients(b)[x]!,
            coefficients(t)[x]!,
            V,
          ),
            lr: Readonly<AutoMovieVector3Tuple> = mix(
              coefficients(l)[y]!,
              coefficients(r)[y]!,
              U,
            ),
            corner: Readonly<AutoMovieVector3Tuple> = mix(
              mix(c00, c10, U),
              mix(c01, c11, U),
              V,
            );
          let point: Readonly<AutoMovieVector3Tuple> = [
            bu[0] + lr[0] - corner[0],
            bu[1] + lr[1] - corner[1],
            bu[2] + lr[2] - corner[2],
          ];
          // Actual outer coefficients bypass cancellation in the transfinite sum.
          if (j === 0 && y === 0) point = coefficients(b)[x]!;
          if (j === v.length - 2 && y === 3) point = coefficients(t)[x]!;
          if (i === 0 && x === 0) point = coefficients(l)[y]!;
          if (i === u.length - 2 && x === 3) point = coefficients(r)[y]!;
          net.push(point);
        }
      const id: string = `${input.id}.u${i}.v${j}`,
        patch: IAutoMovieBicubicAtlasGeometry["patches"][number] = {
          id,
          controlIds: net.map(add),
        };
      recipe.patches.push(patch);
      function edge(
        side: RecoveryTensorSide.Index,
      ): Readonly<AutoMovieVector3Tuple>[] {
      return Array.from(
          { length: 4 },
          (_: unknown, k: number): Readonly<AutoMovieVector3Tuple> =>
            net[RecoveryTensorSide.control(side, 4, 4, k)]!,
        );
    }
      const names: [string, string][] = [
        [pointName(i, j), pointName(i + 1, j)],
        [pointName(i + 1, j), pointName(i + 1, j + 1)],
        [pointName(i, j + 1), pointName(i + 1, j + 1)],
        [pointName(i, j), pointName(i, j + 1)],
      ];
      const ids: number[][] = [];
      ids[0] =
        j === 0
          ? bindSource(id, 0, b, names[0]!)
          : bind(id, 0, `${input.id}.horizontal.${i}.${j}`, edge(0), names[0]!);
      ids[2] =
        j === v.length - 2
          ? bindSource(id, 2, t, names[2]!)
          : bind(
              id,
              2,
              `${input.id}.horizontal.${i}.${j + 1}`,
              edge(2),
              names[2]!,
            );
      ids[3] =
        i === 0
          ? bindSource(id, 3, l, names[3]!)
          : bind(id, 3, `${input.id}.vertical.${i}.${j}`, edge(3), names[3]!);
      ids[1] =
        i === u.length - 2
          ? bindSource(id, 1, r, names[1]!)
          : bind(
              id,
              1,
              `${input.id}.vertical.${i + 1}.${j}`,
              edge(1),
              names[1]!,
            );
      for (const side of RecoveryTensorSide.ALL)
        for (let k: number = 0; k < 4; k++)
          patch.controlIds[RecoveryTensorSide.control(side, 4, 4, k)] =
            ids[side]![k]!;
      sourcePieces.push({
        patch: id,
        chart: [u[i]!, u[i + 1]!, v[j]!, v[j + 1]!],
        boundaryCoefficientSources: [b.source, r.source, t.source, l.source],
      });
    }
  if (input.winding === -1) {
    for (const patch of recipe.patches)
      patch.controlIds = Array.from(
        { length: 4 },
        (_: unknown, j: number): number[] =>
          patch.controlIds.slice(4 * j, 4 * j + 4).reverse(),
      ).flat();
    for (const binding of recipe.boundaryBindings!)
      Object.assign(
        binding,
        RecoveryTensorSide.mirror({
          side: binding.side,
          start: binding.start,
          end: binding.end,
        }),
      );
  }
  return noteRecoverySettings(
    {
      complete: true,
      recipe,
      sourcePieces,
      u,
      v,
      maximumConstructedSharedEndpointDifferenceMm,
    },
    found,
  );
}
