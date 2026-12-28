import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryChartPatchBudgetFailure,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryFieldComplex,
  IAutoMovieRecoveryFieldComplexInput,
  IAutoMovieRecoveryFieldComplexPiece,
  IAutoMovieRecoveryFieldComplexPolicy,
  IAutoMovieRecoveryNativeChartCompilation,
  IAutoMovieRecoveryRefusal,
  IAutoMovieRecoveryUnsupportedDomain,
} from "../contracts";

import {
  readRecoveryFullParentControls,
} from "../event-curves/readRecoveryFullParentControls";
import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { readRecoveryRefusal } from "../operation-results/readRecoveryRefusal";
import { RECOVERY_METRE_TOLERANCE } from "../operation-settings/RECOVERY_METRE_TOLERANCE";
import { noteRecoverySettings } from "../operation-settings/noteRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import { compileRecoveryNativeNamedChart } from "./compileRecoveryNativeNamedChart";

const findDisjointSet = AutoMovieGeometryDisjointSetOperations.findDisjointSet;
const joinDisjointSet = AutoMovieGeometryDisjointSetOperations.joinDisjointSet;

/**
 * Assemble named native Coons charts into connected coefficient components.
 *
 * The insides follow from the named curves alone, so the atlas carries no
 * `sourceFit`.
 */
export function assembleRecoveryFieldComplex(
  input: IAutoMovieRecoveryFieldComplexInput,
  given: IAutoMovieRecoveryFieldComplexPolicy,
): IAutoMovieRecoveryFieldComplex {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const policy: IAutoMovieRecoveryFieldComplexPolicy = settleRecoverySettings(
    given,
    "$policy",
    [
      "maxCharts",
      "maxNativeOwners",
      "maxTotalPatches",
      "maxPatches",
      "maxCells",
      "maxVertices",
      "toleranceMm",
    ],
    found,
    RECOVERY_METRE_TOLERANCE,
  );
  if (!input.id.trim()) throw new Error("A named complex is required");
  type Point = IAutoMovieBicubicAtlasGeometry["controls"][number];
  type Candidate = {
    chart: IAutoMovieRecoveryEventChartInput;
    result: IAutoMovieRecoveryNativeChartCompilation;
  };
  type Owner = {
    net: readonly Readonly<AutoMovieVector3Tuple>[];
    incidents: Set<number>;
    occurrences: IAssembleRecoveryFieldComplexOwnerOccurrence[];
    conflict: boolean;
  };
  const unsupported: IAutoMovieRecoveryUnsupportedDomain[] = [
    ...(input.unsupported ?? []),
  ];
  for (const row of unsupported)
    if (!row.id.trim() || !row.reason.trim())
      throw new Error(
        "An unsupported domain requires its original textual cause",
      );
  function reject(
    charts: readonly IAutoMovieRecoveryEventChartInput[],
    code: AutoMovieRecoveryRefusalCode,
    reason: string,
    detail?: unknown,
  ): void {
    for (const chart of charts)
      unsupported.push({ id: chart.id, code, reason, detail });
  }
  const native: Map<string, Owner> = new Map(),
    endpoints: Map<string, Owner> = new Map();
  const invalid: Set<number> = new Set(),
    indices: Map<string, number[]> = new Map();
  const charts: readonly IAutoMovieRecoveryEventChartInput[] = input.charts;
  for (const [i, chart] of charts.entries()) {
    if (i >= policy.maxCharts) {
      invalid.add(i);
      reject([chart], "limit", "Declared chart admission budget");
      continue;
    }
    const repeated: number[] = indices.get(chart.id) ?? [];
    repeated.push(i);
    indices.set(chart.id, repeated);
    try {
      for (const side of ["bottom", "top", "left", "right"] as const)
        for (const piece of chart.chart[side].pieces) {
          const source: typeof piece.source = piece.source;
          const declarations: [
            Map<string, Owner>,
            string,
            readonly Readonly<AutoMovieVector3Tuple>[],
          ][] = [
            [native, source.authority, readRecoveryFullParentControls(source)],
            [
              endpoints,
              source.endpointAuthorities[0],
              [readRecoveryFullParentControls(source)[0]],
            ],
            [
              endpoints,
              source.endpointAuthorities[1],
              [readRecoveryFullParentControls(source)[3]],
            ],
          ];
          for (const [map, id, net] of declarations) {
            if (!id.trim())
              throw new RecoveryRefusal(
                "invalid-input",
                "An explicit coefficient owner is required",
              );
            const prior: Owner | undefined = map.get(id);
            const occurrence: Owner["occurrences"][number] = {
              chart: chart.id,
              side,
              coefficients: net,
            };
            if (prior) {
              prior.incidents.add(i);
              prior.occurrences.push(occurrence);
              if (
                net.length !== prior.net.length ||
                !net.every(
                  (
                    point: Readonly<AutoMovieVector3Tuple>,
                    j: number,
                  ): boolean =>
                    point.every(
                      (value: number, k: number): boolean =>
                        value === prior.net[j]![k],
                    ),
                )
              )
                prior.conflict = true;
            } else {
              if (map === native && map.size >= policy.maxNativeOwners)
                throw new RecoveryRefusal(
                  "limit",
                  "Declared native coefficient owner budget",
                );
              map.set(id, {
                net,
                incidents: new Set([i]),
                occurrences: [occurrence],
                conflict: false,
              });
            }
          }
        }
    } catch (error: unknown) {
      invalid.add(i);
      const refusal: IAutoMovieRecoveryRefusal = readRecoveryRefusal(error);
      reject([chart], refusal.code, "Invalid named boundary chart", {
        error: refusal.reason,
      });
    }
  }
  for (const [id, list] of indices)
    if (list.length > 1) {
      for (const i of list) invalid.add(i);
      reject(
        list.map((i: number): IAutoMovieRecoveryEventChartInput => charts[i]!),
        "conflict",
        "Chart identity is not unique",
        { authority: id },
      );
    }
  for (const map of [native, endpoints])
    for (const [authority, owner] of map)
      if (owner.conflict) {
        const incident: IAutoMovieRecoveryEventChartInput[] = [
          ...owner.incidents,
        ].map((i: number): IAutoMovieRecoveryEventChartInput => {
          invalid.add(i);
          return charts[i]!;
        });
        reject(
          incident,
          "conflict",
          "Distinct coefficients claim one named boundary owner",
          {
            authority,
            coefficientOccurrences: owner.occurrences,
            incidentDomainOmitted: true,
            unrelatedFiniteChartsRetained: true,
          },
        );
      }
  const candidates: Candidate[] = [];
  for (const [i, chart] of charts.entries()) {
    if (invalid.has(i)) continue;
    try {
      const result:
        | IAutoMovieRecoveryChartPatchBudgetFailure
        | IAutoMovieRecoveryNativeChartCompilation = compileRecoveryNativeNamedChart(
          chart,
          policy,
        );
      if (result.complete) candidates.push({ chart, result });
      else
        reject([chart], "limit", result.reason, {
          requiredPatches: result.requiredPatches,
        });
    } catch (error: unknown) {
      const refusal: IAutoMovieRecoveryRefusal = readRecoveryRefusal(error);
      reject(
        [chart],
        refusal.code,
        "Named chart coefficient construction failed",
        { error: refusal.reason },
      );
    }
  }
  function equal(a: Point, b: Point): boolean {
    return a.x === b.x && a.y === b.y && a.z === b.z;
  }

  interface IConstructedEntryIncident {
    candidate: Candidate;
    net: Point[];
  }

  interface IConstructedEntry {
    net: Point[];
    incidents: IConstructedEntryIncident[];
    conflict: boolean;
  }
  const constructed: Map<string, IConstructedEntry> = new Map();
  for (const candidate of candidates)
    for (const boundary of candidate.result.recipe.boundaryAuthorities!) {
      const net: Point[] = boundary.controlIds.map(
        (id: number): Point => candidate.result.recipe.controls[id]!,
      );

      interface IPriorIncident {
        candidate: Candidate;
        net: Point[];
      }

      interface IPrior {
        net: Point[];
        incidents: IPriorIncident[];
        conflict: boolean;
      }
      const prior: IPrior | undefined = constructed.get(boundary.id);
      if (prior) {
        prior.incidents.push({ candidate, net });
        if (
          !net.every((point: Point, i: number): boolean =>
            equal(point, prior.net[i]!),
          )
        )
          prior.conflict = true;
      } else
        constructed.set(boundary.id, {
          net,
          incidents: [{ candidate, net }],
          conflict: false,
        });
    }
  const conflicted: Set<Candidate> = new Set();
  for (const [authority, owner] of constructed)
    if (owner.conflict) {
      for (const { candidate } of owner.incidents) conflicted.add(candidate);
      reject(
        owner.incidents.map(
          (row: {
            candidate: Candidate;
            net: Point[];
          }): IAutoMovieRecoveryEventChartInput => row.candidate.chart,
        ),
        "conflict",
        "Constructed incident coefficient authority conflict",
        {
          authority,
          incidentCoefficients: owner.incidents.map(
            (row: { candidate: Candidate; net: Point[] }): object => ({
              chart: row.candidate.chart.id,
              coefficients: row.net,
            }),
          ),
        },
      );
    }
  const controls: Point[] = [],
    parent: number[] = [];
  const boundaryOwners: Map<string, number[]> = new Map(),
    sharedEndpoints: Map<string, number> = new Map();

  interface ICompiledItem {
    candidate: Candidate;
    ids: number[];
  }
  const compiled: ICompiledItem[] = [];
  function join(a: number, b: number): void {
    if (!equal(controls[a]!, controls[b]!))
      throw new Error(
        "Distinct constructed coefficients cannot share one index",
      );
    joinDisjointSet(parent, a, b);
  }
  let patchCount: number = 0;
  for (const candidate of candidates) {
    if (conflicted.has(candidate)) continue;
    const recipe: IAutoMovieBicubicAtlasGeometry = candidate.result.recipe;
    if (patchCount + recipe.patches.length > policy.maxTotalPatches) {
      reject([candidate.chart], "limit", "Declared aggregate patch budget");
      continue;
    }
    patchCount += recipe.patches.length;
    const ids: number[] = recipe.controls.map((point: Point): number => {
      const id: number = controls.length;
      controls.push(point);
      parent.push(id);
      return id;
    });
    for (const boundary of recipe.boundaryAuthorities!) {
      const incident: number[] = boundary.controlIds.map(
        (id: number): number => ids[id]!,
      );
      const prior: number[] | undefined = boundaryOwners.get(boundary.id);
      if (prior)
        for (let k: number = 0; k < 4; k++) join(prior[k]!, incident[k]!);
      else boundaryOwners.set(boundary.id, incident);
    }
    for (const endpoint of candidate.result.endpointControlOwners) {
      const incident: number = ids[endpoint.controlId]!,
        prior: number | undefined = sharedEndpoints.get(endpoint.id);
      if (prior !== undefined) join(prior, incident);
      else sharedEndpoints.set(endpoint.id, incident);
    }
    compiled.push({ candidate, ids });
  }
  const finalControls: Point[] = [],
    rootIds: Map<number, number> = new Map();
  function finalId(id: number): number {
    const root: number = findDisjointSet(parent, id);
    let result: number | undefined = rootIds.get(root);
    if (result === undefined) {
      result = finalControls.length;
      rootIds.set(root, result);
      finalControls.push({ ...controls[root]! });
    }
    return result;
  }
  const patches: IAutoMovieBicubicAtlasGeometry["patches"] = [],
    boundaryBindings: IAutoMovieBicubicAtlasGeometry["boundaryBindings"] = [];
  const sourcePieces: IAutoMovieRecoveryFieldComplexPiece[] = [];
  for (const { candidate, ids } of compiled) {
    for (const patch of candidate.result.recipe.patches) {
      const remapped: number[] = patch.controlIds.map((id: number): number =>
        finalId(ids[id]!),
      );
      patches.push({
        ...patch,
        controlIds: remapped,
      });
    }
    boundaryBindings.push(...candidate.result.recipe.boundaryBindings!);
    sourcePieces.push(
      ...candidate.result.sourcePieces.map(
        (
          piece: IAutoMovieRecoveryNativeChartCompilation["sourcePieces"][number],
        ): IAutoMovieRecoveryFieldComplexPiece => ({
          ...piece,
          owningChart: candidate.chart.id,
        }),
      ),
    );
  }
  if (
    new Set(
      patches.map(
        (patch: IAutoMovieBicubicAtlasGeometry["patches"][number]): string =>
          patch.id,
      ),
    ).size !== patches.length
  )
    throw new Error("Patch identities collide across named domains");
  const boundaryAuthorities: NonNullable<
    IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
  > = [...boundaryOwners].map(
    ([id, ids]: [string, number[]]): NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
    >[number] => {
      const mapped: number[] = ids.map(finalId);
      return {
        id,
        controlIds: [mapped[0]!, mapped[1]!, mapped[2]!, mapped[3]!],
      };
    },
  );
  const recipe: IAutoMovieBicubicAtlasGeometry = {
    type: "bicubic-atlas",
    topologyDomain: input.id,
    controls: finalControls,
    patches,
    boundaryAuthorities,
    boundaryBindings,
    tolerance: policy.toleranceMm * METRES_PER_MILLIMETRE,
    maxCells: policy.maxCells,
    cellBudgetPolicy: "retain-coarse",
    maxVertices: policy.maxVertices,
  };
  return noteRecoverySettings(
    {
      recipe,
      sourcePieces,
      unsupported,
      counts: {
        requestedCharts: charts.length,
        compiledCharts: compiled.length,
        patches: patches.length,
        sharedCubicAuthorities: boundaryAuthorities.length,
        controls: finalControls.length,
      },
      coverageComplete: unsupported.length === 0 && input.observationComplete,
      observationComplete: input.observationComplete,
    },
    found,
  );
}

interface IAssembleRecoveryFieldComplexOwnerOccurrence {
  chart: string;
  side: string;
  coefficients: readonly Readonly<AutoMovieVector3Tuple>[];
}
