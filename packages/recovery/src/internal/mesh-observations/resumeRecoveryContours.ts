import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMoviePlaneFrame,
  IAutoMoviePolylineFit,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryCurveFormat,
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneIntersection,
  IAutoMovieRecoveryContourResume,
  IAutoMovieRecoveryContourResumeInput,
  IAutoMovieRecoveryContourResumePolicy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySectionObservation,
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
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { isRecoverySavedFrame } from "../section-connectivity/isRecoverySavedFrame";
import { observeRecoverySection } from "../section-connectivity/observeRecoverySection";
import { prepareRecoverySavedCuts } from "../section-connectivity/prepareRecoverySavedCuts";
import type { IRecoveryTriangleSelection } from "./IRecoveryTriangleSelection";
import { selectRecoveryTriangles } from "./selectRecoveryTriangles";

/**
 * Refit selected failed raw contours against their saved section addresses,
 * using the original registered millimetre source and explicitly selected
 * patch budgets. A saved section that does not belong to the source, a target
 * that did not fail and an unused policy are left out with a finding.
 */
export function resumeRecoveryContours<
  Format extends AutoMovieRecoveryCurveFormat,
>(
  input: IAutoMovieRecoveryContourResumeInput,
  options: Pick<
    IAutoMovieRecoveryObservationOptions<Format>,
    "curveFormat" | "cancelled" | "onProgress"
  >,
): IAutoMovieRecoveryResult<IAutoMovieRecoveryContourResume<Format>> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] =
    "contour-resume-v1";
  const cancellation: IRecoveryCancellation = {
    probe: options.cancelled,
    requested: false,
    callback: false,
  };
  try {
    if (pollRecoveryCancellation(cancellation))
      return interruptedRecovery(operator, recoveryCancellation("contour-resume-admission"));

    function checkpoint(
      phase: string = "contour-resume-cuts",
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
      AutoMovieGeometryMath.hypot(frame.n[0], frame.n[1], frame.n[2]) <= 0 ||
      AutoMovieGeometryMath.hypot(frame.u[0], frame.u[1], frame.u[2]) <= 0 ||
      AutoMovieGeometryMath.hypot(frame.v[0], frame.v[1], frame.v[2]) <= 0
    )
      return terminateRecovery(operator, "refused", ["Contour resume frame is unresolved"]);
    const physicalFrame: IAutoMovieRecoveryContourResume["frame"] = {
      originMm: [...frame.origin],
      n: [...frame.n],
      u: [...frame.u],
      v: [...frame.v],
    };
    const selection: IRecoveryTriangleSelection = selectRecoveryTriangles(
      input,
    );
    const findings: IAutoMovieRecoveryError[] = [...selection.findings];
    let stopped: ReturnType<typeof progress> = progress(
      "contour-resume-cuts",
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
    const cut: ReturnType<typeof prepareRecoverySavedCuts> = prepareRecoverySavedCuts(
      prepared,
      heights,
      frame,
    );
    const cuts: Map<number, IAutoMovieMeshPlaneContour[]> = new Map();
    const value: IAutoMovieRecoveryContourResume<Format> = {
      name: input.name,
      sourceIdentity: input.sourceIdentity,
      sourceSelectionIdentity: input.sourceSelectionIdentity,
      axis: [...input.axis],
      reference: [...input.reference],
      frame: physicalFrame,
      sections: [],
      preservedOriginals: [],
      fits: [],
      targets: [],
    };
    const { sections, fits }: IAutoMovieRecoveryContourResume<Format> = value;
    function publish(
      coverage: IAutoMovieRecoveryResult.Coverage,
    ): IAutoMovieRecoveryResult<IAutoMovieRecoveryContourResume<Format>> {
      return completeRecovery(
        operator,
        coverage,
        value,
        [
          "Caller source/selection/artifact identities were compared, not hashed; actual original policies remain caller-attested",
          "Original publication indices remain in original artifacts; patchCurveIndex addresses only the new fits array",
          "Only failed targets were fitted; original coefficient degrees, rational weights, actual phase widths, units and directions remain untouched external byte references",
          "Complete qualifies requested patch tolerance only; normal curve correctness, material correspondence, smooth surface error and transverse jets are not inferred",
        ],
        findings,
      );
    }
    function interrupted(
      failure: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>,
    ): IAutoMovieRecoveryResult<IAutoMovieRecoveryContourResume<Format>> {
      if (sections.length === 0)
        return interruptedRecovery(operator, {
          ...failure,
          value: null,
          errors: [...findings, ...failure.errors],
        });
      findings.push(...(failure.warnings ?? []), ...failure.errors);
      return publish("partial");
    }
    for (
      let sectionIndex: number = 0;
      sectionIndex < input.savedSections.length;
      ++sectionIndex
    ) {
      const saved = input.savedSections[sectionIndex]!;
      stopped = checkpoint();
      if (stopped?.success === false) return interrupted(stopped);
      if (
        saved.sourceIdentity !== input.sourceIdentity ||
        saved.sourceSelectionIdentity !== input.sourceSelectionIdentity ||
        saved.exactCoordinateAliases !== input.exactCoordinateAliases ||
        !isRecoverySavedFrame(saved.frame, frame)
      )
        findings.push(recoveryAdmissionFinding(
          `$input.savedSections[${sectionIndex}]`,
          saved.coordinateMm,
          "A section saved from this source, selection, alias policy and frame.",
          `Saved section ${saved.coordinateMm} has a different caller source, selection, exact-alias policy or physical frame`,
          "Resume the section with the source that it was saved from.",
        ));
      else if (cuts.has(saved.coordinateMm))
        findings.push(recoveryAdmissionFinding(
          `$input.savedSections[${sectionIndex}]`,
          saved.coordinateMm,
          "One saved section per physical plane.",
          `Saved section ${saved.coordinateMm} repeats an earlier admitted plane and is left out`,
          "Keep one saved section per physical plane.",
        ));
      else {
        const { bound, contours }: ReturnType<typeof cut> = cut(
          {
            ...saved,
            sourceLineage: saved.sourceLineage.map(selection.locateLineage),
          },
          checkpoint,
        );
        if (bound.success) {
          if (bound.value === null)
            throw new Error("Saved section binding produced no section.");
          cuts.set(saved.coordinateMm, contours);
          sections.push({
            ...bound.value,
            sourceLineage: bound.value.sourceLineage.map(
              selection.restoreLineage,
            ),
          });
        } else if (
          bound.errors.some(({ kind }): boolean => kind === "cancelled")
        )
          return interrupted(bound);
        else
          findings.push(...bound.errors.map((
            finding,
          ): IAutoMovieRecoveryError => ({
            ...finding,
            path: relocateRecoveryPath(finding.path, { saved: `$input.savedSections[${sectionIndex}]` }),
          })));
      }
      stopped = progress(
        "contour-resume-cuts",
        sectionIndex + 1,
        input.savedSections.length,
      );
      if (stopped?.success === false) return interrupted(stopped);
    }
    if (sections.length === 0 && findings.length > 0)
      return interruptedRecovery(operator, { success: false, value: null, errors: findings });
    const sectionMap: Map<number, (typeof sections)[number]> = new Map();
    for (let i: number = 0; i < sections.length; ++i) {
      const section = sections[i]!;
      sectionMap.set(section.coordinateMm, section);
    }
    const policies: Map<string, IAutoMovieRecoveryContourResumePolicy> =
      new Map();
    for (let i: number = 0; i < input.fitPolicies.length; ++i) {
      const policy = input.fitPolicies[i]!;
      if (policies.has(policy.observationIdentity)) {
        findings.push(recoveryAdmissionFinding(
          `$input.fitPolicies[${i}]`, policy.observationIdentity,
          "One original fit policy per saved artifact.",
          "The saved artifact has a repeated policy.",
          "Keep the original fit policy only once.",
        ));
        continue;
      }
      policies.set(policy.observationIdentity, policy);
    }
    const targets: IAutoMovieRecoveryContourResume["targets"] = [];
    const selected: Set<string> = new Set();
    const requests: number[] = [];
    for (const [requestIndex, request] of input.targets.entries()) {
      const section: (typeof sections)[number] | undefined = sectionMap.get(
        request.coordinateMm,
      );
      const lineage:
        | (typeof sections)[number]["sourceLineage"][number]
        | undefined = section?.sourceLineage[request.contourIndex];
      if (
        !Number.isSafeInteger(request.contourIndex) ||
        !section ||
        !lineage ||
        lineage.publication.success ||
        lineage.publication.type !== "failed"
      ) {
        findings.push(recoveryAdmissionFinding(
          `$input.targets[${requestIndex}]`,
          request,
          "The address of a contour whose fit failed.",
          `Target ${request.coordinateMm}/${request.contourIndex} is not an original failed raw contour`,
          "Name a failed contour of a saved section.",
        ));
        continue;
      }
      if (selected.has(address(request.coordinateMm, request.contourIndex))) {
        findings.push(recoveryAdmissionFinding(
          `$input.targets[${requestIndex}]`, request,
          "One request per failed raw contour.",
          "This target repeats an accepted contour request.",
          "Keep only the first request for the contour.",
        ));
        continue;
      }
      const policy: IAutoMovieRecoveryContourResumePolicy | undefined =
        policies.get(section.observationIdentity);
      if (!policy || (policy.sourceOrientationSign !== 1 && policy.sourceOrientationSign !== -1)) {
        findings.push(recoveryAdmissionFinding(
          `$input.targets[${requestIndex}]`,
          request,
          "A target whose section has its original fit policy.",
          `Target artifact ${section.observationIdentity} has no caller-bound actual original policy`,
          "Supply the policy that the section was fitted with.",
        ));
        continue;
      }
      const raw: IAutoMovieMeshPlaneContour = cuts.get(request.coordinateMm)![
        request.contourIndex
      ]!;
      const edges: number = raw.closed
        ? raw.pts.length
        : Math.max(0, raw.pts.length - 1);
      const faces: number = lineage.exactSourceTriangleIds!.length;
      const upper: number = 3 * faces;
      if (edges > upper)
        throw new Error(
          "Exact cut edge count exceeds its source-triangle emission bound",
        );
      targets.push({
        coordinateMm: request.coordinateMm,
        originalRawContourIndex: request.contourIndex,
        observationIdentity: section.observationIdentity,
        previousFailureDiagnostic: lineage.publication.diagnostic,
        originalPolicy: { ...policy },
        closed: raw.closed,
        actualObservationCount: raw.pts.length,
        actualRawEdgeCount: edges,
        exactSourceFaceCount: faces,
        plannedSpanUpperBound: upper,
        maxSpans: edges,
        outcome: {
          success: false,
          diagnostic: "Target has not been fitted",
          diagnostics: [],
        },
      });
      selected.add(address(request.coordinateMm, request.contourIndex));
      requests.push(requestIndex);
    }
    // A policy whose target or section was left out is not unused.
    const requested: Set<number> = new Set(input.targets.map(({ coordinateMm }): number => coordinateMm));
    const asked: ReadonlySet<string> = new Set(
      input.savedSections
        .filter(({ coordinateMm }): boolean =>
          requested.has(coordinateMm))
        .map(({ observationIdentity }): string => observationIdentity),
    );
    for (const [i, { observationIdentity }] of input.fitPolicies.entries())
      if (!asked.has(observationIdentity))
        findings.push(recoveryAdmissionFinding(
          `$input.fitPolicies[${i}]`,
          observationIdentity,
          "The policy of a section with a target.",
          `The original policy of ${observationIdentity} belongs to no target`,
          "Leave out the policy or name its target.",
        ));
    const preservedOriginals: IAutoMovieRecoveryContourResume["preservedOriginals"] = [];
    for (let s: number = 0; s < sections.length; ++s) {
      const section = sections[s]!;
      const lineageList = section.sourceLineage;
      for (let r: number = 0; r < lineageList.length; ++r) {
        const record = lineageList[r]!;
        if (selected.has(address(section.coordinateMm, record.contourIndex)))
          continue;
        preservedOriginals.push({
          coordinateMm: section.coordinateMm,
          originalRawContourIndex: record.contourIndex,
          observationIdentity: section.observationIdentity,
          publication: { ...record.publication },
        });
      }
    }
    value.preservedOriginals = preservedOriginals;
    const orientations: Map<
      1 | -1,
      (
        plane: IAutoMoviePlaneFrame,
        polyline: IAutoMovieMeshPlaneContour,
      ) => number
    > = new Map();
    stopped = progress("contour-resume-fit", 0, targets.length);
    if (stopped?.success === false) return interrupted(stopped);
    for (
      let targetIndex: number = 0;
      targetIndex < targets.length;
      ++targetIndex
    ) {
      const target = targets[targetIndex]!;
      stopped = checkpoint("contour-resume-fit");
      if (stopped?.success === false) return interrupted(stopped);
      const source: IAutoMovieMeshPlaneContour = cuts.get(target.coordinateMm)![
        target.originalRawContourIndex
      ]!;
      // A cut that passes a vertex has several crossings in its one place.
      const raw: IAutoMovieMeshPlaneContour = {
        ...source,
        pts: source.pts.filter((
          { p }: IAutoMovieMeshPlaneIntersection,
          i: number,
        ): boolean => {
          const before: IAutoMovieMeshPlaneIntersection | undefined =
            i > 0 ? source.pts[i - 1] : source.closed && source.pts.length > 1 ? source.pts.at(-1) : undefined;
          return before === undefined || p.some((
            x: number,
            axis: number,
          ): boolean => x !== before.p[axis]);
        }),
      };
      if (raw.pts.length < (raw.closed ? 3 : 2)) {
        target.outcome = {
          success: false,
          diagnostic:
            "Failed raw contour is a degenerate contact; fitting is unsupported",
          diagnostics: [],
        };
      } else {
        const sign: 1 | -1 = target.originalPolicy.sourceOrientationSign;
        if (!orientations.has(sign))
          orientations.set(sign, findRecoverySourceOrientation(prepared.mesh, sign));
        const observation: ReturnType<typeof observeRecoverySection> =
          observeRecoverySection({
            coordinateMm: target.coordinateMm,
            plane: moveRecoveryPlaneFrame(frame, target.coordinateMm),
            contours: [raw],
            faceEdges: prepared.faceEdges,
            vertexFaces: prepared.vertexFaces,
            orientation: orientations.get(sign)!,
            policy: {
              toleranceMm: target.originalPolicy.toleranceMm,
              cornerDegrees: target.originalPolicy.cornerDegrees,
              maxSpans: target.maxSpans,
            },
            name: `${input.name}.patch.${targetIndex}.raw.${target.originalRawContourIndex}`,
          });
        if (!observation.success) return interrupted(observation);
        const observed: IAutoMovieRecoverySectionObservation.IResult = observation.value;
        findings.push(...(observed.report.findings ?? []).map((
          finding,
        ): IAutoMovieRecoveryError => ({
          ...finding,
          path: relocateRecoveryPath(finding.path, { $input: `$input.targets[${requests[targetIndex]!}]` }),
        })));
        stopped = checkpoint("contour-resume-fit");
        if (stopped?.success === false) return interrupted(stopped);
        const loop: (typeof observed.section.loops)[number] | undefined =
          observed.section.loops[0];
        const quality: (typeof observed.report.fits)[number] | undefined =
          observed.report.fits[0];
        const fitted: IAutoMoviePolylineFit | undefined =
          loop && quality
            ? { curve: loop.curve, ...quality }
            : observed.report.open[0];
        if (fitted) {
          const patchCurveIndex: number = fits.length;
          fits.push(convertRecoveryCurveBundle(fitted, options.curveFormat));
          target.outcome = {
            success: true,
            patchCurveIndex,
            ...(loop ? { winding: loop.winding } : {}),
            diagnostics: [...observed.report.diagnostics],
          };
        } else
          target.outcome = {
            success: false,
            diagnostic:
              observed.report.diagnostics.join("; ") ||
              "Failed raw contour produced no fitted curve",
            diagnostics: [...observed.report.diagnostics],
          };
      }
      value.targets.push(target);
      stopped = progress("contour-resume-fit", targetIndex + 1, targets.length);
      if (stopped?.success === false) return interrupted(stopped);
    }
    stopped = checkpoint("contour-resume-publication");
    if (stopped?.success === false) return interrupted(stopped);
    const partial: boolean = targets.some(
      (target: (typeof targets)[number]): boolean =>
        !target.outcome.success ||
        !fits[target.outcome.patchCurveIndex]!.toleranceMet,
    );
    return publish(partial ? "partial" : "complete");
  } catch (failure: unknown) {
    return terminateRecovery(operator, "failed", [
      failure instanceof Error ? failure.message : String(failure),
    ]);
  }
}

/**
 * A raw contour's address: its saved coordinate and raw contour ordinal.
 */
function address(coordinateMm: number, contourIndex: number): string {
  return `${coordinateMm}/${contourIndex}`;
}
