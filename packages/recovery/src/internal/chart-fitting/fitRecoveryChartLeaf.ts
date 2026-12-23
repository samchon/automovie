import { AutoMovieGeometryBernsteinSubdivision64 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryChartAreaObservations,
  IAutoMovieRecoveryChartCollar,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartLeafControls,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  prepareRecoveryChartLeafBoundary,
} from "../chart-boundaries/prepareRecoveryChartLeafBoundary";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import { closeRecoveryChartRefinement } from "./closeRecoveryChartRefinement";
import {
  collectRecoveryChartAreaObservations,
} from "./collectRecoveryChartAreaObservations";
import { createRecoveryChartLeafControls } from "./createRecoveryChartLeafControls";
import { fitRecoveryChart } from "./fitRecoveryChart";
import { prepareRecoveryChartCollar } from "./prepareRecoveryChartCollar";

/** One leaf of the collar carries one patch of the caller's budget. */
const LEAF_PLACES: Readonly<Record<string, string>> = {
  "$input.maxLeaves": "$input.maxPatches",
};

/**
 * Fit a boundary collar and its bicubic leaf fields to observed
 * piecewise-linear source positions.
 */
export function fitRecoveryChartLeaf(
  input: IAutoMovieRecoveryChartLeafFit.IInput,
): IAutoMovieResult<IAutoMovieRecoveryChartLeafFit.IResult, IAutoMovieRecoveryError, IAutoMovieRecoveryChartLeafFit.IResult | null> {
  const splits: NonNullable<
      IAutoMovieRecoveryChartCollar.IInput["splits"]
    >[number][] = [],
    residualsMm: number[] = [],
    areaRmsMm: (number | null)[] = [],
    attemptedPatches: number[] = [],
    refinementWarnings: IAutoMovieRecoveryError.IAdmission[] = [];
  let previous: IAutoMovieRecoveryChartLeafFit.IResult | undefined,
    retainedEnclosureMm:
      | IAutoMovieRecoveryChartFit.IInput["enclosureMm"]
      | undefined;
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
      !(u >= 0 &&
      u <= 1 &&
      v >= 0 &&
      v <= 1)
    )
      return refuseRecoveryAdmission(
        `$input.parameters[${index}]`,
        uv,
        "Two representable coordinates inside the covering collar.",
        "A private correspondence lies outside the covering collar",
        "Supply the chart map position for this source vertex.",
      );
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
  for (let round: number = 0;; round++) {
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
      const values: (Readonly<AutoMovieVector3Tuple> | null)[] = new Array(
        registry.controls,
      ).fill(null);
      for (let index: number = 0; index < layout.leaves.length; index++) {
        const bounds: readonly number[] = layout.leaves[index]!.bounds;
        const old: number = previous.leafLayout.leaves.findIndex(
          (leaf: (typeof layout.leaves)[number]): boolean =>
            bounds[0]! >= leaf.bounds[0] &&
            bounds[1]! <= leaf.bounds[1] &&
            bounds[2]! >= leaf.bounds[2] &&
            bounds[3]! <= leaf.bounds[3],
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
              const diff: number = Math.hypot(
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
    const leafCount: number = leaves.length;
    function locate(uCoord: number, vCoord: number): number {
      for (let i: number = 0; i < leafCount; i++) {
        const b = leaves[i]!.bounds;
        if (uCoord >= b[0] && uCoord <= b[1] && vCoord >= b[2] && vCoord <= b[3])
          return i;
      }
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
        Math.hypot(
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
    const all: Readonly<AutoMovieVector3Tuple>[] = [
      ...input.verticesMm,
      ...controls.filter(
        (
          p: Readonly<AutoMovieVector3Tuple> | null,
        ): p is Readonly<AutoMovieVector3Tuple> => p !== null,
      ),
    ];
    function extreme(
      pick: (a: number, b: number) => number,
      seed: number,
      k: 0 | 1 | 2,
    ): number {
      return all.reduce(
        (x: number, p: Readonly<AutoMovieVector3Tuple>): number =>
          pick(x, p[k]),
        seed,
      );
    }
    const lower: Readonly<AutoMovieVector3Tuple> = [
      extreme(Math.min, Infinity, 0),
      extreme(Math.min, Infinity, 1),
      extreme(Math.min, Infinity, 2),
    ];
    const upper: Readonly<AutoMovieVector3Tuple> = [
      extreme(Math.max, -Infinity, 0),
      extreme(Math.max, -Infinity, 1),
      extreme(Math.max, -Infinity, 2),
    ];
    // The initial problem owns the box; restricted boundary hulls cannot shrink it.
    retainedEnclosureMm ??= { lower, upper };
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
    });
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
    const fitted: ReturnType<typeof fitRecoveryChart> = fitRecoveryChart({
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
      relationBudget: { maxTerms: 256, maxDepth: 64 },
      observations: area?.observations ?? observations,
      validation: observations,
      initialControlsMm,
      enclosureMm: retainedEnclosureMm,
      toleranceMm: input.toleranceMm,
      gradientTolerance: 1e-10,
      maxIterations: input.maxIterations,
    });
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
      },
    };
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
      };
      return accept(previous);
    }
    const deficient: boolean =
      (joint.observationRank !== null &&
        joint.observationRank < joint.unknownControls) ||
      (joint.dataRowRank !== null &&
        joint.dataRowRank < joint.unknownControls);
    if (
      joint.freeSupportMaximumMm <= input.toleranceMm ||
      deficient ||
      joint.unsupportedControls > 0 ||
      joint.optimality.physicalObjectiveGapUpperMm2 >
        input.toleranceMm * input.toleranceMm ||
      round >= input.maxRefinements
    )
      return accept(candidate);
    let planned: typeof layout.leaves = layout.leaves;
    const wave: typeof splits = [];
    const marked: number[] = patches
      .map((_: (typeof patches)[number], i: number): number => i)
      .filter(
        (i: number): boolean =>
          joint.patchFreeSupportMaximumMm[i]! > input.toleranceMm,
      )
      .sort(
        (a: number, b: number): number =>
          joint.patchFreeSupportMaximumMm[b]! -
            joint.patchFreeSupportMaximumMm[a]! || a - b,
      );
    refinementTrial: for (const index of marked) {
      const original: (typeof layout.leaves)[number] = layout.leaves[index]!,
        location: [number, number] | null =
          joint.patchMaximumLocations[index]!;
      if (!location) continue;
      let trial: typeof planned = planned;
      const additions: typeof splits = [];
      for (const axis of [0, 1] as const) {
        const phase: number =
          original.bounds[2 * axis]! +
          location[axis] *
            (original.bounds[2 * axis + 1]! - original.bounds[2 * axis]!);
        const affected: typeof planned = trial.filter(
          (leaf: (typeof planned)[number]): boolean =>
            leaf.bounds[0] >= original.bounds[0] &&
            leaf.bounds[1] <= original.bounds[1] &&
            leaf.bounds[2] >= original.bounds[2] &&
            leaf.bounds[3] <= original.bounds[3] &&
            phase > leaf.bounds[2 * axis]! &&
            phase < leaf.bounds[2 * axis + 1]!,
        );
        for (const leaf of affected) {
          if (
            !trial.some(
              (current: (typeof trial)[number]): boolean =>
                current.id === leaf.id,
            )
          )
            continue;
          const closure: ReturnType<typeof closeRecoveryChartRefinement> =
            closeRecoveryChartRefinement({
              leaves: trial,
              request: { leaf: leaf.id, axis, parameter: phase },
              maxLeaves: input.maxPatches,
            });
          if (!closure.success) {
            for (const finding of closure.errors) {
              refinementWarnings.push({
                ...finding,
                path: relocateRecoveryPath(finding.path, LEAF_PLACES),
                severity: "warning",
              });
              joint.diagnostics.push(
                `Residual split and interface closure rejected atomically: ${finding.reason}`,
              );
            }
            continue refinementTrial;
          }
          const closed: NonNullable<typeof closure.value> = closure.value;
          trial = closed.leaves;
          additions.push(
            ...closed.splits.map(
              (
                split: (typeof closed.splits)[number],
              ): (typeof splits)[number] => ({
                leaf: split.leaf,
                axis: split.axis,
                parameter: split.parameter,
              }),
            ),
          );
        }
      }
      planned = trial;
      wave.push(...additions);
    }
    if (!wave.length) {
      candidate.refinement.reason = "no-residual-split-closure-within-budget";
      return accept(candidate);
    }
    previous = candidate;
    splits.push(...wave);
  }
}

interface IRecoveryChartLeafFitPatch {
  id: string;
  controlIds: number[];
}
