import type {
  AutoMovieRecoveryCurveFormat,
  IAutoMovieMeshPlaneContour,
  IAutoMoviePlaneFrame,
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryContourResume,
  IAutoMovieRecoveryContourResumeInput,
  IAutoMovieRecoveryContourResumePolicy,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySavedSection,
  IAutoMovieRecoverySavedSectionCutsBinding,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoverySectionObservation,
} from "@automovie/interface";
import {
  prepareRecoveryMeshIncidence,
} from "../chart-topology/prepareRecoveryMeshIncidence";
import {
  convertRecoveryCurveBundle,
} from "../curve-conversion/convertRecoveryCurveBundle";
import type { IRecoveryCancellation } from "../cancellation/IRecoveryCancellation";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import {
  findRecoverySourceOrientation,
} from "../mesh-measurement/findRecoverySourceOrientation";
import { pollRecoveryCancellation } from "../cancellation/pollRecoveryCancellation";
import { createRecoveryScalarIndex } from "../scalar-intervals/createRecoveryScalarIndex";
import {
  bindRecoverySavedSectionCuts,
} from "../section-connectivity/bindRecoverySavedSectionCuts";
import { observeRecoverySection } from "../section-connectivity/observeRecoverySection";
import { prepareCutExact } from "./prepareCutExact";

/**
 * Refit selected failed raw contours against their saved section addresses,
 * using the original registered millimetre source and explicitly selected
 * patch budgets.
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
      return {
        operator,
        success: false,
        type: "cancelled",
        diagnostics: ["Cancelled before contour resume"],
      };

    function checkpoint(): void {
      if (pollRecoveryCancellation(cancellation))
        throw new Error("Contour resume cancelled");
    }
    function progress(phase: string, done: number, total: number): void {
      checkpoint();
      options.onProgress?.(phase, done, total);
      checkpoint();
    }
    const frame: IAutoMoviePlaneFrame = createRecoveryPlaneFrame(
      [0, 0, 0],
      input.axis,
      input.reference,
    );
    if (
      ![frame.n, frame.u, frame.v].every(
        (axis: [number, number, number]): boolean => Math.hypot(...axis) > 0,
      )
    )
      return {
        operator,
        success: false,
        type: "refused",
        diagnostics: ["Contour resume frame is unresolved"],
      };
    const physicalFrame: IAutoMovieRecoveryContourResume["frame"] = {
      originMm: [...frame.origin],
      n: [...frame.n],
      u: [...frame.u],
      v: [...frame.v],
    };
    for (const saved of input.savedSections)
      if (
        saved.sourceIdentity !== input.sourceIdentity ||
        saved.sourceSelectionIdentity !== input.sourceSelectionIdentity ||
        saved.exactCoordinateAliases !== input.exactCoordinateAliases ||
        !sameFrame(saved.frame, physicalFrame)
      )
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: [
            `Saved section ${saved.coordinateMm} has a different caller source, selection, exact-alias policy or physical frame`,
          ],
        };
    progress("contour-resume-cuts", 0, input.savedSections.length);
    const prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
      prepareRecoveryMeshIncidence(input, input.verticesMm);
    const heights: number[] = input.verticesMm.map(
      (point: [number, number, number]): number =>
        point[0] * frame.n[0] + point[1] * frame.n[1] + point[2] * frame.n[2],
    );
    const index: IAutoMovieRecoveryScalarIndex.ICreateResult =
      createRecoveryScalarIndex(input.triangles, heights);
    const cut: (
      plane: IAutoMoviePlaneFrame,
      level: number,
      candidates?: readonly number[],
      select?: (triangle: number) => boolean,
    ) => IAutoMovieMeshPlaneContour[] = prepareCutExact(
      prepared.mesh,
      heights,
      true,
    );
    const cuts: Map<number, IAutoMovieMeshPlaneContour[]> = new Map();
    const sections: IAutoMovieRecoveryContourResume["sections"] = [];
    for (const [sectionIndex, saved] of input.savedSections.entries()) {
      checkpoint();
      const origin: [number, number, number] = [
        frame.n[0] * saved.coordinateMm,
        frame.n[1] * saved.coordinateMm,
        frame.n[2] * saved.coordinateMm,
      ];
      const contours: IAutoMovieMeshPlaneContour[] = cut(
        { ...frame, origin },
        saved.coordinateMm,
        index.cut(saved.coordinateMm),
      );
      const bound: IAutoMovieRecoverySavedSectionCutsBinding.IResult =
        bindRecoverySavedSectionCuts({
          saved,
          contours,
          prepared,
          checkpoint,
        });
      if (!bound.success)
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: [bound.diagnostic],
        };
      cuts.set(saved.coordinateMm, contours);
      sections.push(bound.value);
      progress(
        "contour-resume-cuts",
        sectionIndex + 1,
        input.savedSections.length,
      );
    }
    const sectionMap: Map<number, (typeof sections)[number]> = new Map(
      sections.map(
        (section: (typeof sections)[number]): [number, typeof section] => [
          section.coordinateMm,
          section,
        ],
      ),
    );
    const policies: Map<string, IAutoMovieRecoveryContourResumePolicy> =
      new Map(
        input.fitPolicies.map(
          (
            policy: IAutoMovieRecoveryContourResumePolicy,
          ): [string, IAutoMovieRecoveryContourResumePolicy] => [
            policy.observationIdentity,
            policy,
          ],
        ),
      );
    const targets: IAutoMovieRecoveryContourResume["targets"] = [];
    const selected: Set<string> = new Set();
    const usedPolicies: Set<string> = new Set();
    for (const request of input.targets) {
      const section: (typeof sections)[number] | undefined = sectionMap.get(
        request.coordinateMm,
      );
      const lineage:
        | (typeof sections)[number]["sourceLineage"][number]
        | undefined = section?.sourceLineage[request.contourIndex];
      if (
        !section ||
        !lineage ||
        lineage.publication.success ||
        lineage.publication.type !== "failed"
      )
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: [
            `Target ${request.coordinateMm}/${request.contourIndex} is not an original failed raw contour`,
          ],
        };
      const policy: IAutoMovieRecoveryContourResumePolicy | undefined =
        policies.get(section.observationIdentity);
      if (!policy)
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: [
            `Target artifact ${section.observationIdentity} has no caller-bound actual original policy`,
          ],
        };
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
      usedPolicies.add(policy.observationIdentity);
    }
    if (usedPolicies.size !== policies.size)
      return {
        operator,
        success: false,
        type: "refused",
        diagnostics: ["Unused original artifact policies are not admitted"],
      };
    const preservedOriginals: IAutoMovieRecoveryContourResume["preservedOriginals"] =
      sections.flatMap(
        (
          section: (typeof sections)[number],
        ): IAutoMovieRecoveryContourResume["preservedOriginals"] =>
          section.sourceLineage
            .filter(
              (record: (typeof section.sourceLineage)[number]): boolean =>
                !selected.has(
                  address(section.coordinateMm, record.contourIndex),
                ),
            )
            .map(
              (
                record: (typeof section.sourceLineage)[number],
              ): IAutoMovieRecoveryContourResume["preservedOriginals"][number] => ({
                coordinateMm: section.coordinateMm,
                originalRawContourIndex: record.contourIndex,
                observationIdentity: section.observationIdentity,
                publication: { ...record.publication },
              }),
            ),
      );
    const fits: IAutoMovieRecoveryContourResume<Format>["fits"] = [];
    const orientations: Map<
      1 | -1,
      (
        plane: IAutoMoviePlaneFrame,
        polyline: IAutoMovieMeshPlaneContour,
      ) => number
    > = new Map();
    progress("contour-resume-fit", 0, targets.length);
    for (const [targetIndex, target] of targets.entries()) {
      checkpoint();
      const raw: IAutoMovieMeshPlaneContour = cuts.get(target.coordinateMm)![
        target.originalRawContourIndex
      ]!;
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
        const observed: IAutoMovieRecoverySectionObservation.IResult =
          observeRecoverySection({
            coordinateMm: target.coordinateMm,
            plane: {
              ...frame,
              origin: [
                frame.n[0] * target.coordinateMm,
                frame.n[1] * target.coordinateMm,
                frame.n[2] * target.coordinateMm,
              ],
            },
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
        checkpoint();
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
          fits.push(
            convertRecoveryCurveBundle(
              fitted,
              options.curveFormat,
            ),
          );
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
      progress("contour-resume-fit", targetIndex + 1, targets.length);
    }
    checkpoint();
    const partial: boolean = targets.some(
      (target: (typeof targets)[number]): boolean =>
        !target.outcome.success ||
        !fits[target.outcome.patchCurveIndex]!.toleranceMet,
    );
    return {
      operator,
      success: true,
      type: partial ? "partial" : "complete",
      value: {
        name: input.name,
        sourceIdentity: input.sourceIdentity,
        sourceSelectionIdentity: input.sourceSelectionIdentity,
        axis: [...input.axis],
        reference: [...input.reference],
        frame: physicalFrame,
        bindingAuthority: "raw-cut-addresses-and-closure-only",
        callerBindingRequired: true,
        originalCurveCoefficientsRead: false,
        sections,
        preservedOriginals,
        fits,
        targets,
      },
      diagnostics: [
        "Caller source/selection/artifact identities were compared, not hashed; actual original policies remain caller-attested",
        "Original publication indices remain in original artifacts; patchCurveIndex addresses only the new fits array",
        "Only failed targets were fitted; original coefficient degrees, rational weights, actual phase widths, units and directions remain untouched external byte references",
        "Complete qualifies requested patch tolerance only; normal curve correctness, material correspondence, smooth surface error and transverse jets are not inferred",
      ],
    };
  } catch (failure: unknown) {
    return {
      operator,
      success: false,
      type: cancellation.requested ? "cancelled" : "failed",
      diagnostics: [
        failure instanceof Error ? failure.message : String(failure),
      ],
    };
  }
}

/**
 * A raw contour's address: its saved coordinate and raw contour ordinal.
 */
function address(coordinateMm: number, contourIndex: number): string {
  return `${coordinateMm}/${contourIndex}`;
}

/**
 * Whether a saved section's frame equals the resumed plane frame exactly.
 */
function sameFrame(
  saved: IAutoMovieRecoverySavedSection["frame"],
  actual: IAutoMovieRecoveryContourResume["frame"],
): boolean {
  return (["originMm", "n", "u", "v"] as const).every(
    (key: keyof typeof actual): boolean =>
      saved[key].every(
        (value: number, index: number): boolean => value === actual[key][index],
      ),
  );
}
