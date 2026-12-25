import type {
  IAutoMovieCameraInspection,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieNearClipError,
  IAutoMoviePlacedPixelsError,
  IAutoMovieResult,
  IAutoMovieSemanticMaskBinding,
  IAutoMovieSemanticMaskEntry,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { Mesh, Object3D, Scene, Camera } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { maskRoots } from "../semantic-mask/maskRoots";
import { nearestSemanticMaskRoot } from "../semantic-mask/nearestSemanticMaskRoot";
import { readSceneSemanticMask } from "../semantic-mask/readSceneSemanticMask";
import { isMesh } from "../three-kinds/isMesh";
import { FRAMING_FAILURES } from "./FRAMING_FAILURES";
import type { IBodyPictures } from "./IBodyPictures";
import type { ICameraInspectionWork } from "./ICameraInspectionWork";
import type { ICameraOcclusionFrame } from "./ICameraOcclusionFrame";
import type { ICameraOcclusionLease } from "./ICameraOcclusionLease";
import type { ICameraOcclusionRegion } from "./ICameraOcclusionRegion";
import type { ICameraOcclusionScratch } from "./ICameraOcclusionScratch";
import type { ICameraRayScene } from "./ICameraRayScene";
import type { ICameraWorldVertexCache } from "./ICameraWorldVertexCache";
import type { IObservePlacedCameraFailure } from "./IObservePlacedCameraFailure";
import type { IPreparedCameraSubject } from "./IPreparedCameraSubject";
import type { IRow } from "./IRow";
import { NOT_REACHED } from "./NOT_REACHED";
import { OCCLUSION_SAMPLES } from "./OCCLUSION_SAMPLES";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { createCameraWorldVertexCache } from "./createCameraWorldVertexCache";
import { distinctCameraRequirements } from "./distinctCameraRequirements";
import { listCameraSubjectMeshes } from "./listCameraSubjectMeshes";
import { measureCameraFrameEdge } from "./measureCameraFrameEdge";
import { measureCameraNearClip } from "./measureCameraNearClip";
import { measureCameraOcclusionPixels } from "./measureCameraOcclusionPixels";
import { nearestCameraDepth } from "./nearestCameraDepth";
import { observeCameraSubject } from "./observeCameraSubject";
import { prepareCameraRayScene } from "./prepareCameraRayScene";
import { readSubjectRange } from "./readSubjectRange";
import { reportFrameEdge } from "./reportFrameEdge";
import { reportNearSurface } from "./reportNearSurface";
import { reportPixels } from "./reportPixels";
import { subjectRegion } from "./subjectRegion";
import { withBodyPictures } from "./withBodyPictures";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

const EMPTY_SOLID: ReadonlySet<Object3D> = new Set();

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
  const reqFindings: IAutoMovieInspectionDiagnostics.IFinding[][] = distinct.map(
    (): IAutoMovieInspectionDiagnostics.IFinding[] => [],
  );
  const reqCoverage: IAutoMovieInspectionDiagnostics.ICoverage[][] = distinct.map(
    (): IAutoMovieInspectionDiagnostics.ICoverage[] => [],
  );
  interface IPendingOcclusion {
    readonly index: number;
    readonly path: string;
    readonly target: Object3D;
    readonly maxOcclusionRatio: number;
    readonly grade: IAutoMovieCameraInspection.Framing;
    readonly input: AutoMovieRenderInspectionCamera.IObserveProps;
    readonly occlusion: IRow;
    readonly raster: NonNullable<IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"]>;
  }
  const pendingOcclusion: IPendingOcclusion[] = [];

  for (let reqIndex: number = 0; reqIndex < distinct.length; ++reqIndex) {
    const requirement: AutoMovieRenderInspectionCamera.IObservePlacedRequirement =
      distinct[reqIndex]!;
    const outFindings: IAutoMovieInspectionDiagnostics.IFinding[] =
      reqFindings[reqIndex]!;
    const outCoverage: IAutoMovieInspectionDiagnostics.ICoverage[] =
      reqCoverage[reqIndex]!;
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
      outCoverage.push({ ...framing, ...missing });
      if (occlusion.required) outCoverage.push({ ...occlusion, ...missing });
      continue;
    }
    outCoverage.push({ ...framing, success: true });
    if (
      grade === "outside" ||
      grade === "before-near" ||
      grade === "past-far"
    ) {
      const failure: IObservePlacedCameraFailure = FRAMING_FAILURES[grade];
      outFindings.push({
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
        outCoverage.push({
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
        ? (vertexCount: number): ICameraWorldVertexCache =>
            (placedVertices ??= createCameraWorldVertexCache(vertexCount))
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
    outCoverage.push(clipError === undefined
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
      outFindings.push({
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
    if (grade === "possible") outCoverage.push({ ...edge, success: true });
    else {
      const edgeBounds: IAutoMovieSubjectBox | undefined =
        targetBounds ??
        (clip.success && clipped?.type === "clear" && clipped.triangles === 0
          ? prepared?.bounds
          : undefined);
      outCoverage.push(
        reportFrameEdge(
          outFindings,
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
      outCoverage.push({
        ...occlusion,
        success: false,
        type: "unsupported",
        code: "limit-out-of-range",
        reason: "The authored maximum occlusion ratio must be in [0, 1].",
      });
      continue;
    }

    if (
      raster !== undefined &&
      target !== undefined &&
      maxOcclusionRatio !== undefined
    ) {
      pendingOcclusion.push({
        index: reqIndex,
        path,
        target,
        maxOcclusionRatio,
        grade,
        input,
        occlusion,
        raster,
      });
      continue;
    }

    finishSparseOcclusion(
      outFindings,
      outCoverage,
      path,
      occlusion,
      initial.occlusion,
      false,
      traced,
      {
        code: "needs-renderer-audit",
        reason:
          "Matched pixel coverage needs the capture or delivery host's renderer audit.",
      },
    );
  }

  const nearSubjects: Object3D[] =
    props.nearSurface === undefined
      ? []
      : distinct.flatMap(
          (
            requirement: AutoMovieRenderInspectionCamera.IObservePlacedRequirement,
          ): Object3D[] =>
            requirement.target === undefined ? [] : [requirement.target],
        );
  const subjectDepth: number | undefined =
    props.nearSurface === undefined
      ? undefined
      : nearestCameraDepth(sample.camera, subjectBoxes);
  const nearSurfaceNeedsRaster: boolean =
    props.nearSurface !== undefined &&
    !preview &&
    sample.auditRaster !== undefined &&
    isValidNearSurfaceLimit(props.nearSurface, subjectDepth);
  const nearFindings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  let nearCoverage: IAutoMovieInspectionDiagnostics.ICoverage | undefined;

  if (pendingOcclusion.length > 0 || nearSurfaceNeedsRaster) {
    const auditRaster: NonNullable<IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"]> =
      sample.auditRaster!;
    const renderer = auditRaster.renderer;
    const context: WebGLRenderingContext | WebGL2RenderingContext =
      renderer.getContext();
    const floatReady: boolean =
      !context.isContextLost() &&
      context.getExtension("EXT_color_buffer_float") !== null;
    if (floatReady) {
      const binding: IAutoMovieSemanticMaskBinding | null =
        pendingOcclusion.length > 0 ? readSceneSemanticMask(sample.scene) : null;
      const roots: ReadonlyMap<Object3D, IAutoMovieSemanticMaskEntry> | null =
        binding === null
          ? null
          : maskRoots({ scene: sample.scene, mask: binding.mask });
      const resolvedSubjects: ReadonlySet<Mesh>[] = pendingOcclusion.map(
        (entry): ReadonlySet<Mesh> =>
          listSubjectMeshes(sample.scene, sample.camera, entry.target, roots),
      );
      const hasAnyDrawnOcclusion: boolean =
        sample.width >= 1 &&
        sample.height >= 1 &&
        auditRaster.factor >= 1 &&
        resolvedSubjects.some((set): boolean => set.size > 0);
      if (hasAnyDrawnOcclusion || nearSurfaceNeedsRaster) {
        const wholeCache: Map<
          string,
          { readonly window: IBodyPictures.IWindow; pixels: Float32Array | null }
        > = planSharedWholeWindows(
          pendingOcclusion,
          resolvedSubjects,
          sample.camera,
          sample.width,
          sample.height,
          context,
          renderer.capabilities.maxTextureSize,
        );
        const failedOcclusion: {
          readonly entry: IPendingOcclusion;
          readonly audit: Pick<
            IAutoMovieInspectionDiagnostics.IUnperformedCoverage,
            "code" | "reason"
          >;
        }[] = [];
        const runFrameAudit = (scratch: ICameraOcclusionScratch): void => {
          withBodyPictures(
            {
              renderer,
              scene: sample.scene,
              camera: sample.camera,
              solid: EMPTY_SOLID,
            },
            (pictures: IBodyPictures): void => {
              const shared: ICameraOcclusionFrame = {
                pictures,
                scratch,
                roots,
                worldCurrent: true,
                wholeCache,
              };
              for (let i: number = 0; i < pendingOcclusion.length; ++i) {
                const entry: IPendingOcclusion = pendingOcclusion[i]!;
                shared.subject = resolvedSubjects[i]!;
                const failedAudit = tryPendingOcclusionPixels(entry, lease, shared);
                if (failedAudit !== null)
                  failedOcclusion.push({ entry, audit: failedAudit });
              }
              if (props.nearSurface !== undefined) {
                nearCoverage = reportNearSurface(nearFindings, {
                  sample,
                  subjects: nearSubjects,
                  subjectDepth,
                  limit: props.nearSurface,
                  triangleBudget: admits("camera-surfaces")
                    ? Number.MAX_SAFE_INTEGER
                    : 0,
                  lease,
                  drawnPictures: { pictures, scratch },
                });
              }
            },
          );
        };
        if (lease !== undefined && lease.renderer === renderer)
          runFrameAudit(lease.scratch);
        else withCameraOcclusionScratch(runFrameAudit);
        // Run sparse ray fallbacks only after `withBodyPictures` has restored
        // original materials and layer masks on the scene.
        for (const { entry, audit } of failedOcclusion)
          runSparseOcclusionFallback(entry, audit);
      } else {
        for (const entry of pendingOcclusion) {
          const failedAudit = tryPendingOcclusionPixels(entry, lease, undefined);
          if (failedAudit !== null) runSparseOcclusionFallback(entry, failedAudit);
        }
      }
    } else {
      for (const entry of pendingOcclusion) {
        const failedAudit = tryPendingOcclusionPixels(entry, lease, undefined);
        if (failedAudit !== null) runSparseOcclusionFallback(entry, failedAudit);
      }
    }
  }

  for (let i: number = 0; i < distinct.length; ++i) {
    findings.push(...reqFindings[i]!);
    coverage.push(...reqCoverage[i]!);
  }

  // The frame itself: a near surface that is no required subject may own it.
  if (props.nearSurface !== undefined) {
    if (nearCoverage !== undefined) {
      findings.push(...nearFindings);
      coverage.push(nearCoverage);
    } else {
      coverage.push(
        reportNearSurface(findings, {
          sample,
          subjects: nearSubjects,
          subjectDepth,
          limit: props.nearSurface,
          triangleBudget: admits("camera-surfaces")
            ? Number.MAX_SAFE_INTEGER
            : 0,
          lease,
        }),
      );
    }
  }
  return { findings, coverage };

  function tryPendingOcclusionPixels(
    entry: IPendingOcclusion,
    activeLease: ICameraOcclusionLease | undefined,
    shared: ICameraOcclusionFrame | undefined,
  ): Pick<
    IAutoMovieInspectionDiagnostics.IUnperformedCoverage,
    "code" | "reason"
  > | null {
    const outFindings: IAutoMovieInspectionDiagnostics.IFinding[] =
      reqFindings[entry.index]!;
    const outCoverage: IAutoMovieInspectionDiagnostics.ICoverage[] =
      reqCoverage[entry.index]!;
    const attempt: IAutoMovieResult<AutoMovieRenderInspectionCamera.IMeasuredPlacedPixels, IAutoMoviePlacedPixelsError, null> =
      measureCameraOcclusionPixels(
        {
          ...entry.raster,
          scene: sample.scene,
          camera: sample.camera,
          target: entry.target,
          width: sample.width,
          height: sample.height,
        },
        activeLease,
        shared,
      );
    if (attempt.success && attempt.value !== null) {
      outCoverage.push({ ...entry.occlusion, success: true });
      reportPixels(
        outFindings,
        entry.path,
        attempt.value,
        entry.maxOcclusionRatio,
        entry.grade,
      );
      return null;
    }
    if (!attempt.success) {
      const { cause, reason } = attempt.errors[0]!;
      return { code: cause, reason };
    }
    return {
      code: "needs-renderer-audit",
      reason:
        "Matched pixel coverage needs the capture or delivery host's renderer audit.",
    };
  }

  function runSparseOcclusionFallback(
    entry: IPendingOcclusion,
    audit: Pick<
      IAutoMovieInspectionDiagnostics.IUnperformedCoverage,
      "code" | "reason"
    >,
  ): void {
    const outFindings: IAutoMovieInspectionDiagnostics.IFinding[] =
      reqFindings[entry.index]!;
    const outCoverage: IAutoMovieInspectionDiagnostics.ICoverage[] =
      reqCoverage[entry.index]!;
    const observation: IAutoMovieCameraInspection.IOcclusion =
      observeCameraSubject(
        {
          ...entry.input,
          triangleBudget: Number.MAX_SAFE_INTEGER,
        },
        {
          worldCurrent: true,
          cameraScene,
          three: STOCK_CAMERA_THREE,
        },
      ).occlusion;
    finishSparseOcclusion(
      outFindings,
      outCoverage,
      entry.path,
      entry.occlusion,
      observation,
      true,
      true,
      audit,
    );
  }
}

function finishSparseOcclusion(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  coverage: IAutoMovieInspectionDiagnostics.ICoverage[],
  path: string,
  occlusion: IRow,
  observation: IAutoMovieCameraInspection.IOcclusion,
  hadRaster: boolean,
  traced: boolean,
  audit: Pick<
    IAutoMovieInspectionDiagnostics.IUnperformedCoverage,
    "code" | "reason"
  >,
): void {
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
  coverage.push(
    occlusion.required
      ? {
          ...occlusion,
          success: false,
          type: hadRaster ? "unsupported" : "deferred",
          ...audit,
        }
      : observation.status === "witnesses"
        ? { ...occlusion, success: true }
        : {
            ...occlusion,
            success: false,
            ...(!hadRaster && !traced
              ? NOT_REACHED
              : {
                  type: "unsupported",
                  code: "no-ray-reached-subject",
                  reason: "No sparse delivery ray reached the subject's surface.",
                }),
          },
  );
}

function isValidNearSurfaceLimit(
  limit: AutoMovieRenderInspectionCamera.INearSurfaceLimit,
  subjectDepth: number | undefined,
): boolean {
  const stated: number =
    "distance" in limit ? limit.distance : limit.subjectDistanceRatio;
  if (stated <= 0 || limit.maxCoverage < 0 || limit.maxCoverage > 1)
    return false;
  return "distance" in limit || subjectDepth !== undefined;
}

/** Visible meshes under `target` respecting the scene's precomputed semantic mask roots. */
function listSubjectMeshes(
  scene: Scene,
  camera: Camera,
  target: Object3D,
  roots: ReadonlyMap<Object3D, IAutoMovieSemanticMaskEntry> | null,
): ReadonlySet<Mesh> {
  const own: string | undefined = roots?.get(target)?.id;
  const meshes: Set<Mesh> = new Set();
  scene.traverseVisible((object: Object3D): void => {
    if (!isMesh(object) || !object.layers.test(camera.layers)) return;
    let under: boolean = false;
    for (let above: Object3D | null = object; above !== null; above = above.parent) {
      if (above === target) {
        under = true;
        break;
      }
    }
    if (!under) return;
    if (own !== undefined && nearestSemanticMaskRoot(object, roots!)?.id !== own)
      return;
    meshes.add(object);
  });
  return meshes;
}

/**
 * Pre-plan shared union whole-scene windows for scales with at least two
 * audited subjects so the whole-scene outline pass renders once per shared scale.
 */
function planSharedWholeWindows(
  pending: readonly { readonly raster: { readonly factor: number } }[],
  subjects: readonly ReadonlySet<Mesh>[],
  camera: Camera,
  width: number,
  height: number,
  context: WebGLRenderingContext | WebGL2RenderingContext,
  maxTextureSize: number,
): Map<string, { readonly window: IBodyPictures.IWindow; pixels: Float32Array | null }> {
  const result: Map<
    string,
    { readonly window: IBodyPictures.IWindow; pixels: Float32Array | null }
  > = new Map();
  if (pending.length < 2 || width < 1 || height < 1) return result;
  const viewport: ArrayLike<number> = context.getParameter(
    context.MAX_VIEWPORT_DIMS,
  );
  interface IGroup {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    readonly rasterWidth: number;
    readonly rasterHeight: number;
    count: number;
  }
  const groups: Map<string, IGroup> = new Map();
  for (let i: number = 0; i < pending.length; ++i) {
    const subject: ReadonlySet<Mesh> = subjects[i]!;
    if (subject.size === 0) continue;
    const factor: number = pending[i]!.raster.factor;
    if (factor < 1) continue;
    const range: ReturnType<typeof readSubjectRange> = readSubjectRange(
      subject,
      camera,
    );
    const look = (scale: number): IBodyPictures.IWindow | undefined => {
      const rw: number = width * scale;
      const rh: number = height * scale;
      const region: ICameraOcclusionRegion | undefined = subjectRegion(
        range,
        rw,
        rh,
        1,
      );
      return region === undefined
        ? undefined
        : { ...region, rasterWidth: rw, rasterHeight: rh };
    };
    const fits = (w: IBodyPictures.IWindow | undefined): boolean =>
      w !== undefined &&
      w.rasterWidth <= viewport[0]! &&
      w.rasterHeight <= viewport[1]! &&
      Math.max(w.width, w.height) <= maxTextureSize &&
      w.width * w.height <= OCCLUSION_SAMPLES.most;
    let scale: number = factor;
    while (scale > 1 && !fits(look(scale))) --scale;
    const win: IBodyPictures.IWindow | undefined = look(scale);
    if (!fits(win)) continue;
    const key: string = `${win!.rasterWidth}x${win!.rasterHeight}`;
    const existing: IGroup | undefined = groups.get(key);
    if (existing === undefined) {
      groups.set(key, {
        x0: win!.x,
        y0: win!.y,
        x1: win!.x + win!.width,
        y1: win!.y + win!.height,
        rasterWidth: win!.rasterWidth,
        rasterHeight: win!.rasterHeight,
        count: 1,
      });
    } else {
      if (win!.x < existing.x0) existing.x0 = win!.x;
      if (win!.y < existing.y0) existing.y0 = win!.y;
      if (win!.x + win!.width > existing.x1) existing.x1 = win!.x + win!.width;
      if (win!.y + win!.height > existing.y1) existing.y1 = win!.y + win!.height;
      ++existing.count;
    }
  }
  for (const [key, group] of groups) {
    if (group.count < 2) continue;
    const uw: number = group.x1 - group.x0;
    const uh: number = group.y1 - group.y0;
    if (
      Math.max(uw, uh) <= maxTextureSize &&
      uw * uh <= OCCLUSION_SAMPLES.most
    ) {
      result.set(key, {
        window: {
          x: group.x0,
          y: group.y0,
          width: uw,
          height: uh,
          rasterWidth: group.rasterWidth,
          rasterHeight: group.rasterHeight,
        },
        pixels: null,
      });
    }
  }
  return result;
}
