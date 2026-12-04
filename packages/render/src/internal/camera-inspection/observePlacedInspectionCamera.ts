import { AutoMovieEngineProductionValidation } from "@automovie/engine";
import type {
  IAutoMovieCameraInspection,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { Mesh, Object3D, type Vector3 } from "three";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { listCameraSubjectMeshes } from "./listCameraSubjectMeshes";
import { measureCameraFrameEdge } from "./measureCameraFrameEdge";
import { measureCameraNearClip } from "./measureCameraNearClip";
import { measureCameraOcclusionPixels } from "./measureCameraOcclusionPixels";
import type { ICameraOcclusionPixelMeasurement } from "./ICameraOcclusionPixelMeasurement";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import type { IPreparedCameraSubject } from "./IPreparedCameraSubject";
import { observeCameraSubject } from "./observeCameraSubject";
import { observeInspectionCamera } from "./observeInspectionCamera";
import { measureInspectionNearSurface } from "./measureInspectionNearSurface";

/**
 * Observe active, source-owned requirements on the host's original delivery
 * camera.
 *
 * The interactive Viewer checks each painted frame under fixed triangle
 * budgets and reports a check they stop as `deferred`. Capture and delivery
 * run every camera check without a budget, and they audit authored pixel
 * coverage with the host renderer, so they leave nothing deferred. A check
 * that cannot run on the subject at all is `unsupported` in every host.
 *
 * A subject whose bounds cross a side of the frame gets an optional
 * `camera-frame-edge` check: a cut by the frame edge is often the intended
 * composition, so it is a `frame-edge-cut` warning that never blocks
 * delivery.
 *
 * A sample with requirements also gets one `camera-near-surface` check keyed
 * `frame`, measured by {@link measureNearSurface} with every required
 * subject's root excluded. Without an authored `nearSurface` it runs at 1 m
 * and half the frame as an optional row whose breach is the
 * `camera-near-surface-dominates` warning; an authored limit makes the row
 * required and a breach an error. Skipped meshes inside the distance leave
 * the row unsupported and a breach a candidate.
 *
 * @param props The placed sample and the requirements active at its time.
 * @returns Findings and one coverage row per check and requirement.
 */
export function observePlacedInspectionCamera(
  props: AutoMovieRenderInspectionCamera.IObservePlacedProps,
): AutoMovieRenderInspectionCamera.IObservePlacedResult {
  /*
   * Observe active, source-owned requirements on the host's original delivery
   * camera.
   *
   * The interactive Viewer checks each painted frame under fixed triangle budgets
   * and reports a check they stop as `deferred`. Capture and delivery run every
   * camera check without a budget, and they audit authored pixel coverage with
   * the host renderer, so they leave nothing deferred. A check that cannot run on
   * the subject at all is `unsupported` in every host.
   *
   * A subject whose bounds cross a side of the frame gets an optional
   * `camera-frame-edge` check: a cut by the frame edge is often the intended
   * composition, so it is a `frame-edge-cut` warning that never blocks delivery.
   *
   * A sample with requirements also gets one frame-level `camera-near-surface`
   * check, keyed `frame`: surfaces nearer than a distance that are under no
   * required subject must not cover more than a share of the frame. Without an
   * authored `nearSurface` limit it runs at 1 m and half the frame as an optional
   * `camera-near-surface-dominates` warning; an authored limit makes it required
   * and a breach an error.
   * Parameter props: The placed sample, the requirements active at its time and
   * the optional near-surface limit.
   * Returns: Findings and one coverage row per check and requirement, and one
   * near-surface row per frame.
   */
  const { sample, targets } = props;
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const distinct: Map<
    string,
    AutoMovieRenderInspectionCamera.IObservePlacedRequirement
  > = new Map(
    targets.map(
      (
        requirement: AutoMovieRenderInspectionCamera.IObservePlacedRequirement,
      ): [
        string,
        AutoMovieRenderInspectionCamera.IObservePlacedRequirement,
      ] => [requirement.path, requirement],
    ),
  );
  if (distinct.size === 0) return { findings, coverage };

  // Only the interactive preview is budgeted; capture and delivery must finish.
  const preview: boolean = sample.mode === "viewer";
  function share(budget: number): number {
    return preview
      ? Math.floor(budget / distinct.size)
      : Number.MAX_SAFE_INTEGER;
  }
  const rayTriangles: number = share(PREVIEW_RAY_TRIANGLE_BUDGET);
  const clipTriangles: number = share(PREVIEW_NEAR_CLIP_TRIANGLE_BUDGET);
  for (const requirement of distinct.values()) {
    const { path, target, targetBounds, maxOcclusionRatio } = requirement;
    const input: AutoMovieRenderInspectionCamera.IObserveProps = {
      scene: sample.scene,
      camera: sample.camera,
      target,
      ...(targetBounds === undefined ? {} : { targetBounds }),
      ...(maxOcclusionRatio === undefined ? {} : { maxOcclusionRatio }),
    };
    const raster: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"] =
      !preview && maxOcclusionRatio !== undefined
        ? sample.auditRaster
        : undefined;
    // Sparse rays update the live scene. The exact raster route instead runs
    // its renderer after the surface checks, so it can retain stock geometry.
    const prepared: IPreparedCameraSubject | undefined =
      raster === undefined ? undefined : {};
    const initial: IAutoMovieCameraInspection.IResult = observeCameraSubject(
      { ...input, triangleBudget: raster === undefined ? rayTriangles : 0 },
      prepared,
    );
    const grade: IAutoMovieCameraInspection.Framing = initial.framing;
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
      const reason: string =
        "No certified placed subject bounds for the delivery projection.";
      coverage.push({
        ...framing,
        success: false,
        type: "unsupported",
        reason,
      });
      if (occlusion.required)
        coverage.push({
          ...occlusion,
          success: false,
          type: "unsupported",
          reason,
        });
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
    let placedVertices: Map<number, Vector3> | undefined;
    const shareVertices: Parameters<typeof measureCameraNearClip>[1] =
      grade === "crosses-side" && meshes?.length === 1
        ? (): Map<number, Vector3> => (placedVertices ??= new Map())
        : undefined;
    const clip: AutoMovieRenderInspectionCamera.INearClipResult =
      measureCameraNearClip(
        {
          camera: sample.camera,
          meshes,
          ...(clipBounds === undefined ? {} : { bounds: clipBounds }),
          triangleBudget: clipTriangles,
        },
        shareVertices,
      );
    coverage.push(
      !clip.success && clip.type === "over-budget"
        ? {
            ...nearClip,
            success: false,
            type: "deferred",
            reason: clip.reason,
          }
        : !clip.success && clip.type === "unmeasured"
          ? {
              ...nearClip,
              success: false,
              type: "unsupported",
              reason: clip.reason,
            }
          : { ...nearClip, success: true },
    );
    if (clip.success && clip.type === "clipped")
      findings.push({
        check: nearClip.check,
        key: path,
        code: "camera-subject-clipped-near",
        paths: [path],
        category: "error",
        confidence: clip.opaque ? "confirmed" : "candidate",
        message: `The delivery near plane cuts ${clip.depth.toFixed(3)} m into required subject ${path}.`,
        witness: {
          point: clip.cut,
          rank: clip.depth,
          measurements: [
            { name: "near-plane-intrusion", value: clip.depth, unit: "metres" },
            {
              name: "near-clip-triangles",
              value: clip.triangles,
              unit: "triangles",
            },
          ],
        },
      });

    // A frame side may cut a subject still in frame; the surface work shares
    // the near clip's triangle allowance, so one budget bounds both checks.
    const edge: IRow = {
      check: "camera-frame-edge",
      key: path,
      required: false,
    };
    if (grade === "possible") coverage.push({ ...edge, success: true });
    else {
      const edgeBounds: IAutoMovieSubjectBox | undefined =
        targetBounds ??
        (clip.success && clip.type === "clear" && clip.triangles === 0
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
                !clip.success && clip.type === "over-budget"
                  ? 0
                  : !clip.success && clip.type === "unmeasured"
                    ? clipTriangles
                    : clipTriangles - clip.triangles,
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
        reason: "The authored maximum occlusion ratio must be in [0, 1].",
      });
      continue;
    }

    // An authored ratio needs exact pixels, which only a host renderer gives.
    let audit: string =
      "Matched pixel coverage needs the capture or delivery host's renderer audit.";
    if (
      raster !== undefined &&
      target !== undefined &&
      maxOcclusionRatio !== undefined
    ) {
      const attempt: ICameraOcclusionPixelMeasurement =
        measureCameraOcclusionPixels({
          ...raster,
          scene: sample.scene,
          camera: sample.camera,
          target,
          width: sample.width,
          height: sample.height,
        });
      if (attempt.success) {
        coverage.push({ ...occlusion, success: true });
        reportPixels(findings, path, attempt, maxOcclusionRatio, grade);
        continue;
      }
      audit = attempt.reason;
    }

    const observation: IAutoMovieCameraInspection.IOcclusion =
      raster === undefined
        ? initial.occlusion
        : observeInspectionCamera({
            ...input,
            triangleBudget: rayTriangles,
          }).occlusion;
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
            reason: audit,
          }
        : observation.status === "witnesses"
          ? { ...occlusion, success: true }
          : {
              ...occlusion,
              success: false,
              type: preview ? "deferred" : "unsupported",
              reason: "No sparse delivery ray reached the subject's surface.",
            },
    );
  }

  // The frame itself: a near surface that is no required subject may own it.
  coverage.push(
    reportNearSurface(findings, {
      sample,
      subjects: [...distinct.values()].flatMap(
        (
          requirement: AutoMovieRenderInspectionCamera.IObservePlacedRequirement,
        ): Object3D[] =>
          requirement.target === undefined ? [] : [requirement.target],
      ),
      authored: props.nearSurface,
      triangleBudget: preview
        ? PREVIEW_NEAR_SURFACE_TRIANGLE_BUDGET
        : Number.MAX_SAFE_INTEGER,
    }),
  );
  return { findings, coverage };
}

/*
 * The near-surface limit a frame takes when the source authors none.
 *
 * A frame dominated by a near surface is a composition defect the source may
 * intend, like a cut by the frame edge, so the unauthored check warns and never
 * blocks delivery. 1 m keeps a close-up or over-the-shoulder subject out of the
 * count, since subjects are excluded, while a wall within arm's reach of the
 * lens counts; half the frame is the share at which one surface owns the
 * picture.
 */
const DEFAULT_NEAR_SURFACE: AutoMovieRenderInspectionCamera.INearSurfaceLimit =
  { distance: 1, maxCoverage: 0.5 };

/*
 * Viewer-only cap, per painted frame, on the near-mesh triangles the
 * near-surface check reads. Not yet measured against a frame budget; it stays
 * a quarter of the near-clip allowance, since only meshes reaching inside the
 * distance pay.
 */
const PREVIEW_NEAR_SURFACE_TRIANGLE_BUDGET: number = 50_000;

/*
 * Viewer-only cap, per painted frame and shared by its subjects, on candidate
 * triangles before each subject's at-most-nine-ray occlusion check.
 */
const PREVIEW_RAY_TRIANGLE_BUDGET: number = 3_000;

/*
 * Viewer-only cap, per painted frame and shared by its subjects, on drawn
 * triangles the near-plane clip and then the frame-edge cut examine. Only
 * meshes whose box reaches in front of the near plane in view pay for the
 * first, and only subjects whose bounds cross a side of the frame for the
 * second.
 */
const PREVIEW_NEAR_CLIP_TRIANGLE_BUDGET: number = 200_000;

/*
 * A stable diagnostic text for each confirmed framing exclusion.
 */
const FRAMING_FAILURES: Readonly<
  Record<"outside" | "before-near" | "past-far", IFramingFailuresEntry>
> = {
  outside: {
    code: "camera-subject-outside-frame",
    description: "is wholly outside the delivery frame",
  },
  "before-near": {
    code: "camera-subject-before-near",
    description: "is wholly before the delivery near plane",
  },
  "past-far": {
    code: "camera-subject-past-far",
    description: "is wholly beyond the delivery far plane",
  },
};

/*
 * Measure the frame's near non-subject surfaces, push a finding when they cover
 * more than the limit, and return the check's coverage row.
 *
 * An authored limit makes the row required and a breach an error; the default
 * limit leaves the row optional and a breach a warning. An authored limit
 * outside its domain, or a scene whose materials an override hides, leaves the
 * row unsupported; a budget stop leaves it deferred. Meshes the measure had to
 * skip inside the distance leave the row unsupported, naming them, and make a
 * breach the measured surfaces still show a candidate.
 */
function reportNearSurface(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  props: IReportNearSurfaceProps,
): IAutoMovieInspectionDiagnostics.ICoverage {
  const {
    sample,
    subjects,
    authored,
    triangleBudget,
  }: IReportNearSurfaceProps = props;
  const limit: AutoMovieRenderInspectionCamera.INearSurfaceLimit =
    authored ?? DEFAULT_NEAR_SURFACE;
  const row: IRow = {
    check: "camera-near-surface",
    key: "frame",
    required: authored !== undefined,
  };
  if (limit.distance <= 0 || limit.maxCoverage < 0 || limit.maxCoverage > 1)
    return {
      ...row,
      success: false,
      type: "unsupported",
      reason:
        "The authored near-surface distance must be positive and its maximum coverage in [0, 1].",
    };
  if (sample.scene.overrideMaterial !== null)
    return {
      ...row,
      success: false,
      type: "unsupported",
      reason: "An override material hides which surfaces draw opaque.",
    };
  const measured: AutoMovieRenderInspectionCamera.INearSurfaceResult =
    measureInspectionNearSurface({
      scene: sample.scene,
      camera: sample.camera,
      subjects,
      distance: limit.distance,
      triangleBudget,
    });
  if (!measured.success)
    return {
      ...row,
      success: false,
      type: "deferred",
      reason: measured.reason,
    };
  const {
    fraction,
    nodes,
    rays,
    skipped,
  }: AutoMovieRenderInspectionCamera.INearSurface = measured.value;
  if (fraction > limit.maxCoverage && nodes.length !== 0)
    findings.push({
      check: row.check,
      key: row.key,
      code: "camera-near-surface-dominates",
      paths: nodes.map(
        (node: AutoMovieRenderInspectionCamera.INearSurfaceNode): string =>
          node.path,
      ),
      category: authored === undefined ? "warning" : "error",
      confidence: skipped.length === 0 ? "confirmed" : "candidate",
      message: `Surfaces nearer than ${limit.distance} m that are no required subject cover ${(fraction * 100).toFixed(1)}% of the delivery frame, most of it ${nodes[0]!.path}.`,
      witness: {
        point: nodes[0]!.point,
        rank: fraction,
        measurements: [
          {
            name: "near-surface-coverage",
            value: fraction,
            limit: limit.maxCoverage,
            unit: "fraction",
          },
          {
            name: "near-surface-distance",
            value: limit.distance,
            unit: "metres",
          },
          { name: "near-surface-rays", value: rays, unit: "rays" },
        ],
      },
    });
  // A mesh the CPU cannot read may cover the frame or hide a counted surface
  // behind a subject, so the measured fraction does not settle the check.
  return skipped.length === 0
    ? { ...row, success: true }
    : {
        ...row,
        success: false,
        type: "unsupported",
        reason: `Instanced, batched or GPU-displaced meshes inside ${limit.distance} m cannot be read on the CPU: ${skipped.join(", ")}.`,
      };
}

/*
 * The frame, its subjects and the limit of one near-surface check.
 */
interface IReportNearSurfaceProps {
  /*
   * The settled sample.
   */
  sample: AutoMovieRenderInspectionCamera.IObservePlacedProps["sample"];

  /*
   * Resolved roots of the required subjects.
   */
  subjects: Object3D[];

  /*
   * The source-authored limit, if any.
   */
  authored: AutoMovieRenderInspectionCamera.INearSurfaceLimit | undefined;

  /*
   * Most near-mesh triangles to read.
   */
  triangleBudget: number;
}

/*
 * Independent diagnostic rows emitted by the placed camera observation.
 */
/*
 * A coverage row's identity before its outcome.
 */
type IRow = Pick<
  IAutoMovieInspectionDiagnostics.ICoverage,
  "check" | "key" | "required"
>;

/*
 * Report an exact pixel count that breaks the authored limit or finds no
 * subject.
 */
function reportPixels(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  path: string,
  attempt: Extract<ICameraOcclusionPixelMeasurement, { success: true }>,
  maxOcclusionRatio: number,
  grade: IAutoMovieCameraInspection.Framing,
): void {
  const result: IAutoMovieCameraInspection.IOcclusion =
    AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection({
      framing: grade,
      pixels: attempt.pixels,
      maxOcclusionRatio,
    }).occlusion;
  if (result.status !== "above-limit" && result.status !== "no-target-pixels")
    return;
  const empty: boolean = result.status === "no-target-pixels";
  findings.push({
    check: "camera-occlusion",
    key: path,
    code: empty ? "camera-subject-no-pixels" : "camera-subject-occluded",
    paths: [path],
    category: "error",
    confidence: "confirmed",
    message: empty
      ? `Required subject ${path} covers no pixels in the isolated delivery image.`
      : `Required subject ${path} exceeds its maximum delivery pixel occlusion.`,
    witness: {
      rank: result.status === "above-limit" ? result.ratio : 0,
      measurements: [
        {
          name: "isolated-target-pixels",
          value: attempt.pixels.isolated,
          unit: "pixels",
        },
        {
          name: "visible-target-pixels",
          value: attempt.pixels.visible,
          unit: "pixels",
        },
        { name: "camera-audit-passes", value: attempt.passes, unit: "passes" },
        ...(result.status === "above-limit"
          ? [
              {
                name: "occlusion-ratio",
                value: result.ratio,
                limit: maxOcclusionRatio,
                unit: "fraction",
              },
            ]
          : []),
      ],
    },
  });
}

/*
 * Report a cut by the frame's sides as a warning and return its coverage row.
 *
 * A cut confirmed on an opaque drawn surface is `confirmed`; one seen only on a
 * transparent surface, or inferred from bounds the surface could not check, is
 * a `candidate`. A budget stop leaves the row `deferred` and an unreadable
 * surface leaves it `unsupported`, each with its candidate.
 */
function reportFrameEdge(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  row: IRow,
  result: AutoMovieRenderInspectionCamera.IFrameEdgeResult,
): IAutoMovieInspectionDiagnostics.ICoverage {
  if (!result.success)
    return {
      ...row,
      success: false,
      type: "unsupported",
      reason: result.reason,
    };
  if (
    result.type === "inside" ||
    (result.surface.success && result.surface.type === "clear")
  )
    return { ...row, success: true };
  const { crossings, surface } = result;
  const extents: number[] = crossings.flatMap(
    (crossing: AutoMovieRenderInspectionCamera.IFrameEdgeCrossing): number[] =>
      crossing.extent === undefined ? [] : [crossing.extent],
  );
  const sides: string = crossings
    .map(
      (crossing: AutoMovieRenderInspectionCamera.IFrameEdgeCrossing): string =>
        crossing.side,
    )
    .join(" ");
  const confirmed: boolean =
    surface.success && surface.type === "cut" && surface.opaque;
  findings.push({
    check: row.check,
    key: row.key,
    code: "frame-edge-cut",
    paths: [row.key],
    category: "warning",
    confidence: confirmed ? "confirmed" : "candidate",
    message: `Required subject ${row.key} ${confirmed ? "is" : "may be"} cut by the ${sides.replaceAll(" ", " and ")} ${crossings.length > 1 ? "edges" : "edge"} of the delivery frame.`,
    witness: {
      rank: Math.max(...extents),
      measurements: [
        { name: "crossed-sides", value: sides, unit: "sides" },
        ...crossings.flatMap(
          (
            crossing: AutoMovieRenderInspectionCamera.IFrameEdgeCrossing,
          ): IAutoMovieInspectionDiagnostics.IMeasurement[] =>
            crossing.extent === undefined
              ? []
              : [
                  {
                    name: `${crossing.side}-edge-extent`,
                    value: crossing.extent,
                    unit: "normalized device units",
                  },
                ],
        ),
        ...(surface.success && surface.type === "cut"
          ? [
              {
                name: "frame-edge-triangles",
                value: surface.triangles,
                unit: "triangles",
              },
              ...(surface.fraction === undefined
                ? []
                : [
                    {
                      name: "visible-fraction-by-projected-surface-area",
                      value: surface.fraction,
                      unit: "fraction",
                    },
                  ]),
            ]
          : []),
      ],
    },
  });
  return surface.success && surface.type === "cut"
    ? { ...row, success: true }
    : {
        ...row,
        success: false,
        type: surface.type === "over-budget" ? "deferred" : "unsupported",
        reason: surface.reason,
      };
}

interface IObservePlacedCameraFailure {
  code: string;
  description: string;
}

interface IFramingFailuresEntry {
  code: string;
  description: string;
}
