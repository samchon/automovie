import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMoviePlaneFrame,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  IAutoMovieMeshPlaneContour,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoverySectionObservation,
  IAutoMovieRecoverySections,
  IAutoMovieRecoverySectionsInput,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySourceLineage,
  IAutoMovieRecoverySourceTerminal,
  IAutoMovieRecoverySourceTerminalsObservation,
} from "../contracts";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import {
  convertRecoveryCurveBundle,
} from "../curve-conversion/convertRecoveryCurveBundle";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import {
  findRecoverySourceOrientation,
} from "../mesh-measurement/findRecoverySourceOrientation";
import { measureRecoveryHeights } from "../mesh-measurement/measureRecoveryHeights";
import { moveRecoveryPlaneFrame } from "../mesh-measurement/moveRecoveryPlaneFrame";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { recoverySectionFindings } from "../operation-results/recoverySectionFindings";
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { observeRecoverySection } from "../section-connectivity/observeRecoverySection";
import {
  observeRecoverySourceSlabs,
} from "../section-connectivity/observeRecoverySourceSlabs";
import {
  observeRecoverySourceTerminals,
} from "../section-connectivity/observeRecoverySourceTerminals";
import type { IRecoveryTriangleSelection } from "./IRecoveryTriangleSelection";
import { prepareCutExact } from "./prepareCutExact";
import { selectRecoveryTriangles } from "./selectRecoveryTriangles";

/**
 * Cuts registered millimetre triangles at distinct physical planes.
 *
 * Keeps requested order and appends explicit probe cuts. Open contacts, local
 * failures or unsupported terminal or slab evidence produce `partial` . A
 * repeated plane, a triangle with a missing vertex, a seed without a loop and a
 * pair without its sections are left out with a finding. A fit limit without a
 * meaning is assumed and named. Without any plane or triangle there are no
 * sections.
 */
export function observeRecoverySections<
  Format extends AutoMovieRecoveryCurveFormat,
>(
  given: IAutoMovieRecoverySectionsInput,
  options: Pick<
    IAutoMovieRecoveryObservationOptions<Format>,
    | "curveFormat"
    | "cancelled"
    | "onProgress"
    | "onSourceLineage"
    | "onSourceSlab"
  >,
): IAutoMovieRecoveryResult<
  AutoMovieRecoveryCurveData<IAutoMovieRecoverySections, Format>
> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] =
    "physical-sections-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(cancellation))
      return interruptedRecovery(operator, recoveryCancellation("section-admission"));
    const findings: IAutoMovieRecoveryError[] = [];
    const input: IAutoMovieRecoverySectionsInput = settleRecoverySettings(
      given,
      "$input",
      ["toleranceMm", "maxSpans", "cornerDegrees"],
      findings,
    );
    if (
      input.coordinatesMm.length === 0 ||
      input.verticesMm.length === 0 ||
      input.triangles.length === 0
    )
      return terminateRecovery(
        operator,
        "refused",
        ["Plane coordinates and registered triangles are required"],
      );
    const selection: IRecoveryTriangleSelection = selectRecoveryTriangles(
      input,
    );
    if (selection.triangles.length === 0)
      return interruptedRecovery(operator, { success: false, value: null, errors: [...findings, ...selection.findings] });
    findings.push(...selection.findings);
    const requestedSet: Set<number> = new Set();
    const requested: number[] = [];
    for (let i: number = 0; i < input.coordinatesMm.length; ++i) {
      const coordinateMm: number = input.coordinatesMm[i]!;
      const canonical: number = coordinateMm === 0 ? 0 : coordinateMm;
      if (requestedSet.has(canonical))
        findings.push(recoveryAdmissionFinding(
          `$input.coordinatesMm[${i}]`, coordinateMm, "Distinct plane coordinates.",
          "The plane is named twice and cut once", "Name each plane once.",
        ));
      else {
        requestedSet.add(canonical);
        requested.push(canonical);
      }
    }
    const seedsByPlane: Map<
      number,
      {
        readonly index: number;
        readonly seed: NonNullable<IAutoMovieRecoverySectionsInput["terminalSeeds"]>[number];
      }[]
    > = new Map();
    for (let i: number = 0; i < (input.terminalSeeds?.length ?? 0); ++i) {
      const seed = input.terminalSeeds![i]!;
      if (!requestedSet.has(seed.coordinateMm)) {
        findings.push(recoveryAdmissionFinding(
          `$input.terminalSeeds[${i}].coordinateMm`, seed.coordinateMm, "The coordinate of a requested plane.",
          "Terminal seed lies in no requested plane and is left out", "Request the plane of the seed too.",
        ));
        continue;
      }
      const list = seedsByPlane.get(seed.coordinateMm);
      if (list) list.push({ index: i, seed });
      else seedsByPlane.set(seed.coordinateMm, [{ index: i, seed }]);
    }

    const registered: ReturnType<typeof createRecoveryPlaneFrame> = createRecoveryPlaneFrame(
      [0, 0, 0],
      input.axis,
      input.reference,
      "$input.axis",
    );
    if (!registered.success) return interruptedRecovery(operator, registered);
    const frame: IAutoMoviePlaneFrame = registered.value;
    if (
      ![frame.n, frame.u, frame.v].every(
        (axis: [number, number, number]): boolean => AutoMovieGeometryMath.norm(axis) > 0,
      )
    )
      throw new Error("Section frame has no nonzero axis");
    options.onProgress?.("fixed-sections", 0, requested.length);
    if (pollRecoveryCancellation(cancellation))
      return interruptedRecovery(operator, recoveryCancellation("fixed-sections"));
    const prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
      prepareRecoveryMeshIncidence(
        {
          triangles: selection.triangles,
          exactCoordinateAliases: input.exactCoordinateAliases,
        },
        input.verticesMm,
      );
    const heights: number[] = measureRecoveryHeights(input.verticesMm, frame.n);
    const index: IAutoMovieRecoveryScalarIndex.ICreateResult =
      createRecoveryScalarIndex(selection.triangles, heights);
    const slice: (
      plane: IAutoMoviePlaneFrame,
      level: number,
      candidates?: readonly number[],
      select?: (triangle: number) => boolean,
    ) => IAutoMovieMeshPlaneContour[] = prepareCutExact(
      prepared.mesh,
      heights,
      input.includeExactSourceLineage === true ||
        (input.slabPairs?.length ?? 0) > 0,
    );
    const orientation: (
      plane: IAutoMoviePlaneFrame,
      polyline: IAutoMovieMeshPlaneContour,
    ) => number = findRecoverySourceOrientation(
      prepared.mesh,
      input.sourceOrientationSign,
    );
    const sections: IAutoMovieRecoverySections["sections"] = [];
    const reports: IAutoMovieRecoverySections["reports"] = [];
    const seedObservations: IAutoMovieRecoverySourceTerminalsObservation.IInput["seeds"][number][] =
      [];
    const publications: IAutoMovieRecoverySourceLineage[] = [];
    let observations: number = 0,
      spans: number = 0;
    const coordinates: number[] = [...requested];
    let terminals: IAutoMovieRecoverySourceTerminal[] | undefined;
    function observation(
      coverage: IAutoMovieRecoveryResult.Coverage,
      failure?: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>,
    ): IAutoMovieRecoveryResult<AutoMovieRecoveryCurveData<IAutoMovieRecoverySections, Format>> {
      const value: IAutoMovieRecoverySections = {
        name: input.name,
        axis: [...input.axis],
        reference: [...input.reference],
        frame: {
          originMm: [...frame.origin],
          n: [...frame.n],
          u: [...frame.u],
          v: [...frame.v],
        },
        sections,
        reports,
        policy: {
          toleranceMm: input.toleranceMm,
          maxSpans: input.maxSpans,
          exactCoordinateAliases: input.exactCoordinateAliases,
          sourceOrientationSign: input.sourceOrientationSign,
          cornerDegrees: input.cornerDegrees,
        },
        summary: { sections: sections.length, observations, spans },
        ...(terminals === undefined ? {} : { terminals }),
      };
      return completeRecovery(
        operator,
        coverage,
        convertRecoveryCurveBundle(value, options.curveFormat),
        [
          "Selected plane observations only; no intervening topology, source surface fidelity or anatomical correspondence is established",
          ...reports.flatMap(
            (report: IAutoMovieRecoverySections["reports"][number]): string[] =>
              report.diagnostics,
          ),
          ...(terminals?.flatMap(
            (terminal: IAutoMovieRecoverySourceTerminal): string[] =>
              terminal.diagnostics,
          ) ?? []),
        ],
        [
          ...findings,
          ...recoverySectionFindings(reports, "sections"),
          ...(failure?.warnings ?? []),
          ...(failure?.errors ?? []),
        ],
      );
    }
    function interrupted(
      failure: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>,
    ): IAutoMovieRecoveryResult<AutoMovieRecoveryCurveData<IAutoMovieRecoverySections, Format>> {
      return sections.length === 0
        ? interruptedRecovery(operator, { ...failure, value: null })
        : observation("partial", failure);
    }
    for (
      let planeIndex: number = 0;
      planeIndex < coordinates.length;
      planeIndex++
    ) {
      const coordinateMm: number = coordinates[planeIndex]!;
      if (pollRecoveryCancellation(cancellation))
        return interrupted(recoveryCancellation("fixed-sections"));
      const plane: IAutoMoviePlaneFrame = moveRecoveryPlaneFrame(
        frame,
        coordinateMm,
      );
      const observation: ReturnType<typeof observeRecoverySection> =
        observeRecoverySection({
          coordinateMm,
          plane,
          contours: slice(plane, coordinateMm, index.cut(coordinateMm)),
          faceEdges: prepared.faceEdges,
          vertexFaces: prepared.vertexFaces,
          orientation,
          policy: input,
          name: input.name,
          onSourceLineage:
            options.onSourceLineage === undefined &&
            input.slabPairs === undefined
              ? undefined
              : (
                record: IAutoMovieRecoverySourceLineage,
              ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus => {
                  if (pollRecoveryCancellation(cancellation))
                    return recoveryCancellation("source-lineage");
                  if (input.slabPairs !== undefined)
                    publications.push({
                      ...record,
                      sourceTriangleIds: [...record.sourceTriangleIds],
                      ...(record.exactSourceTriangleIds === undefined
                        ? {}
                        : {
                            exactSourceTriangleIds: [
                              ...record.exactSourceTriangleIds,
                            ],
                          }),
                      publication: { ...record.publication },
                    });
                  options.onSourceLineage?.(selection.restoreLineage(record));
                  return pollRecoveryCancellation(cancellation)
                    ? recoveryCancellation("source-lineage")
                    : undefined;
                },
        });
      if (!observation.success) return interrupted(observation);
      const observed: IAutoMovieRecoverySectionObservation.IResult = observation.value;
      sections.push(observed.section);
      reports.push(observed.report);
      observations += observed.observations;
      spans += observed.spans;
      const planeSeeds = seedsByPlane.get(coordinateMm);
      if (planeSeeds) {
        for (const { index: i, seed } of planeSeeds) {
          const loop: (typeof observed.section.loops)[number] | undefined =
            observed.section.loops[seed.loopIndex];
          if (!loop) {
            findings.push(recoveryAdmissionFinding(
              `$input.terminalSeeds[${i}].loopIndex`, seed.loopIndex,
              `The index of one of the ${observed.section.loops.length} closed loops of the plane.`,
              "Terminal seed refers to no published closed source loop",
              "Name a loop that the plane has.",
            ));
            continue;
          }
          seedObservations.push({
            coordinateMm,
            loopIndex: seed.loopIndex,
            curveName: loop.curve.name,
            ...(seed.direction === undefined ? {} : { direction: seed.direction }),
            faces: observed.faces[seed.loopIndex]!,
          });
        }
      }
      options.onProgress?.(
        "fixed-sections",
        sections.length,
        coordinates.length,
      );
      if (
        input.terminalSeeds !== undefined &&
        planeIndex === requested.length - 1
      ) {
        const observedTerminals: ReturnType<typeof observeRecoverySourceTerminals> = observeRecoverySourceTerminals(
          {
            prepared,
            heights,
            axis: frame.n,
            seeds: seedObservations,
            checkpoint: (): AutoMovieRecoveryBudgetCallback.ICheckpointStatus =>
              pollRecoveryCancellation(cancellation)
                ? recoveryCancellation("source-terminals")
                : undefined,
          },
        );
        if (!observedTerminals.success) {
          terminals = observedTerminals.value ?? undefined;
          return interrupted(observedTerminals);
        }
        terminals = observedTerminals.value;
        const extra: number[] = [];
        for (const terminal of terminals)
          for (const coordinate of terminal.coordinatesMm) {
            const canonical: number = coordinate === 0 ? 0 : coordinate;
            if (!requestedSet.has(canonical)) {
              requestedSet.add(canonical);
              extra.push(canonical);
            }
          }
        extra.sort((a: number, b: number): number => a - b);
        coordinates.push(...extra);
      }
    }
    let slabPartial: boolean = false;
    if (input.slabPairs !== undefined) {
      const observedSlabs: ReturnType<typeof observeRecoverySourceSlabs> = observeRecoverySourceSlabs({
        prepared,
        heights,
        axis: frame.n,
        exactCoordinateAliases: input.exactCoordinateAliases,
        index,
        pairs: input.slabPairs,
        sectionCoordinatesMm: coordinates,
        publications,
        checkpoint: (): AutoMovieRecoveryBudgetCallback.ICheckpointStatus =>
          pollRecoveryCancellation(cancellation) ? recoveryCancellation("source-slabs") : undefined,
        observe: (
          slab: IAutoMovieRecoverySlabObservation,
        ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus => {
          if (pollRecoveryCancellation(cancellation))
            return recoveryCancellation("source-slabs");
          slabPartial ||=
            slab.issues.length > 0 ||
            slab.events.some(
              (event: (typeof slab.events)[number]): boolean =>
                !event.qualified,
            ) ||
            slab.ports.some(
              (port: (typeof slab.ports)[number]): boolean =>
                port.status === "missing" || port.status === "ambiguous",
            ) ||
            slab.components.some(
              (component: (typeof slab.components)[number]): boolean =>
                !component.topology.manifold ||
                component.topology.orientable !== true,
            );
          options.onSourceSlab?.(selection.restoreSlab(slab));
          return pollRecoveryCancellation(cancellation) ? recoveryCancellation("source-slabs") : undefined;
        },
      });
      if (!observedSlabs.success)
        return interrupted({
          ...observedSlabs,
          errors: observedSlabs.errors.map((finding): IAutoMovieRecoveryError => ({
            ...finding,
            path: relocateRecoveryPath(finding.path, { "$input.pairs": "$input.slabPairs" }),
          })),
        });
    }
    if (pollRecoveryCancellation(cancellation))
      return interrupted(recoveryCancellation("section-publication"));
    const partial: boolean =
      slabPartial ||
      reports.some(
        (report: IAutoMovieRecoverySections["reports"][number]): boolean =>
          report.open.length > 0 ||
          report.isolatedContactsMm.length > 0 ||
          report.diagnostics.length > 0,
      ) ||
      (terminals?.some(
        (terminal: IAutoMovieRecoverySourceTerminal): boolean =>
          !terminal.singleTipQualified,
      ) ??
        false);
    return observation(partial ? "partial" : "complete");
  } catch (error: unknown) {
    return terminateRecovery(operator, "failed", [
      error instanceof Error ? error.message : String(error),
    ]);
  }
}
