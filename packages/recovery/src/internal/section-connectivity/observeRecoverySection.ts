import { AutoMovieGeometryPlanarArea } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoverySectionObservation,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

import { fitRecoveryLevelCurve } from "../level-sections/fitRecoveryLevelCurve";
import { projectRecoveryPlanePoint } from "../mesh-measurement/projectRecoveryPlanePoint";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { relocateRecoveryPath } from "../operation-results/relocateRecoveryPath";
import type { IRecoveryPathCorners } from "../polyline-fitting/IRecoveryPathCorners";
import { findRecoveryPathCorners } from "../polyline-fitting/findRecoveryPathCorners";
import { fitRecoveryBezierPolyline } from "../polyline-fitting/fitRecoveryBezierPolyline";
import { collectRecoveryContourFaceSupport } from "./collectRecoveryContourFaceSupport";

/** Observe every contour on one fixed registered millimetre plane. */
export function observeRecoverySection(
  input: IAutoMovieRecoverySectionObservation.IInput,
): IAutoMovieResult<IAutoMovieRecoverySectionObservation.IResult, IAutoMovieRecoveryError.ICancelled, null> {
  let interrupted: AutoMovieRecoveryBudgetCallback.ICheckpointStatus;
  const {
    coordinateMm,
    plane,
    contours,
    faceEdges,
    vertexFaces,
    orientation,
    policy,
  }: typeof input = input;
  let observations: number = 0,
    spans: number = 0;
  const loops: IAutoMovieContourLoft64.ISection["loops"][number][] = [];
  const section: IAutoMovieContourLoft64.ISection = { coordinateMm, loops };
  const report: IAutoMovieRecoveryMeshSections["reports"][number] = {
    coordinateMm,
    fits: [],
    open: [],
    isolatedContactsMm: [],
    diagnostics: [],
  };
  const supports: Set<number>[] = [];
  const faces: Set<number>[] = [],
    open: Set<number>[] = [],
    defects: Set<number>[] = [];
  for (let ci: number = 0; ci < contours.length; ci++) {
    if (interrupted?.success === false) return interrupted;
    const contour: (typeof contours)[number] = contours[ci]!;
    const faceSupport: Set<number> = input.level === undefined
      ? collectRecoveryContourFaceSupport(contour.pts, vertexFaces, faceEdges)
      : new Set(input.level.faces[ci]);
    let publication: IAutoMovieRecoverySourceLineage["publication"] | undefined;

    /**
     * Current optional callback record; this alias makes no historical
     * parameter claim.
     */
    type Accepted = Parameters<NonNullable<typeof input.onAcceptedFit>>[0];
    const accepted: Accepted["spans"] | undefined =
      input.onAcceptedFit === undefined ? undefined : [];
    let acceptedFit: Accepted | undefined;
    let reversed: boolean = false;
    try {
      const points: AutoMovieVector3Tuple[] = contour.pts.map(
        (p: (typeof contour.pts)[number]): AutoMovieVector3Tuple => [...p.p],
      );
      if (points.length < (contour.closed ? 3 : 2)) {
        report.diagnostics.push(
          "Degenerate contour or isolated contact retained as unsupported",
        );
        for (const point of points) report.isolatedContactsMm.push(point);
        defects.push(faceSupport);
        continue;
      }
      let winding: 1 | -1 = 1;
      if (contour.closed) {
        winding = orientation(plane, contour) < 0 ? -1 : 1;
        // Fit closed curves in a common point order while retaining the source material side.
        const area: number = AutoMovieGeometryPlanarArea.measureTuples(
          points.map((point: AutoMovieVector3Tuple): AutoMovieVector2Tuple =>
            projectRecoveryPlanePoint(plane, point),
          ),
        );
        if (area < 0) {
          points.reverse();
          // Every curve along the same border starts at the same point.
          if (input.level !== undefined) points.unshift(points.pop()!);
          reversed = true;
        }
      }
      const { corners }: IRecoveryPathCorners = findRecoveryPathCorners(
        points,
        contour.closed,
        policy.cornerDegrees,
      );
      const path: IAutoMoviePolylineFitInput = {
        name: `${input.name ?? "section"}.${coordinateMm}.contour.${ci}`,
        pointsMm: points,
        closed: contour.closed,
        corners,
        toleranceMm: policy.toleranceMm,
        maxSpans: policy.maxSpans,
        parameterization: "chord",
      };
      const breaks: readonly number[] = (input.level?.breaks[ci] ?? []).map(
        (at: number): number =>
          reversed ? (points.length - at) % points.length : at,
      );
      const fitted: ReturnType<typeof fitRecoveryBezierPolyline> = breaks.length > 0
        ? fitRecoveryLevelCurve(path, reversed ? [...breaks].reverse() : breaks)
        : fitRecoveryBezierPolyline(
        path,
        input.onAcceptedFit === undefined
          ? undefined
          : (
              span: number,
              first: number,
              last: number,
              parameters: readonly number[],
            ): void => {
              accepted!.push({
                span,
                first,
                last,
                parameters: [...parameters],
              });
            },
      );
      if (!fitted.success) {
        const findings: IAutoMovieRecoveryError[] = fitted.errors.map(
          (
            finding,
          ): IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided => ({
            ...finding,
            path: relocateRecoveryPath(finding.path, {
              $input: `$input.contours[${ci}]`,
            }),
          }),
        );
        (report.findings ??= []).push(...findings);
        if (fitted.value !== null) (report.partial ??= []).push(fitted.value);
        const diagnostic: string = findings.map(({ reason }) => reason).join(
          "; ",
        );
        if (input.onSourceLineage)
          publication = { success: false, type: "failed", diagnostic };
        defects.push(faceSupport);
        report.diagnostics.push(`Contour ${ci} unresolved: ${diagnostic}`);
        continue;
      }
      const fit: IAutoMoviePolylineFit = fitted.value;
      if (accepted !== undefined)
        acceptedFit = { contourIndex: ci, reversed, spans: accepted };
      observations += points.length;
      spans += fit.curve.spans.length;
      if (contour.closed) {
        if (input.onSourceLineage)
          publication = {
            success: true,
            type: "closed",
            loopIndex: section.loops.length,
            curveName: fit.curve.name,
          };
        loops.push({
          curve: fit.curve,
          winding,
        });
        const { curve: _curve, ...quality }: IAutoMoviePolylineFit = fit;
        report.fits.push(quality);
        supports.push(
          new Set(
            contour.pts.flatMap((p: (typeof contour.pts)[number]): number[] => [
              p.a,
              p.b,
            ]),
          ),
        );
        faces.push(faceSupport);
      } else {
        if (input.onSourceLineage)
          publication = {
            success: true,
            type: "open",
            reportIndex: report.open.length,
            curveName: fit.curve.name,
          };
        report.open.push(fit);
        open.push(faceSupport);
        defects.push(faceSupport);
        report.diagnostics.push(
          "Open source contour: no surface bridge or cap is authorized for its slab component",
        );
      }
      if (!fit.toleranceMet)
        report.diagnostics.push(
          `Fitting tolerance unresolved for ${fit.curve.name}`,
        );
    } catch (failure: unknown) {
      const diagnostic: string =
        failure instanceof Error ? failure.message : String(failure);
      if (input.onSourceLineage)
        publication = { success: false, type: "failed", diagnostic };
      defects.push(faceSupport);
      (report.findings ??= []).push(
        recoveryAdmissionFinding(
          `$input.contours[${ci}]`,
          contour.pts.length,
          "A contour whose points a curve can follow.",
          diagnostic,
          "Look at the source triangles that this contour crosses.",
        ),
      );
      report.diagnostics.push(`Contour ${ci} unresolved: ${diagnostic}`);
    } finally {
      interrupted = input.onSourceLineage?.({
        coordinateMm,
        contourIndex: ci,
        sourceTriangleIds: input.level === undefined ? [...faceSupport] : [...contour.exactSourceTriangleIds!],
        ...(contour.exactSourceTriangleIds === undefined
          ? {}
          : { exactSourceTriangleIds: [...contour.exactSourceTriangleIds] }),
        publication: publication ?? { success: false, type: "degenerate" },
      });
      if (interrupted?.success !== false && acceptedFit !== undefined)
        input.onAcceptedFit?.(acceptedFit);
    }
  }
  if (interrupted?.success === false) return interrupted;
  return {
    success: true,
    value: {
      section,
      report,
      supports,
      faces,
      open,
      defects,
      observations,
      spans,
    },
  };
}
