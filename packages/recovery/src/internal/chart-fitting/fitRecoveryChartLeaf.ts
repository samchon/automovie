import {
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePolylineFit,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryChartAreaObservations,
  IAutoMovieRecoveryChartCollar,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartLeafControls,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryError,
} from "../contracts";

import {
  prepareRecoveryChartLeafBoundary,
} from "../chart-boundaries/prepareRecoveryChartLeafBoundary";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";
import {
  collectRecoveryChartAreaObservations,
} from "./collectRecoveryChartAreaObservations";
import { completeRecoveryChartFit } from "./completeRecoveryChartFit";
import { createRecoveryChartLeafControls } from "./createRecoveryChartLeafControls";
import { planRecoveryChartRefinement } from "./planRecoveryChartRefinement";
import { prepareRecoveryChartCollar } from "./prepareRecoveryChartCollar";
import type { IRecoveryChartAreaPart } from "./IRecoveryChartAreaPart";
import type { IRecoveryChartLeafBlock } from "./IRecoveryChartLeafBlock";
import { prepareRecoveryChartFitSystem } from "./prepareRecoveryChartFitSystem";
import { prepareRecoveryChartWindows } from "./prepareRecoveryChartWindows";

/** One leaf of the collar carries one patch of the caller's budget. */
const LEAF_PLACES: Readonly<Record<string, string>> = {
  "$input.maxLeaves": "$input.maxPatches",
};

/**
 * Fit a boundary collar and its bicubic leaf fields to observed
 * piecewise-linear source positions.
 *
 * Cells above the tolerance are divided and fitted again until none is left. A
 * division whose data leave a control open is taken back and its cell rests,
 * while the others go on. The result names each cell that stayed above the
 * tolerance and why.
 */
export function fitRecoveryChartLeaf(
  input: IAutoMovieRecoveryChartLeafFit.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartLeafFit.IResult, IAutoMovieRecoveryError, IAutoMovieRecoveryChartLeafFit.IResult | null> {
  return settleRecoveryInput(
    input,
    [
      "toleranceMm",
      "maxPatches",
      "maxIterations",
      "maxObservationRows",
      "maxRefinements",
      "physicalGradientLengthMm",
    ],
    fit,
  );
}

function fit(
  input: IAutoMovieRecoveryChartLeafFit.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartLeafFit.IResult, IAutoMovieRecoveryError, IAutoMovieRecoveryChartLeafFit.IResult | null> {
  const splits: NonNullable<
      IAutoMovieRecoveryChartCollar.IInput["splits"]
    >[number][] = [],
    residualsMm: number[] = [],
    areaRmsMm: (number | null)[] = [],
    attemptedPatches: number[] = [],
    refinementWarnings: IAutoMovieRecoveryError.IAdmission[] = [];
  const resting: Set<string> = new Set();
  /** The rows and the normal block of each cell, kept while its observations stay. */
  const retained: Map<string, IRecoveryChartLeafBlock> = new Map();
  /** The quadrature rows of each triangle on each cell, kept while the cell stays. */
  const areaParts: IRecoveryChartAreaPart.Retained = new Map();
  let previous: IAutoMovieRecoveryChartLeafFit.IResult | undefined,
    committed: number = 0,
    requests: ReturnType<typeof planRecoveryChartRefinement>["requests"] = [],
    lower: Readonly<AutoMovieVector3Tuple> = [Infinity, Infinity, Infinity],
    upper: Readonly<AutoMovieVector3Tuple> = [-Infinity, -Infinity, -Infinity];
  function retainFailure(
    failure: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>,
    round: number,
  ): IAutoMovieResult.IFailure<IAutoMovieRecoveryChartLeafFit.IResult | null, IAutoMovieRecoveryError> {
    if (previous !== undefined)
      previous.refinement = {
        rounds: round,
        reason: "local-refinement-closure-or-budget-failed-prior-area-best-retained",
        residualsMm: [...residualsMm],
        areaRmsMm: [...areaRmsMm],
        attemptedPatches: [...attemptedPatches],
        unresolved: listUnresolved(previous, "progress"),
      };
    return {
      ...failure,
      ...(refinementWarnings.length === 0 ? {} : { warnings: [...refinementWarnings, ...(failure.warnings ?? [])] }),
      value: previous ?? null,
    };
  }
  if (input.parameters.length !== input.verticesMm.length)
    return refuseRecoveryAdmission(
      "$input.parameters",
      { parameters: input.parameters.length, vertices: input.verticesMm.length },
      "A unit-square chart correspondence for each fitted source vertex.",
      "A private correspondence is missing from the covering collar",
      "Supply the original two chart coordinates for every source vertex.",
    );
  for (const [index, uv] of input.parameters.entries()) {
    const [u, v]: readonly number[] = uv;
    if (
      u === undefined ||
      v === undefined ||
      u < 0 ||
      u > 1 ||
      v < 0 ||
      v > 1
    )
      return refuseRecoveryAdmission(
        `$input.parameters[${index}]`,
        uv,
        "Two representable coordinates inside the covering collar.",
        "A private correspondence lies outside the covering collar",
        "Supply the chart map position for this source vertex.",
      );
  }
  /** Cells above the tolerance, worst first, each with its own or one common reason. */
  function listUnresolved(
    { joint, leafLayout }: Pick<IAutoMovieRecoveryChartLeafFit.IResult, "joint" | "leafLayout">,
    reason: IAutoMovieRecoveryChartLeafFit.IResultUnresolvedCell["reason"],
    reasons?: ReturnType<typeof planRecoveryChartRefinement>["reasons"],
  ): IAutoMovieRecoveryChartLeafFit.IResultUnresolvedCell[] {
    return joint.patchFreeSupportMaximumMm
      .flatMap((
        maximumMm: number,
        index: number,
      ): IAutoMovieRecoveryChartLeafFit.IResultUnresolvedCell[] => {
        const leaf: string = leafLayout.leaves[index]!.id;
        return maximumMm > input.toleranceMm
          ? [{ leaf, maximumMm, reason: reasons?.get(leaf) ?? reason }]
          : [];
      })
      .sort(
        (
          a: IAutoMovieRecoveryChartLeafFit.IResultUnresolvedCell,
          b: IAutoMovieRecoveryChartLeafFit.IResultUnresolvedCell,
        ): number => b.maximumMm - a.maximumMm,
      );
  }
  /** Add the next divisions of one accepted fit; end with that fit when none is possible. */
  function advance(
    from: IAutoMovieRecoveryChartLeafFit.IResult,
  ): IAutoMovieResult.ISuccess<IAutoMovieRecoveryChartLeafFit.IResult, IAutoMovieRecoveryError> | undefined {
    const plan: ReturnType<typeof planRecoveryChartRefinement> = planRecoveryChartRefinement(
      {
        leaves: from.leafLayout.leaves,
        maximumMm: from.joint.patchFreeSupportMaximumMm,
        toleranceMm: input.toleranceMm,
        maxPatches: input.maxPatches,
        resting,
      },
    );
    for (const finding of plan.refusals) {
      refinementWarnings.push({
        ...finding,
        path: relocateRecoveryPath(finding.path, LEAF_PLACES),
        severity: "warning",
      });
      from.joint.diagnostics.push(
        `Residual split and interface closure rejected atomically: ${finding.reason}`,
      );
    }
    requests = plan.requests;
    splits.push(...plan.splits);
    if (requests.length > 0) return undefined;
    from.refinement = {
      ...from.refinement,
      reason: [...plan.reasons.values()].includes("patches")
        ? "no-residual-split-closure-within-budget"
        : "observations-determine-no-more-controls",
      residualsMm: [...residualsMm],
      areaRmsMm: [...areaRmsMm],
      attemptedPatches: [...attemptedPatches],
      unresolved: listUnresolved(from, "observations", plan.reasons),
    };
    return accept(from);
  }
  function accept(
    value: IAutoMovieRecoveryChartLeafFit.IResult,
  ): IAutoMovieResult.ISuccess<IAutoMovieRecoveryChartLeafFit.IResult, IAutoMovieRecoveryError> {
    return {
      success: true,
      value,
      ...(refinementWarnings.length === 0 ? {} : { warnings: refinementWarnings }),
    };
  }
  for (let round: number = 0;;) {
    const prepared: ReturnType<typeof prepareRecoveryChartCollar> = prepareRecoveryChartCollar(
      {
        knots: input.knots,
        maxLeaves: input.maxPatches,
        splits,
      },
    );
    if (!prepared.success) return retainFailure({
      ...prepared,
      errors: prepared.errors.map((
        finding,
      ): IAutoMovieRecoveryError.IAdmission => ({
        ...finding,
        path: relocateRecoveryPath(finding.path, LEAF_PLACES),
      })),
    }, round);
    const layout: IAutoMovieRecoveryChartCollar.IResult = prepared.value;
    const registered: ReturnType<typeof createRecoveryChartLeafControls> = createRecoveryChartLeafControls(
      {
        leaves: layout.leaves,
        maxControls: 16 * input.maxPatches,
      },
    );
    if (!registered.success) return retainFailure(registered, round);
    const registry: IAutoMovieRecoveryChartLeafControls.IResult = registered.value;
    const patches: IRecoveryChartLeafFitPatch[] = registry.patches.map(
      (
        patch: IAutoMovieRecoveryChartLeafControls.IResult["patches"][number],
      ): { id: string; controlIds: number[] } => ({
        id: `${input.name}.${patch.id}`,
        controlIds: patch.controlIds,
      }),
    );
    const boundary: ReturnType<typeof prepareRecoveryChartLeafBoundary> = prepareRecoveryChartLeafBoundary(
      input,
      registry,
    );
    if (!boundary.success) return retainFailure(boundary, round);
    const controls: (Readonly<AutoMovieVector3Tuple> | null)[] = boundary.value;
    let initialControlsMm: Readonly<AutoMovieVector3Tuple>[] | undefined,
      prolongationDifferenceMm: number = 0;
    if (previous) {
      const ancestors = prepareRecoveryChartWindows(
        previous.leafLayout.leaves.map(({ bounds }) => bounds),
      );
      const values: (Readonly<AutoMovieVector3Tuple> | null)[] = new Array(
        registry.controls,
      ).fill(null);
      for (let index: number = 0; index < layout.leaves.length; index++) {
        const bounds: readonly number[] = layout.leaves[index]!.bounds;
        const old: number = ancestors.containing(
          ...layout.leaves[index]!.bounds,
        );
        if (old < 0)
          throw new Error(
            "A refinement leaf is not contained in its retained predecessor",
          );
        const source: (typeof layout.leaves)[number] =
          previous.leafLayout.leaves[old]!;
        const u: number[] = [bounds[0]!, bounds[1]!].map(
          (q: number): number =>
            (q - source.bounds[0]) / (source.bounds[1] - source.bounds[0]),
        );
        const v: number[] = [bounds[2]!, bounds[3]!].map(
          (q: number): number =>
            (q - source.bounds[2]) / (source.bounds[3] - source.bounds[2]),
        );
        const rows: [number, number, number][][] = Array.from(
          { length: 4 },
          (_: unknown, j: number): [number, number, number][] =>
            AutoMovieGeometryBernsteinSubdivision64.restrict(
              Array.from(
                { length: 4 },
                (_: unknown, i: number): [number, number, number] =>
                  ((
                    c: Readonly<AutoMovieVector3Tuple>,
                  ): [number, number, number] => [c[0], c[1], c[2]])(
                    previous!.controlsMm[
                      previous!.patches[old]!.controlIds[4 * j + i]!
                    ]!,
                  ),
              ),
              u[0]!,
              u[1]!,
            ),
        );
        for (let i: number = 0; i < 4; i++) {
          const column: [number, number, number][] =
            AutoMovieGeometryBernsteinSubdivision64.restrict(
              rows.map(
                (row: [number, number, number][]): [number, number, number] =>
                  row[i]!,
              ),
              v[0]!,
              v[1]!,
            );
          for (let j: number = 0; j < 4; j++) {
            const id: number = patches[index]!.controlIds[4 * j + i]!,
              point: Readonly<AutoMovieVector3Tuple> = column[j]!,
              prior: Readonly<AutoMovieVector3Tuple> | null = values[id]!;
            if (prior) {
              const diff: number = AutoMovieGeometryMath.hypot(
                point[0] - prior[0],
                point[1] - prior[1],
                point[2] - prior[2],
              );
              if (diff > prolongationDifferenceMm)
                prolongationDifferenceMm = diff;
            } else values[id] = point;
          }
        }
      }
      initialControlsMm = values.map(
        (
          point: Readonly<AutoMovieVector3Tuple> | null,
          id: number,
        ): Readonly<AutoMovieVector3Tuple> => {
          const value: Readonly<AutoMovieVector3Tuple> | null =
            controls[id] ?? point;
          if (!value)
            throw new Error("A prolonged coefficient has no predecessor");
          return value;
        },
      );
    }
    const leaves = layout.leaves;
    const windows = prepareRecoveryChartWindows(
      leaves.map(({ bounds }) => bounds),
    );
    function locate(uCoord: number, vCoord: number): number {
      const patch: number = windows.containing(uCoord, uCoord, vCoord, vCoord);
      if (patch >= 0) return patch;
      throw new Error(
        "A private correspondence lies outside the covering collar",
      );
    }
    const observations: IAutoMovieRecoveryChartFit.IInput["observations"][number][] =
      [];
    function add(
      uCoord: number,
      vCoord: number,
      pointMm: Readonly<AutoMovieVector3Tuple>,
      weight: number,
    ): void {
      const patch: number = locate(uCoord, vCoord);
      const r: readonly number[] = leaves[patch]!.bounds;
      observations.push({
        patch,
        u: (uCoord - r[0]!) / (r[1]! - r[0]!),
        v: (vCoord - r[2]!) / (r[3]! - r[2]!),
        pointMm,
        weight,
      });
    }
    const vertexCount: number = input.verticesMm.length;
    const weights: Float64Array = new Float64Array(vertexCount);
    let sourceAreaMm2: number = 0;
    const inputTriangles = input.triangles;
    const inputVertices = input.verticesMm;
    const inputParameters = input.parameters;
    for (let index: number = 0; index < inputTriangles.length; index++) {
      const t = inputTriangles[index]!;
      const i0: number = t[0];
      const i1: number = t[1];
      const i2: number = t[2];
      if (
        !Number.isSafeInteger(i0) || i0 < 0 || i0 >= vertexCount ||
        !Number.isSafeInteger(i1) || i1 < 0 || i1 >= vertexCount ||
        !Number.isSafeInteger(i2) || i2 < 0 || i2 >= vertexCount
      )
        return retainFailure(refuseRecoveryAdmission(
          `$input.triangles[${index}]`,
          t,
          "A triangle addressing three registered source vertices.",
          "A private source triangle addresses an unknown vertex",
          "Correct the triangle indices in the fitted source.",
        ), round);
      const a: Readonly<AutoMovieVector3Tuple> = inputVertices[i0]!;
      const b: Readonly<AutoMovieVector3Tuple> = inputVertices[i1]!;
      const c: Readonly<AutoMovieVector3Tuple> = inputVertices[i2]!;
      const x0: number = b[0] - a[0];
      const x1: number = b[1] - a[1];
      const x2: number = b[2] - a[2];
      const y0: number = c[0] - a[0];
      const y1: number = c[1] - a[1];
      const y2: number = c[2] - a[2];
      const area: number =
        AutoMovieGeometryMath.hypot(
          x1 * y2 - x2 * y1,
          x2 * y0 - x0 * y2,
          x0 * y1 - x1 * y0,
        ) / 2;
      // Detects arithmetic overflow in the triangle cross product.
      if (area <= 0 || area === Infinity)
        return retainFailure(refuseRecoveryAdmission(
          `$input.triangles[${index}]`, { triangle: t, area },
          "A noncollapsed registered source triangle.",
          "Positive private source triangles are required",
          "Correct the triangle to use three vertices enclosing positive area.",
        ), round);
      sourceAreaMm2 += area;
      const thirdArea: number = area / 3;
      weights[i0] = weights[i0]! + thirdArea;
      weights[i1] = weights[i1]! + thirdArea;
      weights[i2] = weights[i2]! + thirdArea;
      const p0 = inputParameters[i0]!;
      const p1 = inputParameters[i1]!;
      const p2 = inputParameters[i2]!;
      add(
        (p0[0] + p1[0] + p2[0]) / 3,
        (p0[1] + p1[1] + p2[1]) / 3,
        [
          (a[0] + b[0] + c[0]) / 3,
          (a[1] + b[1] + c[1]) / 3,
          (a[2] + b[2] + c[2]) / 3,
        ],
        area,
      );
    }
    for (let id: number = 0; id < vertexCount; id++) {
      const w: number = weights[id]!;
      if (w > 0) {
        const uv = inputParameters[id]!;
        add(uv[0], uv[1], inputVertices[id]!, w);
      }
    }
    // The first problem owns the box. Rounding of restricted controls can only widen it.
    for (const points of [input.verticesMm, controls, initialControlsMm ?? []])
      for (const point of points)
        if (point !== null) {
          lower =
            [Math.min(lower[0], point[0]), Math.min(lower[1], point[1]), Math.min(lower[2], point[2])];
          upper =
            [Math.max(upper[0], point[0]), Math.max(upper[1], point[1]), Math.max(upper[2], point[2])];
        }
    const quadrature: ReturnType<typeof collectRecoveryChartAreaObservations> = collectRecoveryChartAreaObservations({
      verticesMm: input.verticesMm,
      triangles: input.triangles,
      parameters: input.parameters,
      u: [0, 1],
      v: [0, 1],
      rectangles: layout.leaves.map(
        (
          leaf: IAutoMovieRecoveryChartCollar.IResult["leaves"][number],
        ): [number, number, number, number] => leaf.bounds,
      ),
      maxObservations: input.maxObservationRows,
      physicalGradientLengthMm: input.physicalGradientLengthMm,
    }, areaParts);
    if (!quadrature.success && previous !== undefined)
      return retainFailure(quadrature, round);
    const area: IAutoMovieRecoveryChartAreaObservations.IResult | null = quadrature.success
      ? quadrature.value
      : null;
    const findings: readonly IAutoMovieRecoveryError[] = quadrature.success
      ? []
      : quadrature.errors;
    const reason: string | null = quadrature.success
      ? null
      : findings.map(({ reason: cause }): string => cause).join("\n");
    const problem: IAutoMovieRecoveryChartFit.IInput = {
      controls,
      patches: patches.map(
        (
          patch: (typeof patches)[number],
          index: number,
        ): IAutoMovieRecoveryChartFit.IInput["patches"][number] => ({
          ...patch,
          parameterBounds: layout.leaves[index]!.bounds,
        }),
      ),
      relations: registry.relations,
      observations: area?.observations ?? observations,
      validation: observations,
      initialControlsMm,
      enclosureMm: { lower, upper },
      toleranceMm: input.toleranceMm,
      maxIterations: input.maxIterations,
    };
    const assembled: ReturnType<typeof prepareRecoveryChartFitSystem> = prepareRecoveryChartFitSystem(
      problem,
      retained,
    );
    if (
      previous &&
      assembled.success &&
      assembled.value.system.observationRank < assembled.value.prepared.unknowns
    ) {
      // Take the divisions back whose cells hold too few data, and go on without them.
      const open: Set<number> = new Set(
        assembled.value.system.unresolvedControls,
      );
      const cells: string[] = patches.flatMap(
        (patch: IRecoveryChartLeafFitPatch, index: number): string[] =>
          patch.controlIds.some((id: number): boolean => open.has(id))
            ? [layout.leaves[index]!.id]
            : [],
      );
      const causes: typeof requests = requests.filter(
        ({ touched }: (typeof requests)[number]): boolean =>
          touched.some((divided: string): boolean =>
            cells.some((cell: string): boolean =>
              cell.startsWith(`${divided}.`),
            ),
          ),
      );
      for (const { leaf } of causes.length > 0 ? causes : requests)
        resting.add(leaf);
      splits.length = committed;
      const ended: ReturnType<typeof advance> = advance(previous);
      if (ended) return ended;
      continue;
    }
    const fitted: ReturnType<typeof completeRecoveryChartFit> = assembled.success
      ? completeRecoveryChartFit(
          problem,
          assembled.value.prepared,
          assembled.value.system,
        )
      : assembled;
    if (!fitted.success && (previous !== undefined || fitted.value === null))
      return retainFailure({ ...fitted, errors: [...findings, ...fitted.errors] }, round);
    const joint: IAutoMovieRecoveryChartFit.IResult = fitted.value!;
    if (previous)
      joint.diagnostics.push(
        `Previous field initialized by tensor de Casteljau restriction; maximum duplicate-owner binary64 differenceMm=${prolongationDifferenceMm}; initialization is not an exact-arithmetic certificate`,
      );
    if (reason) {
      joint.qualified = false;
      joint.diagnostics.push(
        `Area rows unavailable; retained point-fit candidate: ${reason}`,
      );
    }
    residualsMm.push(joint.maximumMm);
    areaRmsMm.push(area ? joint.rmsMm : null);
    attemptedPatches.push(patches.length);
    const {
      controls: controlsMm,
      ...report
    }: IAutoMovieRecoveryChartFit.IResult = joint;
    const candidate: IAutoMovieRecoveryChartLeafFit.IResult = {
      controlsMm,
      patches,
      qualified:
        input.curves.every(
          (curve: IAutoMoviePolylineFit): boolean => curve.toleranceMet,
        ) && joint.qualified,
      joint: report,
      leafLayout: {
        leaves: layout.leaves,
        edges: registry.edges,
        bindings: registry.bindings.map(
          (
            binding: IAutoMovieRecoveryChartLeafControls.IResult["bindings"][number],
          ): IAutoMovieRecoveryChartLeafControls.IResult["bindings"][number] => ({
            ...binding,
            patch: `${input.name}.${binding.patch}`,
          }),
        ),
      },
      areaObservation: {
        qualified: area !== null,
        rows: area?.observations.length ?? observations.length,
        sourceAreaMm2,
        quadratureMinimumRows: 49 * input.triangles.length,
        integratedAreaMm2: quadrature.value?.integratedAreaMm2 ?? null,
        maximumRelativeAreaDiscrepancy:
          quadrature.value?.maximumRelativeAreaDiscrepancy ?? null,
        reason,
        ...(findings.length === 0 ? {} : { findings }),
      },
      refinement: {
        rounds: round,
        reason: joint.qualified
          ? "requested-observation-residual-met"
          : "collar-fit-unqualified",
        residualsMm: [...residualsMm],
        areaRmsMm: [...areaRmsMm],
        attemptedPatches: [...attemptedPatches],
        unresolved: [],
      },
    };
    candidate.refinement.unresolved = listUnresolved(candidate, "solver");
    if (!fitted.success)
      return { ...fitted, value: candidate, errors: [...findings, ...fitted.errors] };
    if (!quadrature.success) return { ...quadrature, value: candidate };
    if (
      previous &&
      (joint.rmsMm > previous.joint.rmsMm ||
        joint.objectiveRmsMm >= previous.joint.objectiveRmsMm)
    ) {
      previous.refinement = {
        ...candidate.refinement,
        reason:
          "local-refinement-did-not-improve-declared-objective-without-area-regression",
        unresolved: listUnresolved(previous, "progress"),
      };
      return accept(previous);
    }
    const stopped: IAutoMovieRecoveryChartLeafFit.IResultUnresolvedCell["reason"] | null =
      joint.observationRank < joint.unknownControls
        ? "observations"
        : joint.projectedGradient > joint.gradientTolerance
          ? "solver"
          : input.maxRefinements !== undefined && round >= input.maxRefinements
            ? "rounds"
            : null;
    if (joint.freeSupportMaximumMm <= input.toleranceMm || stopped !== null) {
      candidate.refinement.unresolved =
        listUnresolved(candidate, stopped ?? "solver");
      return accept(candidate);
    }
    committed = splits.length;
    const ended: ReturnType<typeof advance> = advance(candidate);
    if (ended) return ended;
    previous = candidate;
    round++;
  }
}

interface IRecoveryChartLeafFitPatch {
  id: string;
  controlIds: number[];
}
