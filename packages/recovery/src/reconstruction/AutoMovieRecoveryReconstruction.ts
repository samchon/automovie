import {
  AutoMovieEngineBernsteinAlgebra64,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieModel,
  IAutoMovieRealizeBicubicAtlas64,
  IAutoMovieReconstructRecovery,
  IAutoMovieRecoveryAnalyticPublication,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryAnalyticRealizationInput,
  IAutoMovieRecoveryAnnularChart,
  IAutoMovieRecoveryAtlasCompilation,
  IAutoMovieRecoveryAtlasGeneration,
  IAutoMovieRecoveryChartEndpoint,
  IAutoMovieRecoveryChartPatchBudgetFailure,
  IAutoMovieRecoveryChartSourcePiece,
  IAutoMovieRecoveryDomainAddress,
  IAutoMovieRecoveryDomainLedger,
  IAutoMovieRecoveryEndpointControlOwner,
  IAutoMovieRecoveryEventChartInput,
  IAutoMovieRecoveryEventCompilationPolicy,
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
  IAutoMovieRecoveryEventCurveSource,
  IAutoMovieRecoveryEventDomainCompilation,
  IAutoMovieRecoveryFieldComplex,
  IAutoMovieRecoveryFieldComplexInput,
  IAutoMovieRecoveryFieldComplexPiece,
  IAutoMovieRecoveryFieldComplexPolicy,
  IAutoMovieRecoveryInputHashes,
  IAutoMovieRecoveryNamedDomainsDescription,
  IAutoMovieRecoveryNativeChartCompilation,
  IAutoMovieRecoveryNativeCurveOwner,
  IAutoMovieRecoveryNativeEndpoint,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryReconstructedModel,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorRealization,
  IAutoMovieRecoveryUnsupportedDomain,
} from "@automovie/interface";

import { AutoMovieRecoveryEventCurve } from "../observation/AutoMovieRecoveryEventCurve";
import { reconstructRecovery as reconstructRecoveryImplementation } from "../internal/artifact-reconstruction/reconstructRecovery";
import { reconstructRecoveryModel } from "../internal/artifact-reconstruction/reconstructRecoveryModel";

/**
 * Public operations for compiling coefficient charts and reconstructing saved
 * recovery records. Inputs and results use the canonical interface contracts;
 * the namespace is an API container and is not itself callable.
 */
export namespace AutoMovieRecoveryReconstruction {
  /**
   * Bind an analytic coefficient extension to its original saved curve and
   * continuation artifacts. Supply the hashes already established by the
   * caller's byte verification. Replacement curves use millimetres. A hash,
   * identity or ownership conflict throws before publishing a replacement set.
   */
  export function applyAnalyticPublication(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
    publication: IAutoMovieRecoveryAnalyticPublication,
    hashes: IAutoMovieRecoveryInputHashes,
  ): IAutoMovieRecoveryTensorFamiliesInput {
    if (
      !/^[0-9a-f]{40,64}$/i.test(publication.sourceCommit) ||
      publication.curveBundleSha256 !== hashes.curveBundleSha256 ||
      publication.continuationSha256 !== hashes.continuationSha256 ||
      bundle.analyticDomains?.length ||
      bundle.coefficientPublication
    )
      throw new Error(
        "An unused analytic publication must bind both exact original inputs",
      );
    const originals: Map<string, IAutoMovieCubicBezierCurve64> = new Map(),
      ambiguous: Set<string> = new Set();
    for (const section of bundle.loft.sections)
      for (const loop of section.loops) {
        if (originals.has(loop.curve.name)) ambiguous.add(loop.curve.name);
        originals.set(loop.curve.name, loop.curve);
      }
    for (const row of bundle.reports)
      for (const arc of row.open) {
        if (originals.has(arc.curve.name)) ambiguous.add(arc.curve.name);
        originals.set(arc.curve.name, arc.curve);
      }
    const curves: Map<string, IAutoMovieCubicBezierCurve64> = new Map();
    for (const row of publication.curveOverrides) {
      const curve: IAutoMovieCubicBezierCurve64 = row.curve;
      if (
        !originals.has(curve.name) ||
        ambiguous.has(curve.name) ||
        curves.has(curve.name) ||
        curve.type !== "cubicBezier" ||
        curve.unit !== "mm" ||
        curve.phaseUnit !== "normalized" ||
        curve.closed !== originals.get(curve.name)?.closed ||
        !curve.spans.length ||
        curve.phaseIntervals.length !== curve.spans.length ||
        !curve.phaseIntervals.every((width: number): boolean => width > 0) ||
        row.dataUpperEstimateMm < 0 ||
        curve.spans.some(
          (net: AutoMovieCubicBezierControls3): boolean =>
            net.length !== 4 ||
            net.some(
              (point: Readonly<AutoMovieVector3Tuple>): boolean =>
                point.length !== 3,
            ),
        )
      )
        throw new Error(
          "A named override requires unique millimetre cubics and its separate numerical data estimate",
        );
      for (let i: number = 0; i < curve.spans.length; i++)
        if (i > 0 || curve.closed) {
          const a: Readonly<AutoMovieVector3Tuple> =
              curve.spans[(i + curve.spans.length - 1) % curve.spans.length]![3],
            b: Readonly<AutoMovieVector3Tuple> = curve.spans[i]![0];
          if (a.some((x: number, axis: number): boolean => x !== b[axis]))
            throw new Error(
              "A named override must retain exact C0 endpoint authority",
            );
        }
      curves.set(curve.name, curve);
    }
    return {
      ...bundle,
      loft: {
        ...bundle.loft,
        sections: bundle.loft.sections.map(
          (
            section: IAutoMovieRecoveryTensorFamiliesInput["loft"]["sections"][number],
          ): IAutoMovieRecoveryTensorFamiliesInput["loft"]["sections"][number] => ({
            ...section,
            loops: section.loops.map(
              (
                loop: (typeof section.loops)[number],
              ): (typeof section.loops)[number] => ({
                ...loop,
                curve: curves.get(loop.curve.name) ?? loop.curve,
              }),
            ),
          }),
        ),
      },
      reports: bundle.reports.map(
        (
          row: IAutoMovieRecoveryTensorFamiliesInput["reports"][number],
        ): IAutoMovieRecoveryTensorFamiliesInput["reports"][number] => ({
          ...row,
          open: row.open.map(
            (arc: (typeof row.open)[number]): (typeof row.open)[number] => ({
              ...arc,
              curve: curves.get(arc.curve.name) ?? arc.curve,
            }),
          ),
        }),
      ),
      analyticDomains: publication.analyticDomains,
      coefficientPublication: {
        sourceCommit: publication.sourceCommit,
        originalReportsRetained: true,
        overrides: publication.curveOverrides.map(
          (
            row: (typeof publication.curveOverrides)[number],
          ): { curveName: string; dataUpperEstimateMm: number } => ({
            curveName: row.curve.name,
            dataUpperEstimateMm: row.dataUpperEstimateMm,
          }),
        ),
      },
      diagnostics: [
        ...bundle.diagnostics,
        "Original observation-fit reports are retained. Replaced named coefficients have separate numerical PL-data estimates in coefficientPublication; no source-interior, material-phase or embedding qualification follows.",
      ],
    };
  }

  /**
   * Assemble named native Coons charts into connected coefficient components. A
   * complete native cubic owns each boundary identity, while its endpoint names
   * own their original values. Conflicting incidents remain local diagnostics.
   * Supply explicit assembly budgets.
   */
  export function assembleFieldComplex(
    input: IAutoMovieRecoveryFieldComplexInput,
    policy: IAutoMovieRecoveryFieldComplexPolicy,
  ): IAutoMovieRecoveryFieldComplex {
    for (const size of [
      policy.maxCharts,
      policy.maxNativeOwners,
      policy.maxTotalPatches,
      policy.maxPatches,
      policy.maxCells,
      policy.maxVertices,
    ])
      if (size < 1) throw new Error("Chart assembly budgets are required");
    if (!input.id.trim() || policy.toleranceMm <= 0)
      throw new Error(
        "A named complex and positive physical tolerance are required",
      );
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
      reason: string,
      detail?: unknown,
    ): void {
      for (const chart of charts)
        unsupported.push({ id: chart.id, reason, detail });
    }
    const native: Map<string, Owner> = new Map(),
      endpoints: Map<string, Owner> = new Map();
    const invalid: Set<number> = new Set(),
      indices: Map<string, number[]> = new Map();
    const charts: readonly IAutoMovieRecoveryEventChartInput[] = input.charts;
    for (const [i, chart] of charts.entries()) {
      if (i >= policy.maxCharts) {
        invalid.add(i);
        reject([chart], "Declared chart admission budget");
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
              [
                native,
                source.authority,
                AutoMovieRecoveryEventCurve.fullparentControls(source),
              ],
              [
                endpoints,
                source.endpointAuthorities[0],
                [AutoMovieRecoveryEventCurve.fullparentControls(source)[0]],
              ],
              [
                endpoints,
                source.endpointAuthorities[1],
                [AutoMovieRecoveryEventCurve.fullparentControls(source)[3]],
              ],
            ];
            for (const [map, id, net] of declarations) {
              if (
                !id.trim() ||
                net.some(
                  (point: Readonly<AutoMovieVector3Tuple>): boolean =>
                    point.length !== 3,
                )
              )
                throw new Error("An explicit coefficient owner is required");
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
                  throw new Error("Declared native coefficient owner budget");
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
        reject([chart], "Invalid named boundary chart", {
          error: String(error),
        });
      }
    }
    for (const [id, list] of indices)
      if (list.length > 1) {
        for (const i of list) invalid.add(i);
        reject(
          list.map((i: number): IAutoMovieRecoveryEventChartInput => charts[i]!),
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
          | IAutoMovieRecoveryNativeChartCompilation = AutoMovieRecoveryReconstruction.compileNativeNamedChart(
            chart,
            policy,
          );
        if (result.complete) candidates.push({ chart, result });
        else
          reject([chart], result.reason, {
            requiredPatches: result.requiredPatches,
          });
      } catch (error: unknown) {
        reject([chart], "Named chart coefficient construction failed", {
          error: String(error),
        });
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
      parent: number[] = [],
      rank: number[] = [];
    const boundaryOwners: Map<string, number[]> = new Map(),
      sharedEndpoints: Map<string, number> = new Map();

    interface ICompiledItem {
      candidate: Candidate;
      ids: number[];
    }
    const compiled: ICompiledItem[] = [];
    function find(id: number): number {
      let root: number = id;
      while (parent[root] !== root) root = parent[root]!;
      while (parent[id] !== id) {
        const next: number = parent[id]!;
        parent[id] = root;
        id = next;
      }
      return root;
    }
    function join(a: number, b: number): void {
      a = find(a);
      b = find(b);
      if (a === b) return;
      if (!equal(controls[a]!, controls[b]!))
        throw new Error(
          "Distinct constructed coefficients cannot share one index",
        );
      if (rank[a]! < rank[b]!) [a, b] = [b, a];
      parent[b] = a;
      if (rank[a] === rank[b]) rank[a] = rank[a]! + 1;
    }
    let patchCount: number = 0;
    for (const candidate of candidates) {
      if (conflicted.has(candidate)) continue;
      const recipe: IAutoMovieBicubicAtlasGeometry = candidate.result.recipe;
      if (patchCount + recipe.patches.length > policy.maxTotalPatches) {
        reject([candidate.chart], "Declared aggregate patch budget");
        continue;
      }
      patchCount += recipe.patches.length;
      const ids: number[] = recipe.controls.map((point: Point): number => {
        const id: number = controls.length;
        controls.push(point);
        parent.push(id);
        rank.push(0);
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
      const root: number = find(id);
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
      tolerance: policy.toleranceMm * 0.001,
      maxCells: policy.maxCells,
      cellBudgetPolicy: "retain-coarse",
      maxVertices: policy.maxVertices,
      sourceFit: {
        qualified: false,
        maximumResidual: null,
        unqualifiedPatches: patches.map(
          (patch: IAutoMovieBicubicAtlasGeometry["patches"][number]): string =>
            patch.id,
        ),
        diagnostics: [
          "Named chart ownership and finite interpolation do not certify source-interior fidelity, material phase, regularity or embedding.",
        ],
      },
    };
    return {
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
      sourceFitQualified: false,
      embeddingQualified: false,
      sourceTopologyPublic: false,
    };
  }

  /**
   * Compiles a saved bicubic atlas into recipe and generated metre geometry.
   *
   * The recipe model retains the supplied coefficient authority. The generated
   * model contains the Engine mesh when triangles were emitted. Its receipt
   * transfers the native counts, primitive ranges, completeness and
   * approximation qualification. Those two flags describe separate outcomes.
   */
  export function compileAtlas(
    geometry: IAutoMovieBicubicAtlasGeometry,
  ): IAutoMovieRecoveryAtlasCompilation {
    const generated: IAutoMovieRealizeBicubicAtlas64.IResult =
      AutoMovieEngineGeometry.realizeBicubicAtlas64(geometry);
    const base: IAutoMovieModel = {
      id: "recovery.atlas",
      name: null,
      origin: "generated",
      parts: [],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    };
    return {
      recipeModel: {
        ...base,
        parts: [
          {
            id: "recovery.atlas.field",
            name: null,
            geometry,
            material: null,
            attachedBone: null,
            transform: null,
          },
        ],
      },
      compiledModel: {
        ...base,
        parts: generated.mesh.indices!.length
          ? [
              {
                id: "recovery.atlas.field",
                name: null,
                geometry: { type: "mesh", mesh: generated.mesh },
                material: null,
                attachedBone: null,
                transform: null,
              },
            ]
          : [],
      },
      realization: {
        complete: generated.complete,
        approximationQualified: generated.approximationQualified,
        diagnostics: generated.diagnostics,
        counts: generated.counts,
      },
      primitiveRanges: generated.primitiveRanges,
    };
  }

  /**
   * Compile four named oriented cubic sides into a normalized bicubic Coons
   * domain. Coordinates use millimetres. Require exact matching corner
   * coefficients and unchanged native parents. Insufficient patch capacity
   * returns an incomplete result with required count.
   */
  export function compileEventDomain(
    input: IAutoMovieRecoveryEventChartInput,
    policy: IAutoMovieRecoveryEventCompilationPolicy,
  ):
    | IAutoMovieRecoveryChartPatchBudgetFailure
    | IAutoMovieRecoveryEventDomainCompilation {
    for (const size of [policy.maxPatches, policy.maxCells, policy.maxVertices])
      if (size < 1)
        throw new Error("Positive chart compilation budgets are required");
    if (
      !input.id.trim() ||
      (input.winding !== 1 && input.winding !== -1) ||
      policy.toleranceMm <= 0 ||
      policy.toleranceMm * 0.001 <= 0
    )
      throw new Error(
        "A named oriented chart and positive physical tolerance are required",
      );
    const {
      bottom,
      top,
      left,
      right,
    }: IAutoMovieRecoveryEventChartInput["chart"] = input.chart;
    const u: number[] = [...new Set([...AutoMovieRecoveryEventCurve.knots(bottom), ...AutoMovieRecoveryEventCurve.knots(top)])].sort(
      (a: number, b: number): number => a - b,
    );
    const v: number[] = [...new Set([...AutoMovieRecoveryEventCurve.knots(left), ...AutoMovieRecoveryEventCurve.knots(right)])].sort(
      (a: number, b: number): number => a - b,
    );
    const corners: [
      Readonly<AutoMovieVector3Tuple>,
      Readonly<AutoMovieVector3Tuple>,
    ][] = [
      [
        AutoMovieRecoveryEventCurve.controls(bottom.pieces[0]!)[0],
        AutoMovieRecoveryEventCurve.controls(left.pieces[0]!)[0],
      ],
      [
        AutoMovieRecoveryEventCurve.controls(bottom.pieces.at(-1)!)[3],
        AutoMovieRecoveryEventCurve.controls(right.pieces[0]!)[0],
      ],
      [
        AutoMovieRecoveryEventCurve.controls(top.pieces[0]!)[0],
        AutoMovieRecoveryEventCurve.controls(left.pieces.at(-1)!)[3],
      ],
      [
        AutoMovieRecoveryEventCurve.controls(top.pieces.at(-1)!)[3],
        AutoMovieRecoveryEventCurve.controls(right.pieces.at(-1)!)[3],
      ],
    ];
    for (const [a, b] of corners)
      if (!AutoMovieRecoveryEventCurve.same(a, b))
        throw new Error("Chart corners require one exact endpoint authority");
    const requiredPatches: number = (u.length - 1) * (v.length - 1);
    if (requiredPatches > policy.maxPatches)
      return { complete: false, reason: "chart-patch-budget", requiredPatches };
    const recipe: IAutoMovieBicubicAtlasGeometry = {
      type: "bicubic-atlas",
      topologyDomain: input.id,
      controls: [],
      patches: [],
      boundaryAuthorities: [],
      boundaryBindings: [],
      tolerance: policy.toleranceMm * 0.001,
      maxCells: policy.maxCells,
      cellBudgetPolicy: "retain-coarse",
      maxVertices: policy.maxVertices,
      sourceFit: {
        qualified: false,
        maximumResidual: null,
        unqualifiedPatches: [],
        diagnostics: [
          "Boundary curves retain separate observation provenance. Coons interiors and abstract annular correspondence have no original-surface fidelity or embedding certificate.",
        ],
      },
    };
    const authorities: Map<string, [number, number, number, number]> = new Map();
    const curves: Map<string, readonly Readonly<AutoMovieVector3Tuple>[]> =
      new Map();
    const endpoints: Map<string, IAutoMovieRecoveryChartEndpoint> = new Map();
    const sourcePieces: IAutoMovieRecoveryChartSourcePiece[] = [];
    let maximumConstructedSharedEndpointDifferenceMm: number = 0;
    function add(p: Readonly<AutoMovieVector3Tuple>): number {
      const id: number = recipe.controls.length;
      recipe.controls.push({
        x: p[0] * 0.001,
        y: p[1] * 0.001,
        z: p[2] * 0.001,
      });
      return id;
    }
    function mix(
      a: Readonly<AutoMovieVector3Tuple>,
      b: Readonly<AutoMovieVector3Tuple>,
      t: number,
    ): Readonly<AutoMovieVector3Tuple> {
      return AutoMovieEngineBernsteinAlgebra64.value([[...a], [...b]], t);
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
      const p: IAutoMovieRecoveryEventCurvePiece = AutoMovieRecoveryEventCurve.piece(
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
      const net: AutoMovieCubicBezierControls3 = AutoMovieRecoveryEventCurve.controls(
        p,
        policy.nativeParentBindings,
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
              Math.hypot(
                owner.position[0] - point[0],
                owner.position[1] - point[1],
                owner.position[2] - point[2],
              ),
            );
            if (!AutoMovieRecoveryEventCurve.same(owner.position, point))
              throw new Error(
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
          AutoMovieRecoveryEventCurve.same(point, curves.get(key)![i]!),
        )
      )
        throw new Error(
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
    const c00: Readonly<AutoMovieVector3Tuple> = AutoMovieRecoveryEventCurve.controls(
      bottom.pieces[0]!,
    )[0],
      c10: Readonly<AutoMovieVector3Tuple> = AutoMovieRecoveryEventCurve.controls(
        bottom.pieces.at(-1)!,
      )[3],
      c01: Readonly<AutoMovieVector3Tuple> = AutoMovieRecoveryEventCurve.controls(
        top.pieces[0]!,
      )[0],
      c11: Readonly<AutoMovieVector3Tuple> = AutoMovieRecoveryEventCurve.controls(
        top.pieces.at(-1)!,
      )[3];
    const slots: number[][] = [
      [0, 1, 2, 3],
      [3, 7, 11, 15],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
    ];
    for (let j: number = 0; j < v.length - 1; j++)
      for (let i: number = 0; i < u.length - 1; i++) {
        const b: IAutoMovieRecoveryEventCurvePiece = cellPiece(
          bottom,
          u[i]!,
          u[i + 1]!,
        ),
          t: IAutoMovieRecoveryEventCurvePiece = cellPiece(
            top,
            u[i]!,
            u[i + 1]!,
          );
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
              policy.nativeParentBindings && x === 0
                ? u[i]!
                : policy.nativeParentBindings && x === 3
                  ? u[i + 1]!
                  : u[i]! + ((u[i + 1]! - u[i]!) * x) / 3;
            const V: number =
              policy.nativeParentBindings && y === 0
                ? v[j]!
                : policy.nativeParentBindings && y === 3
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
        function edge(side: 0 | 1 | 2 | 3): Readonly<AutoMovieVector3Tuple>[] {
        return slots[side]!.map(
          (slot: number): Readonly<AutoMovieVector3Tuple> => net[slot]!,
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
        for (let side: number = 0; side < 4; side++)
          for (let k: number = 0; k < 4; k++)
            patch.controlIds[slots[side]![k]!] = ids[side]![k]!;
        sourcePieces.push({
          patch: id,
          chart: [u[i]!, u[i + 1]!, v[j]!, v[j + 1]!],
          boundaryCoefficientSources: [b.source, r.source, t.source, l.source],
        });
      }
    recipe.sourceFit!.unqualifiedPatches = recipe.patches.map(
      (patch: IAutoMovieBicubicAtlasGeometry["patches"][number]): string =>
        patch.id,
    );
    if (input.winding === -1) {
      for (const patch of recipe.patches)
        patch.controlIds = Array.from(
          { length: 4 },
          (_: unknown, j: number): number[] =>
            patch.controlIds.slice(4 * j, 4 * j + 4).reverse(),
        ).flat();
      for (const binding of recipe.boundaryBindings!) {
        if (binding.side === 0 || binding.side === 2)
          [binding.start, binding.end] = [binding.end, binding.start];
        else binding.side = binding.side === 1 ? 3 : 1;
      }
    }
    return {
      complete: true,
      recipe,
      sourcePieces,
      u,
      v,
      maximumConstructedSharedEndpointDifferenceMm,
    };
  }

  /**
   * Compile one named chart while retaining its complete native boundary owners
   * and the oriented intervals used by each patch. The tensor partition belongs
   * to this chart. An incomplete local compile remains incomplete.
   */
  export function compileNativeNamedChart(
    input: IAutoMovieRecoveryEventChartInput,
    policy: IAutoMovieRecoveryEventCompilationPolicy,
  ):
    | IAutoMovieRecoveryChartPatchBudgetFailure
    | IAutoMovieRecoveryNativeChartCompilation {
    const result:
      | IAutoMovieRecoveryChartPatchBudgetFailure
      | IAutoMovieRecoveryEventDomainCompilation = AutoMovieRecoveryReconstruction.compileEventDomain(
        input,
        {
          ...policy,
          nativeParentBindings: true,
        },
      );
    if (!result.complete) return result;
    const recipe: IAutoMovieBicubicAtlasGeometry = result.recipe;
    const parent: number[] = recipe.controls.map(
      (
        _: IAutoMovieBicubicAtlasGeometry["controls"][number],
        i: number,
      ): number => i,
    );
    const rank: number[] = recipe.controls.map((): number => 0);
    const parents: Map<string, AutoMovieCubicBezierControls3> = new Map();
    for (const arc of [
      input.chart.bottom,
      input.chart.top,
      input.chart.left,
      input.chart.right,
    ])
      for (const p of arc.pieces) {
        const prior: AutoMovieCubicBezierControls3 | undefined = parents.get(
          p.source.authority,
        );
        if (
          prior &&
          !AutoMovieRecoveryEventCurve.fullparentControls(p.source).every(
            (point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
              AutoMovieRecoveryEventCurve.same(point, prior[i]!),
          )
        )
          throw new Error(
            "One native cubic authority has distinct raw coefficients",
          );
        parents.set(
          p.source.authority,
          AutoMovieRecoveryEventCurve.fullparentControls(p.source),
        );
      }
    const owners: Map<string, IAutoMovieRecoveryNativeCurveOwner> = new Map();
    const endpoints: Map<string, IAutoMovieRecoveryNativeEndpoint> = new Map();
    function find(id: number): number {
      let root: number = id;
      while (parent[root] !== root) root = parent[root]!;
      while (parent[id] !== id) {
        const next: number = parent[id]!;
        parent[id] = root;
        id = next;
      }
      return root;
    }
    function join(a: number, b: number): void {
      a = find(a);
      b = find(b);
      if (a === b) return;
      const x: IAutoMovieBicubicAtlasGeometry["controls"][number] =
          recipe.controls[a]!,
        y: IAutoMovieBicubicAtlasGeometry["controls"][number] =
          recipe.controls[b]!;
      if (x.x !== y.x || x.y !== y.y || x.z !== y.z)
        throw new Error(
          "Native endpoint values differ from their declared chart corner",
        );
      if (rank[a]! < rank[b]!) [a, b] = [b, a];
      parent[b] = a;
      if (rank[a] === rank[b]) rank[a] = rank[a]! + 1;
    }
    function add(point: Readonly<AutoMovieVector3Tuple>): number {
      const id: number = recipe.controls.length;
      recipe.controls.push({
        x: point[0] * 0.001,
        y: point[1] * 0.001,
        z: point[2] * 0.001,
      });
      parent.push(id);
      rank.push(0);
      return id;
    }
    function native(
      source: IAutoMovieRecoveryEventCurveSource,
    ): IAutoMovieRecoveryNativeCurveOwner {
      const nativeNet: AutoMovieCubicBezierControls3 =
        AutoMovieRecoveryEventCurve.fullparentControls(source);
      if (
        !source.authority.trim() ||
        nativeNet.length !== 4 ||
        nativeNet.some(
          (point: Readonly<AutoMovieVector3Tuple>): boolean => point.length !== 3,
        ) ||
        source.endpointAuthorities.length !== 2
      )
        throw new Error(
          "A native cubic needs a name, four controls and two endpoint names",
        );
      if (
        source.start < 0 ||
        source.start > 1 ||
        source.end < 0 ||
        source.end > 1 ||
        source.start === source.end
      )
        throw new Error(
          "A native occurrence needs a nonempty oriented interval within zero and one",
        );
      let owner: IAutoMovieRecoveryNativeCurveOwner | undefined = owners.get(
        source.authority,
      );
      if (!owner) {
        const ids: number[] = nativeNet.map(add);
        owner = {
          id: source.authority,
          controlIds: [ids[0]!, ids[1]!, ids[2]!, ids[3]!],
          net: nativeNet,
        };
        owners.set(owner.id, owner);
      } else if (
        !nativeNet.every(
          (point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
            AutoMovieRecoveryEventCurve.same(point, owner!.net[i]!),
        )
      )
        throw new Error("One native cubic authority has distinct coefficients");
      for (const [k, name] of [
        [0, source.endpointAuthorities[0]],
        [3, source.endpointAuthorities[1]],
      ] as const) {
        if (!name.trim())
          throw new Error("A native endpoint requires an explicit name");
        const prior: IAutoMovieRecoveryNativeEndpoint | undefined =
          endpoints.get(name);
        if (prior) {
          if (!AutoMovieRecoveryEventCurve.same(prior.position, nativeNet[k]))
            throw new Error(
              "One native endpoint authority has distinct raw coefficients",
            );
          join(prior.controlId, owner.controlIds[k]);
        } else
          endpoints.set(name, {
            position: nativeNet[k],
            controlId: owner.controlIds[k],
          });
      }
      return owner;
    }
    const slots: number[][] = [
      [0, 1, 2, 3],
      [3, 7, 11, 15],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
    ];
    const bindings: NonNullable<
      IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
    > = [];
    for (let i: number = 0; i < recipe.patches.length; i++) {
      const patch: IAutoMovieBicubicAtlasGeometry["patches"][number] =
          recipe.patches[i]!,
        row: (typeof result.sourcePieces)[number] = result.sourcePieces[i]!;
      const [a, b, c, d]: [number, number, number, number] = row.chart;
      const sides: [0 | 1 | 2 | 3, boolean][] = [
        [0, c === 0],
        [2, d === 1],
        [3, a === 0],
        [1, b === 1],
      ];
      for (const [originalSide, external] of sides) {
        if (!external) continue;
        const occurrence: IAutoMovieRecoveryEventCurveSource =
          row.boundaryCoefficientSources[originalSide]!;
        const net: AutoMovieCubicBezierControls3 | undefined = parents.get(
          occurrence.authority,
        );
        if (!net)
          throw new Error(
            "A compiled boundary interval has no original native parent",
          );
        const source: IAutoMovieRecoveryEventCurveSource = occurrence;
        const owner: IAutoMovieRecoveryNativeCurveOwner = native(source);
        let side: 0 | 1 | 2 | 3 = originalSide,
          start: number = source.start,
          end: number = source.end;
        if (input.winding === -1) {
          if (side === 0 || side === 2) [start, end] = [end, start];
          else side = side === 1 ? 3 : 1;
        }
        bindings.push({
          patch: patch.id,
          side,
          authority: owner.id,
          start,
          end,
          normalFan: patch.id,
        });
        for (const [k, phase] of [
          [0, start],
          [3, end],
        ] as const)
          if (phase === 0 || phase === 1)
            join(
              patch.controlIds[slots[side]![k]!]!,
              owner.controlIds[phase === 0 ? 0 : 3],
            );
      }
    }
    recipe.boundaryAuthorities = [...owners.values()].map(
      (
        owner: IAutoMovieRecoveryNativeCurveOwner,
      ): NonNullable<
        IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
      >[number] => ({
        id: owner.id,
        controlIds: owner.controlIds,
      }),
    );
    recipe.boundaryBindings = bindings;
    const compact: Map<number, number> = new Map(),
      controls: IAutoMovieBicubicAtlasGeometry["controls"] = [];
    function id(value: number): number {
      const root: number = find(value);
      if (!compact.has(root)) {
        compact.set(root, controls.length);
        controls.push(recipe.controls[root]!);
      }
      return compact.get(root)!;
    }
    for (const patch of recipe.patches)
      patch.controlIds = patch.controlIds.map(id);
    for (const owner of recipe.boundaryAuthorities)
      owner.controlIds = [
        id(owner.controlIds[0]),
        id(owner.controlIds[1]),
        id(owner.controlIds[2]),
        id(owner.controlIds[3]),
      ];
    const endpointControlOwners: IAutoMovieRecoveryEndpointControlOwner[] = [
      ...endpoints,
    ].map(
      ([name, endpoint]: [
        string,
        IAutoMovieRecoveryNativeEndpoint,
      ]): IAutoMovieRecoveryEndpointControlOwner => ({
        id: name,
        controlId: id(endpoint.controlId),
      }),
    );
    recipe.controls = controls;
    return {
      ...result,
      recipe,
      endpointControlOwners,
      representation: "native-parent-local-partial-bindings-v1",
      chartDirectionU: input.winding === -1 ? -1 : 1,
    };
  }

  /**
   * Bind two named closed paths to one shared periodic seam. Keep the full
   * three-dimensional millimetre paths and the explicit seam identity.
   * Incompatible path or endpoint authority throws.
   */
  export function prepareAnnularChart(
    bottom: IAutoMovieRecoveryEventCurveArc,
    top: IAutoMovieRecoveryEventCurveArc,
    id: string,
  ): IAutoMovieRecoveryAnnularChart {
    AutoMovieRecoveryEventCurve.knots(bottom);
    AutoMovieRecoveryEventCurve.knots(top);
    if (
      !id.trim() ||
      !AutoMovieRecoveryEventCurve.same(
        AutoMovieRecoveryEventCurve.controls(bottom.pieces[0]!)[0],
        AutoMovieRecoveryEventCurve.controls(bottom.pieces.at(-1)!)[3],
      ) ||
      !AutoMovieRecoveryEventCurve.same(AutoMovieRecoveryEventCurve.controls(top.pieces[0]!)[0], AutoMovieRecoveryEventCurve.controls(top.pieces.at(-1)!)[3])
    )
      throw new Error(
        "An annular chart requires named, exactly closed boundary paths",
      );
    const seam: IAutoMovieRecoveryEventCurveArc = AutoMovieRecoveryEventCurve.line(
      AutoMovieRecoveryEventCurve.controls(bottom.pieces[0]!)[0],
      AutoMovieRecoveryEventCurve.controls(top.pieces[0]!)[0],
      `${id}.periodic-seam`,
    );
    for (const [index, arc] of [
      [0, bottom],
      [1, top],
    ] as const) {
      const authority: string | null = AutoMovieRecoveryEventCurve.endpointAuthority(
        arc.pieces[0]!,
        0,
      );
      if (authority !== null)
        seam.pieces[0]!.source.endpointAuthorities[index] = authority;
    }
    return { bottom, top, left: seam, right: seam, periodic: true };
  }

  /**
   * Realize admitted named analytic domains from saved curve coefficients and a
   * continuation graph. Preserve each finite result, including a partial atlas
   * with explicit omissions. If a claim is invalid or repeated, leave that
   * domain with its original saved operator.
   */
  export function realizeAnalyticDomains(
    bundle: IAutoMovieRecoveryAnalyticRealizationInput,
    graph?: IAutoMovieRecoveryOpenContinuation | undefined,
  ): IAutoMovieRecoveryAnalyticRealization {
    const result: IAutoMovieRecoveryAnalyticRealization = {
      parts: [],
      construction: [],
      closedGroups: new Map(),
      openPairs: new Map(),
      openUnresolved: new Map(),
      reports: [],
    };
    if (!bundle.analyticDomains?.length) return result;
    const curves: Map<
        string,
        IAutoMovieContourLoft64.ISection["loops"][number]["curve"]
      > = new Map(),
      ambiguous: Set<string> = new Set();
    function register(
      curve: IAutoMovieContourLoft64.ISection["loops"][number]["curve"],
    ): void {
      const name: string = curve.name;
      if (curves.has(name)) ambiguous.add(name);
      else curves.set(name, curve);
    }
    for (const section of bundle.loft.sections)
      for (const loop of section.loops) register(loop.curve);
    for (const row of bundle.reports)
      for (const arc of row.open) register(arc.curve);
    const occupied: Set<string> = new Set(
      (bundle.tensorFamilies ?? []).flatMap(
        (family: NonNullable<typeof bundle.tensorFamilies>[number]): string[] =>
          family.replacedGroups.map(
            (address: (typeof family.replacedGroups)[number]): string =>
              `c:${address.interval}:${address.group}`,
          ),
      ),
    );
    const claims: Map<string, number[]> = new Map(),
      invalid: Map<number, string[]> = new Map(),
      names: Map<string, number[]> = new Map();
    function refuse(index: number, message: string): void {
      const rows: string[] = invalid.get(index) ?? [];
      rows.push(message);
      invalid.set(index, rows);
    }
    function claim(index: number, key: string): void {
      const rows: number[] = claims.get(key) ?? [];
      rows.push(index);
      claims.set(key, rows);
      if (occupied.has(key))
        refuse(index, `Occurrence already belongs to a tensor family: ${key}`);
    }
    for (const [index, domain] of bundle.analyticDomains.entries()) {
      try {
        if (!domain.id || domain.geometry.topologyDomain !== domain.id)
          throw new Error(
            "A named analytic domain requires complete ownership and qualification records",
          );
        const named: number[] = names.get(domain.id) ?? [];
        named.push(index);
        names.set(domain.id, named);
        const ports: Set<string> = new Set(
          domain.ports.map((port: (typeof domain.ports)[number]): string => {
            if (
              !curves.has(port.curveName) ||
              ambiguous.has(port.curveName) ||
              (port.side !== "lower" && port.side !== "upper")
            )
              throw new Error("A port must name a saved lower or upper curve");
            return `${port.side}:${port.curveName}`;
          }),
        );
        function need(name: string | undefined, side: "lower" | "upper"): void {
          if (!name || !ports.has(`${side}:${name}`))
            throw new Error(
              "A delegated occurrence lacks a complete named port inventory",
            );
        }
        for (const address of domain.closedGroups) {
          const group:
            | IAutoMovieContourLoft64.IInterval["groups"][number]
            | undefined =
            bundle.loft.intervals?.[address.interval]?.groups[address.group];
          if (address.interval < 0 || address.group < 0 || !group)
            throw new Error("Closed analytic ownership addresses no saved group");
          for (const id of group.before)
            need(
              bundle.loft.sections[address.interval]?.loops[id]?.curve.name,
              "lower",
            );
          for (const id of group.after)
            need(
              bundle.loft.sections[address.interval + 1]?.loops[id]?.curve.name,
              "upper",
            );
          claim(index, `c:${address.interval}:${address.group}`);
        }
        for (const address of domain.openPairs) {
          const pair:
            | IAutoMovieRecoveryOpenContinuation["intervals"][number]["pairs"][number]
            | undefined = graph?.intervals[address.interval]?.pairs[address.pair];
          if (address.interval < 0 || address.pair < 0 || !pair)
            throw new Error(
              "Open analytic ownership requires its saved continuation pair",
            );
          need(
            bundle.reports[address.interval]?.open[pair.before]?.curve.name,
            "lower",
          );
          need(
            bundle.reports[address.interval + 1]?.open[pair.after]?.curve.name,
            "upper",
          );
          claim(index, `p:${address.interval}:${address.pair}`);
        }
        for (const address of domain.openUnresolved) {
          const group:
            | IAutoMovieRecoveryOpenContinuation["intervals"][number]["unresolved"][number]
            | undefined =
            graph?.intervals[address.interval]?.unresolved[address.group];
          if (address.interval < 0 || address.group < 0 || !group)
            throw new Error(
              "Event ownership requires its entire saved unresolved projection group",
            );
          for (const id of group.before)
            need(bundle.reports[address.interval]?.open[id]?.curve.name, "lower");
          for (const id of group.after)
            need(
              bundle.reports[address.interval + 1]?.open[id]?.curve.name,
              "upper",
            );
          claim(index, `u:${address.interval}:${address.group}`);
        }
        const authorities: Map<
          string,
          NonNullable<typeof domain.geometry.boundaryAuthorities>[number]
        > = new Map(
          (domain.geometry.boundaryAuthorities ?? []).map(
            (
              owner: NonNullable<
                typeof domain.geometry.boundaryAuthorities
              >[number],
            ): [
              string,
              NonNullable<typeof domain.geometry.boundaryAuthorities>[number],
            ] => [owner.id, owner],
          ),
        );
        if (
          authorities.size !== (domain.geometry.boundaryAuthorities?.length ?? 0)
        )
          throw new Error("Native authority identity is not unique");
        const bound: Set<string> = new Set();
        for (const binding of domain.curveBindings) {
          const curve:
            | IAutoMovieContourLoft64.ISection["loops"][number]["curve"]
            | undefined = curves.get(binding.curveName);
          const key: string = `${binding.curveName}:${binding.span}`;
          if (
            !curve ||
            curve.unit !== "mm" ||
            binding.span < 0 ||
            bound.has(key) ||
            !domain.ports.some(
              (port: (typeof domain.ports)[number]): boolean =>
                port.curveName === binding.curveName,
            )
          )
            throw new Error(
              "A binding requires one saved millimetre curve span and named port",
            );
          bound.add(key);
          const saved: readonly (readonly number[])[] | undefined = curves.get(
            binding.curveName,
          )?.spans[binding.span],
            owner:
              | NonNullable<typeof domain.geometry.boundaryAuthorities>[number]
              | undefined = authorities.get(binding.authority);
          if (!saved || !owner || owner.controlIds.length !== 4)
            throw new Error("A native named curve binding is absent");
          for (let k: number = 0; k < 4; k++) {
            const point: (typeof domain.geometry.controls)[number] | undefined =
              domain.geometry.controls[owner.controlIds[k]!];
            if (
              owner.controlIds[k]! < 0 ||
              !point ||
              saved[k]![0]! * 0.001 !== point.x ||
              saved[k]![1]! * 0.001 !== point.y ||
              saved[k]![2]! * 0.001 !== point.z
            )
              throw new Error(
                "Native analytic coefficients differ from their saved curve's forward unit authority",
              );
          }
        }
        for (const port of domain.ports)
          for (
            let span: number = 0;
            span < curves.get(port.curveName)!.spans.length;
            span++
          )
            if (!bound.has(`${port.curveName}:${span}`))
              throw new Error(
                "Every saved port span requires its native coefficient binding",
              );
      } catch (error: unknown) {
        refuse(index, error instanceof Error ? error.message : String(error));
      }
    }
    for (const [key, indices] of claims)
      if (indices.length > 1)
        for (const index of indices)
          refuse(index, `Multiple analytic owners claim ${key}`);
    for (const [name, indices] of names)
      if (indices.length > 1)
        for (const index of indices)
          refuse(index, `Analytic identity is not unique: ${name}`);
    for (const [index, domain] of bundle.analyticDomains.entries()) {
      const diagnostics: string[] = invalid.get(index) ?? [];
      if (diagnostics.length) {
        result.reports.push({
          id: domain?.id ?? `invalid-analytic-${index}`,
          admitted: false,
          complete: false,
          approximationQualified: false,
          observationComplete: domain?.observationComplete === true,
          unrepresentedDomains: domain.unrepresentedDomains,
          diagnostics,
          primitiveRanges: [],
        });
        continue;
      }
      try {
        const generated: IAutoMovieRecoveryAtlasGeneration =
          AutoMovieEngineGeometry.realizeBicubicAtlas64(domain.geometry);
        if (generated.mesh.indices!.length)
          result.parts.push({
            id: domain.id,
            name: null,
            material: null,
            attachedBone: null,
            transform: null,
            geometry: { type: "mesh", mesh: generated.mesh },
          });
        for (const address of domain.closedGroups)
          result.closedGroups.set(
            `${address.interval}:${address.group}`,
            domain.id,
          );
        for (const address of domain.openPairs)
          result.openPairs.set(`${address.interval}:${address.pair}`, domain.id);
        for (const address of domain.openUnresolved)
          result.openUnresolved.set(
            `${address.interval}:${address.group}`,
            domain.id,
          );
        result.reports.push({
          id: domain.id,
          admitted: true,
          complete: generated.complete,
          approximationQualified: generated.approximationQualified,
          observationComplete: domain?.observationComplete === true,
          unrepresentedDomains: domain.unrepresentedDomains,
          diagnostics: generated.diagnostics,
          primitiveRanges: generated.primitiveRanges,
        });
        for (const owner of domain.geometry.boundaryAuthorities ?? []) {
          const points: [number, number, number][] = [];
          for (const id of owner.controlIds) {
            const point: (typeof domain.geometry.controls)[number] | undefined =
              domain.geometry.controls[id];
            if (point) points.push([point.x, point.y, point.z]);
          }
          if (points.length === 4)
            result.construction.push({
              id: `${domain.id}.native.${owner.id}`,
              closed: false,
              points,
            });
          else
            result.reports
              .at(-1)!
              .diagnostics.push(
                `Invalid native control polygon omitted from construction: ${owner.id}`,
              );
        }
      } catch (error: unknown) {
        result.reports.push({
          id: domain?.id ?? `invalid-analytic-${index}`,
          admitted: false,
          complete: false,
          approximationQualified: false,
          observationComplete: domain?.observationComplete === true,
          unrepresentedDomains: domain.unrepresentedDomains,
          diagnostics: [error instanceof Error ? error.message : String(error)],
          primitiveRanges: [],
        });
      }
    }
    return result;
  }

  /**
   * Realize declared ordinary curve families as Engine analytic tensors. Source
   * coefficients and endpoint ownership are in millimetres. Convert generated
   * controls and endpoint values together to metres. Incompatible or
   * conflicting ownership remains explicit.
   */
  export function realizeTensorFamilies(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
  ): IAutoMovieRecoveryTensorRealization {
    if (!bundle.tensorFamilies?.length)
      return {
        parts: [],
        construction: [],
        replacements: new Map(),
        reports: [],
      };
    const curves: Map<
      string,
      IAutoMovieContourLoft64.ISection["loops"][number]["curve"]
    > = new Map();
    for (const section of bundle.loft.sections)
      for (const loop of section.loops) {
        const name: string = loop.curve.name;
        if (curves.has(name))
          throw new Error("One saved curve name has multiple coefficient owners");
        curves.set(name, loop.curve);
      }
    const replacements: Map<string, string> = new Map(),
      names: Set<string> = new Set();
    for (const family of bundle.tensorFamilies ?? []) {
      if (
        names.has(family.id) ||
        family.geometry.topologyDomain !== family.id ||
        family.boundaries.length !== 2 ||
        !family.replacedGroups.length
      )
        throw new Error(
          "Unique tensor family identities, an ordinary chain and both end-curve bindings required",
        );
      names.add(family.id);
      const ordered: (typeof family.replacedGroups)[number][] = [
        ...family.replacedGroups,
      ].sort(
        (
          a: (typeof family.replacedGroups)[number],
          b: (typeof family.replacedGroups)[number],
        ): number => a.interval - b.interval,
      );
      let previous: IRealizeRecoveryTensorFamiliesPrevious | undefined;
      for (const address of family.replacedGroups) {
        const group:
          | IAutoMovieContourLoft64.IInterval["groups"][number]
          | undefined =
          bundle.loft.intervals?.[address.interval]?.groups[address.group];
        const key: string = `${address.interval}:${address.group}`;
        if (
          !group?.supported ||
          group.before.length !== 1 ||
          group.after.length !== 1 ||
          replacements.has(key)
        )
          throw new Error(
            "Tensor families must partition supported ordinary groups without duplicate ownership",
          );
        replacements.set(key, family.id);
      }
      for (const address of ordered) {
        const interval: IAutoMovieContourLoft64.IInterval =
          bundle.loft.intervals![address.interval]!;
        const group: IAutoMovieContourLoft64.IInterval["groups"][number] =
          interval.groups[address.group]!;
        if (
          bundle.loft.sections[address.interval]!.loops[group.before[0]!]!
            .winding !==
          bundle.loft.sections[address.interval + 1]!.loops[group.after[0]!]!
            .winding
        )
          throw new Error(
            "An ordinary tensor family requires compatible material winding on both banks",
          );
        if (
          previous &&
          (address.interval !== previous.interval + 1 ||
            group.before[0] !== previous.after)
        )
          throw new Error(
            "A tensor family must own one consecutive ordinary contour chain",
          );
        if (
          bundle.loft.events.some(
            (event: IAutoMovieContourLoft64.IEvent): boolean =>
              event.beforeMm === interval.beforeMm &&
              event.afterMm === interval.afterMm &&
              (event.before.includes(group.before[0]!) ||
                event.after.includes(group.after[0]!)),
          )
        )
          throw new Error(
            "A critical event cannot be delegated to an ordinary tensor family",
          );
        previous = { interval: address.interval, after: group.after[0]! };
      }
      const first: (typeof ordered)[number] = ordered[0]!,
        last: (typeof ordered)[number] = ordered.at(-1)!;
      const ends: string[] = [
        bundle.loft.sections[first.interval]!.loops[
          bundle.loft.intervals![first.interval]!.groups[first.group]!.before[0]!
        ]!.curve.name,
        bundle.loft.sections[last.interval + 1]!.loops[
          bundle.loft.intervals![last.interval]!.groups[last.group]!.after[0]!
        ]!.curve.name,
      ];
      if (
        new Set(
          family.boundaries.map(
            (boundary: (typeof family.boundaries)[number]): string =>
              boundary.curveName,
          ),
        ).size !== 2 ||
        family.boundaries.some(
          (boundary: (typeof family.boundaries)[number]): boolean =>
            !ends.includes(boundary.curveName),
        )
      )
        throw new Error(
          "Tensor boundary bindings must name the actual first and last delegated curves",
        );
      for (const boundary of family.boundaries) {
        const curve:
          | IAutoMovieContourLoft64.ISection["loops"][number]["curve"]
          | undefined = curves.get(boundary.curveName);
        if (
          !curve ||
          !curve.closed ||
          curve.unit !== "mm" ||
          curve.phaseUnit !== "normalized" ||
          curve.spans.length !== boundary.controlIds.length ||
          curve.phaseIntervals.length !== boundary.phaseIntervals.length ||
          curve.phaseIntervals.some(
            (width: number, i: number): boolean =>
              width !== boundary.phaseIntervals[i],
          )
        )
          throw new Error(
            "Tensor end curve and saved contour authority disagree",
          );
        for (let span: number = 0; span < boundary.controlIds.length; span++) {
          if (boundary.controlIds[span]!.length !== 4)
            throw new Error("A tensor end span requires four coefficient IDs");
          for (let k: number = 0; k < 4; k++) {
            const id: number = boundary.controlIds[span]![k]!;
            const point: (typeof family.geometry.controls)[number] | undefined =
              family.geometry.controls[id];
            const saved: readonly number[] = curve.spans[span]![k]!;
            if (
              id < 0 ||
              !point ||
              saved[0] * 0.001 !== point.x ||
              saved[1] * 0.001 !== point.y ||
              saved[2] * 0.001 !== point.z
            )
              throw new Error(
                "Tensor endpoint coefficients do not share the published curve's forward unit authority",
              );
          }
        }
      }
    }
    const parts: IAutoMovieModel["parts"] = [],
      construction: IAutoMovieRecoveryTensorRealization["construction"] = [];
    const reports: IAutoMovieRecoveryTensorRealization["reports"] = [];
    for (const family of bundle.tensorFamilies ?? []) {
      const generated: IAutoMovieRecoveryAtlasGeneration =
        AutoMovieEngineGeometry.realizeBicubicAtlas64(family.geometry);
      if (generated.mesh.indices!.length)
        parts.push({
          id: family.id,
          name: null,
          geometry: { type: "mesh", mesh: generated.mesh },
          material: null,
          attachedBone: null,
          transform: null,
        });
      reports.push({
        id: family.id,
        delegatedGroups: family.replacedGroups.map(
          (
            address: (typeof family.replacedGroups)[number],
          ): { interval: number; group: number } => ({
            interval: address.interval,
            group: address.group,
          }),
        ),
        endCurves: family.boundaries.map(
          (boundary: (typeof family.boundaries)[number]): string =>
            boundary.curveName,
        ),
        complete: generated.complete,
        approximationQualified: generated.approximationQualified,
        counts: generated.counts,
        primitiveRanges: generated.primitiveRanges,
        diagnostics: generated.diagnostics,
      });
      const lines: Set<string> = new Set();
      for (const patch of family.geometry.patches)
        for (let direction: number = 0; direction < 2; direction++)
          for (let row: number = 0; row < 4; row++) {
            const ids: number[] = [0, 1, 2, 3].map(
              (k: number): number =>
                patch.controlIds[direction === 0 ? row * 4 + k : k * 4 + row]!,
            );
            const key: string = ids.join(":");
            if (lines.has(key)) continue;
            lines.add(key);
            construction.push({
              id: `${family.id}.control-net.${patch.id}.${direction}.${row}`,
              closed: false,
              points: ids.map((id: number): [number, number, number] => {
                const p: (typeof family.geometry.controls)[number] =
                  family.geometry.controls[id]!;
                return [p.x, p.y, p.z];
              }),
            });
          }
    }
    return { parts, construction, replacements, reports };
  }

  /**
   * Reconstruct a saved cubic bundle using the declared legacy reconstruction
   * operator. Hermite curves use their saved phase widths when converted to
   * Bernstein. Unsupported coverage produces `partial`; input refusal, callback
   * failure and cooperative cancellation publish diagnostics without a
   * generated model.
   */
  export function reconstructModel(
    input: IAutoMovieReconstructRecovery.IModelInput,
    options: IAutoMovieRecoveryOptions = {},
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryReconstructedModel> {
    return reconstructRecoveryModel(input, options);
  }

  /**
   * Describe how declared domain identities map to the actual reconstruction
   * result. Preserve the original group ordering. Match legacy ranges only
   * through unique exact saved scalar brackets. Unobserved or ambiguous
   * ownership remains unknown.
   */
  export function describeDomains(
    input: IAutoMovieRecoveryTensorFamiliesInput,
    result: IAutoMovieRecoveryReconstruction,
  ): IAutoMovieRecoveryDomainLedger {
    type Member = IAutoMovieRecoveryDomainLedger["members"][number];
    const named: IAutoMovieRecoveryNamedDomainsDescription.IResult =
      AutoMovieRecoveryReconstruction.describeNamedDomains(input, result);
    const members: Member[] = named.members;
    const owners: Map<string, string> = named.owners;
    const diagnostics: string[] = named.diagnostics;
    const ranges: Map<string, Member["emitted"]> = new Map();
    const intervals: Map<string, number[]> = new Map();
    const savedSections: Map<number, (typeof input.loft.sections)[number]> =
      new Map(
        input.loft.sections.map(
          (
            section: (typeof input.loft.sections)[number],
          ): [number, typeof section] => [section.coordinateMm, section],
        ),
      );
    const unattributed: IAutoMovieRecoveryDomainLedger["unattributed"] = [];
    for (const [ordinal, interval] of (input.loft.intervals ?? []).entries()) {
      const key: string = JSON.stringify([interval.beforeMm, interval.afterMm]);
      const owners: number[] = intervals.get(key) ?? [];
      owners.push(ordinal);
      intervals.set(key, owners);
    }
    for (const range of result.primitiveRanges) {
      const declared: number[] | undefined = intervals.get(
        JSON.stringify([range.beforeMm, range.afterMm]),
      );
      const interval: number | undefined =
        declared?.length === 1 ? declared[0] : undefined;
      const owner: NonNullable<typeof input.loft.intervals>[number] | undefined =
        interval === undefined ? undefined : input.loft.intervals?.[interval];
      if (
        interval === undefined ||
        owner === undefined ||
        owner.groups[range.group] === undefined
      ) {
        unattributed.push({
          part: "recovery.curve-loft",
          firstTriangle: range.firstTriangle,
          triangleCount: range.triangleCount,
          beforeMm: range.beforeMm,
          afterMm: range.afterMm,
          group: range.group,
        });
        continue;
      }
      const key: string = `${interval}:${range.group}`;
      const list: Member["emitted"] = ranges.get(key) ?? [];
      list.push({
        part: "recovery.curve-loft",
        firstTriangle: range.firstTriangle,
        triangleCount: range.triangleCount,
        patch: null,
      });
      ranges.set(key, list);
    }
    for (const [interval, slab] of (input.loft.intervals ?? []).entries()) {
      for (const [group, declared] of slab.groups.entries()) {
        const key: string = `${interval}:${group}`;
        const emitted: Member["emitted"] = ranges.get(key) ?? [];
        const delegatedTo: string | null = owners.get(key) ?? null;
        const beforeSection: (typeof input.loft.sections)[number] | undefined =
          savedSections.get(slab.beforeMm);
        const afterSection: (typeof input.loft.sections)[number] | undefined =
          savedSections.get(slab.afterMm);
        const curves: string[] = [];
        const local: string[] = declared.reason === null
          ? []
          : [declared.reason];
        for (const side of [0, 1] as const) {
          const ids: readonly number[] =
            side === 0 ? declared.before : declared.after;
          const section: typeof beforeSection =
            side === 0 ? beforeSection : afterSection;
          for (const loop of ids) {
            const name: string | undefined = section?.loops[loop]?.curve.name;
            if (name !== undefined) curves.push(name);
            else {
              local.push(
                `Declared side ${side} has a loop without a saved coefficient identity`,
              );
              diagnostics.push(
                `Closed group ${interval}:${group} side ${side} has an unknown coefficient identity`,
              );
            }
          }
        }
        members.push({
          id: `closed-group:${interval}:${group}`,
          kind: "closed-group",
          address: { interval, group },
          curves,
          attempted:
            delegatedTo !== null
              ? null
              : declared.supported === false
                ? false
                : emitted.length > 0
                  ? true
                  : null,
          admitted:
            delegatedTo !== null || emitted.length > 0
              ? true
              : declared.supported === false
                ? false
                : null,
          delegatedTo,
          emitted,
          diagnostics: local,
        });
      }
    }
    for (const [section, report] of input.reports.entries()) {
      for (const [arc, observed] of report.open.entries()) {
        const name: string = observed.curve.name;
        members.push({
          id: `open-path:${section}:${arc}`,
          kind: "open-path",
          address: null,
          curves: [name],
          attempted: false,
          admitted: false,
          delegatedTo: null,
          emitted: [],
          diagnostics: [
            "This contour-only memory operation does not consume the separate open-continuation graph",
          ],
        });
      }
    }
    for (
      let interval: number = 0;
      interval + 1 < input.loft.sections.length;
      interval++
    ) {
      const before: (typeof input.loft.sections)[number] =
        input.loft.sections[interval]!;
      const after: (typeof input.loft.sections)[number] =
        input.loft.sections[interval + 1]!;
      const declared: number[] | undefined = intervals.get(
        JSON.stringify([before.coordinateMm, after.coordinateMm]),
      );
      for (const side of [0, 1] as const) {
        const section: typeof before = side === 0 ? before : after;
        const claimed: Set<number> = new Set();
        const groups:
          | NonNullable<typeof input.loft.intervals>[number]["groups"]
          | undefined =
          declared?.length === 1
            ? input.loft.intervals?.[declared[0]!]?.groups
            : undefined;
        for (const group of groups ?? [])
          for (const ordinal of side === 0 ? group.before : group.after)
            claimed.add(ordinal);
        for (const [loop, saved] of section.loops.entries()) {
          const name: string = saved.curve.name;
          if (!claimed.has(loop))
            members.push({
              id: `unassigned-boundary:${interval}:${side}:${loop}`,
              kind: "unassigned-boundary",
              address: null,
              curves: [name],
              attempted: null,
              admitted: false,
              delegatedTo: null,
              emitted: [],
              diagnostics: [
                "No unique declared adjacent group owns this saved boundary occurrence",
              ],
            });
        }
      }
    }
    return {
      members,
      unattributed,
      diagnostics,
    };
  }

  /**
   * Map planned named domains to unique actual reports with the same name. A
   * missing or repeated name leaves admission and generation unknown. Keep all
   * original reports and geometry in the reconstruction result.
   */
  export function describeNamedDomains(
    input: IAutoMovieRecoveryTensorFamiliesInput,
    result: IAutoMovieRecoveryReconstruction,
  ): IAutoMovieRecoveryNamedDomainsDescription.IResult {
    type Member = IAutoMovieRecoveryDomainLedger["members"][number];
    const members: Member[] = [];
    const owners: Map<string, string> = new Map();
    const diagnostics: string[] = [];
    const conflicting: Set<string> = new Set();
    const inventories: readonly IDescribeRecoveryNamedDomainsInventory[] = [
      {
        kind: "tensor-family",
        declarations: (input.tensorFamilies ?? []).map(
          (family): IDeclared => ({
            id: family.id,
            curves: family.boundaries.map(
              (boundary): string => boundary.curveName,
            ),
            closedGroups: null,
          }),
        ),
        reports: result.tensorReports.map(
          (report): IReported => ({
            id: report.id,
            admitted: true,
            delegatedGroups: report.delegatedGroups,
            diagnostics: report.diagnostics,
            primitiveRanges: report.primitiveRanges,
          }),
        ),
      },
      {
        kind: "analytic-domain",
        declarations: (input.analyticDomains ?? []).map(
          (domain): IDeclared => ({
            id: domain.id,
            curves: domain.ports.map((port): string => port.curveName),
            closedGroups: domain.closedGroups,
          }),
        ),
        reports: result.analyticReports.map(
          (report): IReported => ({
            id: report.id,
            admitted: report.admitted,
            delegatedGroups: null,
            diagnostics: report.diagnostics,
            primitiveRanges: report.primitiveRanges,
          }),
        ),
      },
    ];
    for (const { kind, declarations, reports } of inventories) {
      const declaredNames: Map<string, number[]> = new Map();
      const reportedNames: Map<string, number[]> = new Map();
      for (const [inventory, names] of [
        [declarations, declaredNames],
        [reports, reportedNames],
      ] as const)
        for (const [ordinal, item] of inventory.entries()) {
          const ordinals: number[] = names.get(item.id) ?? [];
          ordinals.push(ordinal);
          names.set(item.id, ordinals);
        }
      const bound: Set<number> = new Set();
      for (const [ordinal, domain] of declarations.entries()) {
        const matches: number[] | undefined = reportedNames.get(domain.id);
        const reportOrdinal: number | undefined =
          declaredNames.get(domain.id)?.length === 1 && matches?.length === 1
            ? matches[0]
            : undefined;
        const report: IReported | undefined =
          reportOrdinal === undefined ? undefined : reports[reportOrdinal];
        const id: string = `${kind}:${ordinal}:${domain.id}`;
        const local: string[] = [];
        if (reportOrdinal === undefined)
          local.push(
            "No unique declared name and actual report identity bind this occurrence; stages remain unknown",
          );
        else bound.add(reportOrdinal);
        const admitted: boolean | null = report?.admitted ?? null;
        if (report !== undefined) local.push(...report.diagnostics);
        const emitted: Member["emitted"] = (report?.primitiveRanges ?? [])
          .filter(
            (range: IAutoMovieRealizeBicubicAtlas64.IPrimitiveRange): boolean =>
              range.firstTriangle >= 0 && range.triangleCount > 0,
          )
          .map(
            (
              range: IAutoMovieRealizeBicubicAtlas64.IPrimitiveRange,
            ): Member["emitted"][number] => ({
              part: domain.id,
              firstTriangle: range.firstTriangle,
              triangleCount: range.triangleCount,
              patch: range.patch,
            }),
          );
        if (admitted === true)
          for (const address of report?.delegatedGroups ??
            domain.closedGroups ??
            []) {
            if (address.interval < 0 || address.group < 0) {
              local.push("A delegated closed-group address is unavailable");
              continue;
            }
            const key: string = `${address.interval}:${address.group}`;
            if (owners.has(key) || conflicting.has(key)) {
              owners.delete(key);
              conflicting.add(key);
              diagnostics.push(
                `Multiple reported owners claim closed group ${key}; delegation remains unknown`,
              );
            } else owners.set(key, id);
          }
        members.push({
          id,
          kind,
          address: null,
          curves: [...domain.curves],
          attempted: admitted === true ? true : null,
          admitted,
          delegatedTo: null,
          emitted,
          diagnostics: local,
        });
      }
      for (const [ordinal, report] of reports.entries())
        if (!bound.has(ordinal))
          diagnostics.push(
            `${kind} report ${ordinal} (${report.id}) has no unique declared owner; the original report and geometry remain retained`,
          );
    }
    return { members, owners, diagnostics };
  }
  /**
   * Generate ordinary tensor families and remaining curve-only event or legacy
   * domains from a saved bundle. Keep saved inputs immutable. An admitted
   * tensor group is emitted by its tensor owner. Tolerance deficits and
   * unsupported incidence remain distinguished in the returned work and
   * coverage receipts.
   */
  export function reconstructRecovery(
    bundle: IAutoMovieRecoveryTensorFamiliesInput,
    options: IAutoMovieReconstructRecovery.IOptions = {},
  ): IAutoMovieRecoveryReconstruction {
    return reconstructRecoveryImplementation(bundle, options);
  }
}

interface IAssembleRecoveryFieldComplexOwnerOccurrence {
  chart: string;
  side: string;
  coefficients: readonly Readonly<AutoMovieVector3Tuple>[];
}

interface IRealizeRecoveryTensorFamiliesPrevious {
  interval: number;
  after: number;
}

/*
 * One planned named domain, read from either declaration kind.
 */
interface IDeclared {
  id: string;
  curves: readonly string[];
  closedGroups: readonly IAutoMovieRecoveryDomainAddress[] | null;
}

/*
 * One actual report, read from either report kind.
 */
interface IReported {
  id: string;
  admitted: boolean;
  delegatedGroups: readonly IAutoMovieRecoveryDomainAddress[] | null;
  diagnostics: readonly string[];
  primitiveRanges: readonly IAutoMovieRealizeBicubicAtlas64.IPrimitiveRange[];
}

interface IDescribeRecoveryNamedDomainsInventory {
  kind: "tensor-family" | "analytic-domain";
  declarations: readonly IDeclared[];
  reports: readonly IReported[];
}
