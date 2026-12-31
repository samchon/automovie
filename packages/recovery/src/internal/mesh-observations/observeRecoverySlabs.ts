import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMoviePlaneFrame,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySlabs,
  IAutoMovieRecoverySlabsInput,
} from "../contracts";

import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import { measureRecoveryHeights } from "../mesh-measurement/measureRecoveryHeights";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import { isRecoverySavedFrame } from "../section-connectivity/isRecoverySavedFrame";
import {
  observeRecoverySourceSlabs,
} from "../section-connectivity/observeRecoverySourceSlabs";
import { prepareRecoverySavedCuts } from "../section-connectivity/prepareRecoverySavedCuts";
import type { IRecoveryTriangleSelection } from "./IRecoveryTriangleSelection";
import { selectRecoveryTriangles } from "./selectRecoveryTriangles";

/**
 * Observe exact source slabs without reading, converting or fitting
 * coefficients. One prepared source/scalar chart recuts every saved endpoint
 * plane and binds its complete raw-contour population to caller-attested saved
 * publications. Source identities, selected original ordinal space,
 * registration and artifact byte commitments must already be verified by the
 * caller. Matching strings, frames, raw addresses and admitted closure do not
 * verify a curve's geometry, physical phase, direction, approximation error or
 * transverse jets. All source components and unsupported contacts survive.
 * Failed curve resume is absent. A saved section that does not belong to the
 * source and a pair without its sections are left out with a finding.
 *
 * Source arrays and saved records must remain unchanged during this synchronous
 * call. Progress and slab observers are cooperative checkpoints; throwing fails
 * the operation without a value. Slab callbacks receive independent copies,
 * provisional until success; callback-requested cancellation stops later
 * work/delivery. No timer, listener, filesystem, host, source normal or
 * coefficient payload is involved.
 */
export function observeRecoverySlabs(
  input: IAutoMovieRecoverySlabsInput,
  options: Pick<
    IAutoMovieRecoveryOptions,
    "cancelled" | "onProgress" | "onSourceSlab"
  > = {},
): IAutoMovieRecoveryResult<IAutoMovieRecoverySlabs> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] =
    "source-slabs-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(cancellation))
      return interruptedRecovery(operator, recoveryCancellation("source-slab-admission"));

    function checkpoint(
      phase: string = "source-slab-cuts",
    ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus {
      return pollRecoveryCancellation(cancellation)
        ? recoveryCancellation(phase)
        : undefined;
    }
    function progress(
      phase: string,
      done: number,
      total: number,
    ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus {
      const before: ReturnType<typeof checkpoint> = checkpoint(phase);
      if (before?.success === false) return before;
      options.onProgress?.(phase, done, total);
      return checkpoint(phase);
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
      return terminateRecovery(operator, "refused", ["Source slab frame is unresolved"]);
    const physicalFrame: IAutoMovieRecoverySlabs["frame"] = {
      originMm: [...frame.origin],
      n: [...frame.n],
      u: [...frame.u],
      v: [...frame.v],
    };
    const selection: IRecoveryTriangleSelection = selectRecoveryTriangles(
      input,
    );
    const found: IAutoMovieRecoveryError[] = [...selection.findings];
    let stopped: ReturnType<typeof progress> = progress(
      "source-slab-cuts",
      0,
      input.savedSections.length,
    );
    if (stopped?.success === false)
      return interruptedRecovery(operator, stopped);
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
    const cut: ReturnType<typeof prepareRecoverySavedCuts> = prepareRecoverySavedCuts(
      prepared,
      heights,
      frame,
      false,
      index,
    );
    const sections: IAutoMovieRecoverySlabs["sections"] = [];
    function observation(
      slabs: IAutoMovieRecoverySlabObservation[],
      coverage: IAutoMovieRecoveryResult.Coverage,
      findings: readonly IAutoMovieRecoveryError[],
    ): IAutoMovieRecoveryResult<IAutoMovieRecoverySlabs> {
      const value: IAutoMovieRecoverySlabs = {
        name: input.name,
        sourceIdentity: input.sourceIdentity,
        sourceSelectionIdentity: input.sourceSelectionIdentity,
        axis: [...input.axis],
        reference: [...input.reference],
        frame: physicalFrame,
        sections: sections.map(
          (
            section: IAutoMovieRecoverySlabs["sections"][number],
          ): typeof section => ({
            ...section,
            sourceLineage: section.sourceLineage.map(selection.restoreLineage),
          }),
        ),
        slabs: slabs.map(selection.restoreSlab),
      };
      return completeRecovery(
        operator,
        coverage,
        value,
        [
          "Caller source/selection/artifact identities were compared, not hashed; the caller owns byte and registration verification",
          "Raw contour ordinals, source face sets and admitted closure were verified; symbolic curve names do not verify coefficients, degree, phase, direction, fit error or transverse jets",
          "No coefficient was read or fitted; failed coefficient resume and generated-surface authorization remain unsupported",
        ],
        [...found, ...findings],
      );
    }
    function interrupted(
      failure: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>,
      slabs: IAutoMovieRecoverySlabObservation[] = [],
    ): IAutoMovieRecoveryResult<IAutoMovieRecoverySlabs> {
      return sections.length === 0 && slabs.length === 0
        ? interruptedRecovery(operator, {
            ...failure,
            value: null,
            errors: [...found, ...failure.errors],
          })
        : observation(slabs, "partial", [
            ...(failure.warnings ?? []),
            ...failure.errors,
          ]);
    }
    const admittedPlanes: Set<number> = new Set();
    for (const [sectionIndex, saved] of input.savedSections.entries()) {
      stopped = checkpoint();
      if (stopped?.success === false) return interrupted(stopped);
      if (
        saved.sourceIdentity !== input.sourceIdentity ||
        saved.sourceSelectionIdentity !== input.sourceSelectionIdentity ||
        saved.exactCoordinateAliases !== input.exactCoordinateAliases ||
        !isRecoverySavedFrame(saved.frame, frame)
      )
        found.push(recoveryAdmissionFinding(
          `$input.savedSections[${sectionIndex}]`,
          saved.coordinateMm,
          "A section saved from this source, selection, alias policy and frame.",
          `Saved section ${saved.coordinateMm} has a different caller source, selection, exact-alias policy or physical frame`,
          "Observe the section with the source that it was saved from.",
        ));
      else if (admittedPlanes.has(saved.coordinateMm))
        found.push(recoveryAdmissionFinding(
          `$input.savedSections[${sectionIndex}]`,
          saved.coordinateMm,
          "One saved section per physical plane.",
          `Saved section ${saved.coordinateMm} repeats an earlier admitted plane and is left out`,
          "Keep one saved section per physical plane.",
        ));
      else {
        const { bound }: ReturnType<typeof cut> = cut(
          {
            ...saved,
            sourceLineage: saved.sourceLineage.map(selection.locateLineage),
          },
          checkpoint,
        );
        if (bound.success) {
          if (bound.value === null)
            throw new Error("Saved section binding produced no section.");
          admittedPlanes.add(saved.coordinateMm);
          sections.push(bound.value);
        } else if (
          bound.errors.some(({ kind }): boolean => kind === "cancelled")
        )
          return interrupted(bound);
        else
          found.push(...bound.errors.map((finding): IAutoMovieRecoveryError => ({
            ...finding,
            path: relocateRecoveryPath(finding.path, { saved: `$input.savedSections[${sectionIndex}]` }),
          })));
      }
      stopped = progress(
        "source-slab-cuts",
        sectionIndex + 1,
        input.savedSections.length,
      );
      if (stopped?.success === false) return interrupted(stopped);
    }
    if (sections.length === 0 && found.length > 0)
      return interruptedRecovery(operator, { success: false, value: null, errors: found });
    let partial: boolean = sections.some(
      (section: IAutoMovieRecoverySlabs["sections"][number]): boolean =>
        section.sourceLineage.some(
          (record: (typeof section.sourceLineage)[number]): boolean =>
            !record.publication.success || record.publication.type !== "closed",
        ),
    );
    let completed: number = 0;
    stopped = progress("source-slabs", 0, input.slabPairs.length);
    if (stopped?.success === false) return interrupted(stopped);
    const observed: ReturnType<typeof observeRecoverySourceSlabs> =
      observeRecoverySourceSlabs({
        prepared,
        heights,
        axis: frame.n,
        exactCoordinateAliases: input.exactCoordinateAliases,
        index,
        pairs: input.slabPairs,
        sectionCoordinatesMm: sections.map(
          (section: IAutoMovieRecoverySlabs["sections"][number]): number =>
            section.coordinateMm,
        ),
        publications: sections.flatMap(
          (
            section: IAutoMovieRecoverySlabs["sections"][number],
          ): typeof section.sourceLineage => section.sourceLineage,
        ),
        checkpoint: (): ReturnType<typeof checkpoint> => checkpoint("source-slabs"),
        observe: (
          record: IAutoMovieRecoverySlabObservation,
        ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus => {
          const before: ReturnType<typeof checkpoint> = checkpoint("source-slabs");
          if (before?.success === false) return before;
          partial ||=
            record.issues.length > 0 ||
            record.events.some(
              (event: (typeof record.events)[number]): boolean =>
                !event.qualified,
            ) ||
            record.ports.some(
              (port: (typeof record.ports)[number]): boolean =>
                port.status === "missing" || port.status === "ambiguous",
            ) ||
            record.components.some(
              (component: (typeof record.components)[number]): boolean =>
                !component.topology.manifold ||
                component.topology.orientable !== true,
            );
          options.onSourceSlab?.(structuredClone(selection.restoreSlab(record)));
          const after: ReturnType<typeof checkpoint> = checkpoint("source-slabs");
          if (after?.success === false) return after;
          return progress("source-slabs", ++completed, input.slabPairs.length);
        },
      });
    if (!observed.success)
      return interrupted(
        {
          ...observed,
          errors: observed.errors.map((finding): IAutoMovieRecoveryError => ({
            ...finding,
            path: relocateRecoveryPath(finding.path, { "$input.pairs": "$input.slabPairs" }),
          })),
        },
        observed.value ?? [],
      );
    stopped = checkpoint("source-slab-publication");
    if (stopped?.success === false) return interrupted(stopped, observed.value);
    return observation(
      observed.value,
      partial ? "partial" : "complete",
      observed.warnings ?? [],
    );
  } catch (failure: unknown) {
    return terminateRecovery(operator, "failed", [
      failure instanceof Error ? failure.message : String(failure),
    ]);
  }
}
