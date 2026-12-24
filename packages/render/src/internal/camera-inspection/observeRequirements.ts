import type {
  IAutoMovieCameraInspection,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieNearClipError,
  IAutoMoviePlacedPixelsError,
  IAutoMovieResult,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { Mesh, Object3D } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { FRAMING_FAILURES } from "./FRAMING_FAILURES";
import type { ICameraInspectionWork } from "./ICameraInspectionWork";
import type { ICameraOcclusionLease } from "./ICameraOcclusionLease";
import type { ICameraRayScene } from "./ICameraRayScene";
import type { ICameraWorldVertexCache } from "./ICameraWorldVertexCache";
import type { IObservePlacedCameraFailure } from "./IObservePlacedCameraFailure";
import type { IPreparedCameraSubject } from "./IPreparedCameraSubject";
import type { IRow } from "./IRow";
import { NOT_REACHED } from "./NOT_REACHED";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { distinctCameraRequirements } from "./distinctCameraRequirements";
import { listCameraSubjectMeshes } from "./listCameraSubjectMeshes";
import { measureCameraFrameEdge } from "./measureCameraFrameEdge";
import { measureCameraNearClip } from "./measureCameraNearClip";
import { measureCameraOcclusionPixels } from "./measureCameraOcclusionPixels";
import { nearestCameraDepth } from "./nearestCameraDepth";
import { observeCameraSubject } from "./observeCameraSubject";
import { prepareCameraRayScene } from "./prepareCameraRayScene";
import { reportFrameEdge } from "./reportFrameEdge";
import { reportNearSurface } from "./reportNearSurface";
import { reportPixels } from "./reportPixels";

/**
 * Observe active, source-owned requirements on the host's original delivery
 * camera.
 *
 * With `expired` each check of a surface is asked for first, and one that does
 * not fit into the time is reported as `deferred` with the code `time-limit`.
 * Capture and delivery give no such limit, and they audit authored pixel
 * coverage with the host renderer, so they leave nothing deferred. A check that
 * cannot run on the subject at all is `unsupported` in every host.
 *
 * A subject whose bounds cross a side of the frame gets an optional
 * `camera-frame-edge` check: a cut by the frame edge is often the intended
 * composition, so it is a `frame-edge-cut` warning that never blocks delivery.
 *
 * A sample with requirements and an authored `nearSurface` limit also gets one
 * required frame-level `camera-near-surface` check, keyed `frame`: surfaces
 * nearer than the stated distance that are under no required subject must not
 * cover more than the stated share of the frame. Without the limit the frame is
 * not judged, since a close foreground is often the intended composition.
 *
 * @param props The placed sample, the requirements active at its time and the
 *   optional near-surface limit.
 * @param lease The occlusion scratch lease the caller holds, if any.
 * @param expired Whether the named check would go beyond the caller's time.
 * @returns Findings and one coverage row per check and requirement, and one
 *   near-surface row per frame with a limit.
 */
export function observeRequirements(
  props: AutoMovieRenderInspectionCamera.IObservePlacedProps,
  lease?: ICameraOcclusionLease,
  expired?: (next: ICameraInspectionWork) => boolean,
): AutoMovieRenderInspectionCamera.IObservePlacedResult {
  const { sample, targets } = props;
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const distinct: readonly AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] =
    distinctCameraRequirements(targets);
  if (distinct.length === 0) return { findings, coverage };

  const preview: boolean = sample.mode === "viewer";
  /** Whether a check runs. A refused one still reads what bounds alone settle. */
  function admits(kind: ICameraInspectionWork["kind"]): boolean {
    return expired?.({ kind, count: 1 }) !== true;
  }
  // Settle matrices and share projection/frustum and lazy blocker traversal
  // once across all requirements in the same placed sample.
  sample.scene.updateMatrixWorld();
  updateWorldPlacement(sample.camera);
  const cameraScene: ICameraRayScene = prepareCameraRayScene(
    sample.scene,
    sample.camera,
    STOCK_CAMERA_THREE,
  );
  const subjectBoxes: IAutoMovieSubjectBox[] = [];
  for (const requirement of distinct) {
    const { path, target, targetBounds, maxOcclusionRatio } = requirement;
    const input: AutoMovieRenderInspectionCamera.IObserveProps = {
      scene: sample.scene,
      camera: sample.camera,
      target,
      ...(targetBounds === undefined ? {} : { targetBounds }),
    };
    const raster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"] =
      !preview && maxOcclusionRatio !== undefined
        ? sample.auditRaster
        : undefined;
    // Share the settled scene and retain stock target meshes/bounds for the
    // subsequent near-clip and frame-edge surface checks.
    const prepared: IPreparedCameraSubject = {
      worldCurrent: true,
      cameraScene,
      three: STOCK_CAMERA_THREE,
      retainStock: true,
    };
    const traced: boolean = raster === undefined && admits("camera-rays");
    const initial: IAutoMovieCameraInspection.IResult = observeCameraSubject(
      { ...input, triangleBudget: traced ? Number.MAX_SAFE_INTEGER : 0 },
      prepared,
    );
    const grade: IAutoMovieCameraInspection.Framing = initial.framing;
    const subjectBox: IAutoMovieSubjectBox | undefined =
      targetBounds ?? prepared.bounds;
    if (subjectBox !== undefined) subjectBoxes.push(subjectBox);
    const framing: IRow = {
      check: "camera-framing",
      key: path,
      required: true,
    };
    const occlusion: IRow = {
      check: "camera-occlusion",
      key: path,
      required: maxOcclusionRatio !== undefined,
    };
    if (grade === "unavailable") {
      const missing: IAutoMovieInspectionDiagnostics.IUnperformedCoverage = {
        success: false,
        type: "unsupported",
        code: "subject-bounds-unavailable",
        reason: "No certified placed subject bounds for the delivery projection.",
      };
      coverage.push({ ...framing, ...missing });
      if (occlusion.required) coverage.push({ ...occlusion, ...missing });
      continue;
    }
    coverage.push({ ...framing, success: true });
    if (
      grade === "outside" ||
      grade === "before-near" ||
      grade === "past-far"
    ) {
      const failure: IObservePlacedCameraFailure = FRAMING_FAILURES[grade];
      findings.push({
        check: framing.check,
        key: path,
        code: failure.code,
        paths: [path],
        category: "error",
        confidence: "confirmed",
        message: `Required subject ${path} ${failure.description}.`,
        witness: {},
      });
      if (occlusion.required)
        coverage.push({
          ...occlusion,
          success: false,
          type: "excluded",
          code: "subject-out-of-frame",
          reason: "Framing already excludes the required subject.",
        });
      continue;
    }

    // A subject still in frame is cut open where the camera has entered it.
    const nearClip: IRow = {
      check: "camera-near-clip",
      key: path,
      required: true,
    };
    const meshes: Mesh[] | undefined =
      prepared?.meshes ??
      (target === undefined || sample.scene.overrideMaterial !== null
        ? undefined
        : listCameraSubjectMeshes(target, sample.camera));
    const clipBounds: IAutoMovieSubjectBox | undefined =
      targetBounds ?? prepared?.bounds;
    // Both passes read the same placed mesh before any other observation.
    // Custom vertex readers ignore this cache and retain their read order.
    let placedVertices: ICameraWorldVertexCache | undefined;
    const shareVertices: Parameters<typeof measureCameraNearClip>[1] =
      grade === "crosses-side" && meshes?.length === 1
        ? (vertexCount?: number): ICameraWorldVertexCache =>
            (placedVertices ??= {
              coords: new Float64Array((vertexCount ?? 0) * 3),
              seen: new Uint8Array(vertexCount ?? 0),
            })
        : undefined;
    const planes: boolean = admits("camera-planes");
    const clipTriangles: number = planes ? Number.MAX_SAFE_INTEGER : 0;
    const clip: IAutoMovieResult<AutoMovieRenderInspectionCamera.INearClipClear | AutoMovieRenderInspectionCamera.INearClipClipped, IAutoMovieNearClipError, null> =
      measureCameraNearClip(
        {
          camera: sample.camera,
          meshes,
          ...(clipBounds === undefined ? {} : { bounds: clipBounds }),
          triangleBudget: clipTriangles,
        },
        shareVertices,
      );
    const clipError = clip.success ? undefined : clip.errors[0]!;
    const clipped = clip.value;
    coverage.push(clipError === undefined
      ? { ...nearClip, success: true }
      : {
          ...nearClip,
          success: false,
          ...(planes || clipError.cause !== "over-budget"
            ? { type: "unsupported", code: clipError.cause, reason: clipError.reason }
            : NOT_REACHED),
        },
    );
    if (clip.success && clipped?.type === "clipped") {
      findings.push({
        check: nearClip.check,
        key: path,
        code: "camera-subject-clipped-near",
        paths: [path],
        category: "error",
        confidence: clipped.opaque ? "confirmed" : "candidate",
        message: `The delivery near plane cuts ${clipped.depth.toFixed(3)} m into required subject ${path}.`,
        witness: {
          point: clipped.cut,
          rank: clipped.depth,
          measurements: [
            {
              name: "near-plane-intrusion",
              value: clipped.depth,
              unit: "metres",
            },
            {
              name: "near-clip-triangles",
              value: clipped.triangles,
              unit: "triangles",
            },
          ],
        },
      });
    }

    // A frame side may cut a subject still in frame. The surface work was
    // admitted together with the near clip's.
    const edge: IRow = {
      check: "camera-frame-edge",
      key: path,
      required: false,
    };
    if (grade === "possible") coverage.push({ ...edge, success: true });
    else {
      const edgeBounds: IAutoMovieSubjectBox | undefined =
        targetBounds ??
        (clip.success && clipped?.type === "clear" && clipped.triangles === 0
          ? prepared?.bounds
          : undefined);
      coverage.push(
        reportFrameEdge(
          findings,
          edge,
          measureCameraFrameEdge(
            {
              camera: sample.camera,
              meshes,
              ...(edgeBounds === undefined ? {} : { bounds: edgeBounds }),
              triangleBudget:
                clip.success
                  ? clipTriangles - (clipped?.triangles ?? 0)
                  : clip.errors[0]!.cause === "over-budget" ? 0 : clipTriangles,
            },
            shareVertices,
          ),
        ),
      );
    }
    if (
      maxOcclusionRatio !== undefined &&
      (maxOcclusionRatio < 0 || maxOcclusionRatio > 1)
    ) {
      coverage.push({
        ...occlusion,
        success: false,
        type: "unsupported",
        code: "limit-out-of-range",
        reason: "The authored maximum occlusion ratio must be in [0, 1].",
      });
      continue;
    }

    // An authored ratio needs exact pixels, which only a host renderer gives.
    let audit: Pick<
      IAutoMovieInspectionDiagnostics.IUnperformedCoverage,
      "code" | "reason"
    > = {
      code: "needs-renderer-audit",
      reason:
        "Matched pixel coverage needs the capture or delivery host's renderer audit.",
    };
    if (
      raster !== undefined &&
      target !== undefined &&
      maxOcclusionRatio !== undefined
    ) {
      const attempt: IAutoMovieResult<AutoMovieRenderInspectionCamera.IMeasuredPlacedPixels, IAutoMoviePlacedPixelsError, null> =
        measureCameraOcclusionPixels(
          {
            ...raster,
            scene: sample.scene,
            camera: sample.camera,
            target,
            width: sample.width,
            height: sample.height,
          },
          lease,
        );
      if (attempt.success && attempt.value !== null) {
        coverage.push({ ...occlusion, success: true });
        reportPixels(findings, path, attempt.value, maxOcclusionRatio, grade);
        continue;
      }
      if (!attempt.success) {
        const { cause, reason } = attempt.errors[0]!;
        audit = { code: cause, reason };
      }
    }

    const observation: IAutoMovieCameraInspection.IOcclusion =
      raster === undefined
        ? initial.occlusion
        : observeCameraSubject(
            {
              ...input,
              triangleBudget: Number.MAX_SAFE_INTEGER,
            },
            {
              worldCurrent: true,
              cameraScene,
              three: STOCK_CAMERA_THREE,
            },
          ).occlusion;
    if (
      observation.status === "witnesses" &&
      observation.samples.blocked > 0 &&
      observation.samples.clear === 0
    ) {
      const { blocked, clear, blocker } = observation.samples;
      findings.push({
        check: occlusion.check,
        key: path,
        code: "camera-subject-occluded",
        paths: [path],
        category: "error",
        confidence: "candidate",
        message: `Opaque geometry interrupts the sampled delivery rays to required subject ${path}.`,
        witness: {
          ...(blocker === undefined ? {} : { point: blocker }),
          rank: blocked,
          measurements: [
            { name: "blocked-rays", value: blocked, unit: "rays" },
            { name: "clear-rays", value: clear, unit: "rays" },
          ],
        },
      });
    }

    // A required ratio waits for a renderer or was refused by the audit; an
    // optional sparse check fails in unbudgeted hosts only on unsupported geometry.
    coverage.push(
      occlusion.required
        ? {
            ...occlusion,
            success: false,
            type: raster === undefined ? "deferred" : "unsupported",
            ...audit,
          }
        : observation.status === "witnesses"
          ? { ...occlusion, success: true }
          : {
              ...occlusion,
              success: false,
              ...(raster === undefined && !traced
                ? NOT_REACHED
                : {
                    type: "unsupported",
                    code: "no-ray-reached-subject",
                    reason: "No sparse delivery ray reached the subject's surface.",
                  }),
            },
    );
  }

  // The frame itself: a near surface that is no required subject may own it.
  if (props.nearSurface !== undefined)
    coverage.push(
      reportNearSurface(findings, {
        sample,
        subjects: distinct.flatMap(
          (
            requirement: AutoMovieRenderInspectionCamera.IObservePlacedRequirement,
          ): Object3D[] =>
            requirement.target === undefined ? [] : [requirement.target],
        ),
        subjectDepth: nearestCameraDepth(sample.camera, subjectBoxes),
        limit: props.nearSurface,
        triangleBudget: admits("camera-surfaces") ? Number.MAX_SAFE_INTEGER : 0,
      }),
    );
  return { findings, coverage };
}
