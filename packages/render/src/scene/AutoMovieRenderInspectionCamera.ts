import {
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineFraming,
  AutoMovieEngineMatrix4,
  AutoMovieEngineProductionValidation,
  AutoMovieEngineStaging,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieCameraInspection,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieEnvironment,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionView,
  IAutoMovieMeshRayHit,
  IAutoMovieModel,
  IAutoMovieResult,
  IAutoMovieResultFailure,
  IAutoMovieSpaceObservationStation,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";
import {
  Box3,
  Frustum,
  Matrix4,
  Mesh,
  Object3D,
  Plane,
  Scene,
  Vector3,
  type Camera,
  type OrthographicCamera,
  type PerspectiveCamera,
} from "three";

import type { IAutoMovieRenderDrawScene } from "../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawView } from "../draw/IAutoMovieRenderDrawView";
import { AutoMovieRenderSkinnedMesh } from "./AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderSubjectViewpoint } from "./AutoMovieRenderSubjectViewpoint";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderViewerSubjectBounds } from "./IAutoMovieRenderViewerSubjectBounds";
import type { IAutoMovieRenderViewerSubjectPose } from "./IAutoMovieRenderViewerSubjectPose";
import type { IAutoMovieRenderViewerViewpoint } from "./IAutoMovieRenderViewerViewpoint";
import { boundCameraSubject } from "../internal/camera-inspection/boundCameraSubject";
import { crossesFrustumPlane } from "../internal/camera-inspection/crossesFrustumPlane";
import { frameInspectionRay } from "../internal/diagnostic-overlays/frameInspectionRay";
import type { IInspectionFrameRay } from "../internal/diagnostic-overlays/IInspectionFrameRay";
import { listCameraSubjectMeshes } from "../internal/camera-inspection/listCameraSubjectMeshes";
import { measureCameraFrameEdge } from "../internal/camera-inspection/measureCameraFrameEdge";
import { measureCameraFrameEdgeSurface } from "../internal/camera-inspection/measureCameraFrameEdgeSurface";
import type { CameraFrameEdgeSurface } from "../internal/camera-inspection/CameraFrameEdgeSurface";
import { measureCameraNearClip } from "../internal/camera-inspection/measureCameraNearClip";
import { measureCameraOcclusionPixels } from "../internal/camera-inspection/measureCameraOcclusionPixels";
import type { ICameraOcclusionPixelMeasurement } from "../internal/camera-inspection/ICameraOcclusionPixelMeasurement";
import { readInspectionView } from "../internal/inspection-identity/readInspectionView";
import { sampleCameraOcclusion } from "../internal/camera-inspection/sampleCameraOcclusion";
import { snapshotInspectionSurfaces } from "../internal/collision-inspection/snapshotInspectionSurfaces";
import type { IInspectionSurface } from "../internal/collision-inspection/IInspectionSurface";
import type { InspectionSurfacesResult } from "../internal/collision-inspection/InspectionSurfacesResult";
import { isInspectionTriangleDrawn } from "../internal/collision-inspection/isInspectionTriangleDrawn";
import { frameViewerSubject } from "../internal/camera-inspection/frameViewerSubject";

/*
 * Smallest half extent a fitted view frames, metres, the framing owner's floor
 * for a box without size.
 */
const FLOOR: number = 0.5;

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
 * Rays along each side of the frame: 24, so the 576 rays resolve a near share
 * to 1/576 of the frame while the whole grid costs less than the triangle
 * reads it follows.
 */
const NEAR_SURFACE_GRID: number = 24;

/** Public operations for Auto Movie Render Inspection Camera. */
export namespace AutoMovieRenderInspectionCamera {
  /** Named input and result contracts for resolving one inspection view. */
  /** Inputs used to resolve an inspection camera and its record. */
  export interface IResolveViewProps {
    /** The view, as `parseInspectionView` read it. */
    view: IAutoMovieInspectionView;
    /** The view's text, kept in the record. */
    text: string;
    /** World box a fitted view frames, or null when nothing is drawn. */
    bounds: IAutoMovieRenderViewerSubjectBounds | null;
    /**
     * The subject's delivery camera: the film view itself, and the field of
     * view and clips the other views take.
     */
    camera: PerspectiveCamera;
    /** The subject's own views by name, each placing a camera at a second. */
    views?: Readonly<
      Record<string, (seconds: number) => IAutoMovieRenderDrawView>
    >;
    /** The film second drawn. */
    seconds: number;
    /** Picture width, pixels. */
    width: number;
    /** Picture height, pixels. */
    height: number;
  }

  /** Resolved camera and its serializable inspection camera record. */
  export interface IResolveViewResult {
    /** Resolved camera used to draw the inspection view. */
    camera: PerspectiveCamera | OrthographicCamera;
    /** Serializable camera and view record for the inspection result. */
    record: IAutoMovieInspectionCamera;
  }
  /** Named public input and result contracts for near-clip measurement. */
  /** The delivery camera and a required subject's admitted meshes. */
  export interface INearClipProps {
    /**
     * Delivery camera with its world matrices and projection, crop included,
     * already current.
     */
    camera: Camera;
    /**
     * Meshes from listCameraSubjectMeshes with current world matrices and
     * poses, or undefined when it refused the subject.
     */
    meshes: readonly Mesh[] | undefined;
    /**
     * Optional independently certified world envelope of the whole placed
     * subject, metres.
     */
    bounds?: IAutoMovieSubjectBox;
    /** Largest number of drawn triangles this call may examine. */
    triangleBudget: number;
  }

  /** Clear, clipped with its deepest witness, or unmeasured with a reason. */
  export type INearClipResult =
    | INearClipClear
    | INearClipClipped
    | INearClipOverBudget
    | INearClipUnmeasured;

  /** A near-clip check that found no surface in front of the near plane. */
  export interface INearClipClear {
    /**
     * Every examined triangle stays on or beyond the near plane inside the
     * frame.
     */
    success: true;
    /** Discriminator of a clear check. */
    type: "clear";
    /** Drawn triangles examined. */
    triangles: number;
  }

  /** A near-clip check that found a clipped surface, with its witness. */
  export interface INearClipClipped {
    /** Some drawn surface inside the frame lies in front of the near plane. */
    success: true;
    /** Discriminator of a clipped check. */
    type: "clipped";
    /** Drawn triangles examined. */
    triangles: number;
    /** Deepest intrusion in front of the near plane, world metres. */
    depth: number;
    /** World surface point of that intrusion, metres. */
    point: IAutoMovieVector3;
    /**
     * World point on the near plane at the same delivered pixel, metres, where
     * the cut shows in the frame.
     */
    cut: IAutoMovieVector3;
    /**
     * Whether the reported intrusion lies on an opaque stock surface; false
     * means the cut part may be invisible anyway.
     */
    opaque: boolean;
  }

  /** A near-clip check stopped by the caller's triangle budget. */
  export interface INearClipOverBudget {
    /**
     * The drawn triangles in front of the near plane exceed the caller's
     * budget; a larger budget completes the check.
     */
    success: false;
    /** Discriminator of a check over its budget. */
    type: "over-budget";
    /** How far the budget fell short. */
    reason: string;
  }

  /** A near-clip check that cannot run. */
  export interface INearClipUnmeasured {
    /**
     * The surface cannot be checked: an unreadable drawable or an invalid
     * budget.
     */
    success: false;
    /** Discriminator of an unmeasured check. */
    type: "unmeasured";
    /** Why the check cannot run. */
    reason: string;
  }

  /** Named public input and result contracts for original-camera observation. */
  /** The delivered camera and one source-resolved requirement, after placement. */
  export interface IObserveProps {
    /** Original displayed scene, before inspection overlays are installed. */
    scene: Scene;
    /** Output camera with delivery aspect and crop already applied. */
    camera: Camera;
    /** Resolved displayed root of the required subject, when available. */
    target: Object3D | undefined;
    /**
     * Optional independently certified full world envelope of the placed
     * subject.
     */
    targetBounds?: IAutoMovieSubjectBox;
    /** Source-authored maximum pixel-occlusion ratio. */
    maxOcclusionRatio?: number;
    /** Maximum total triangles admitted to the optional, nine-ray witness pass. */
    triangleBudget?: number;
    /**
     * Matching exact pixel observations, when a capture or delivery audit
     * obtained them.
     */
    pixels?: IAutoMovieCameraInspection.IPixels;
  }

  /** Named public input and result contracts for placed-camera observation. */
  /** A source requirement active in the placed sample. */
  export interface IObservePlacedRequirement {
    /** Stable path of the authored subject within its source scope. */
    readonly path: string;
    /** Source-resolved displayed object, absent when resolution failed. */
    readonly target: Object3D | undefined;
    /**
     * Authored maximum fraction, inclusive, when the source requires pixel
     * coverage.
     */
    readonly maxOcclusionRatio?: number;
    /** Optional certified envelope of the whole posed subject in world metres. */
    readonly targetBounds?: IAutoMovieSubjectBox;
  }

  /** Settled sample and its active source requirements. */
  export interface IObservePlacedProps {
    /**
     * Settled original scene and delivery projection, before inspection
     * effects.
     */
    sample: IAutoMovieRenderDrawScene.IPlacedSample;
    /** Source-owned requirements active at this sample's exact time. */
    targets: readonly IObservePlacedRequirement[];
    /**
     * Source-authored limit on near non-subject surfaces, which makes the
     * frame's `camera-near-surface` check required and a breach an error.
     * Absent, the check runs at 1 m and half the frame as a warning.
     */
    nearSurface?: INearSurfaceLimit;
  }

  /** A limit on how much of a frame near non-subject surfaces may cover. */
  export interface INearSurfaceLimit {
    /** Depth along the view axis below which a surface is near, metres. */
    readonly distance: number;
    /** Largest fraction of the frame near surfaces may cover, in [0, 1]. */
    readonly maxCoverage: number;
  }

  /** A delivered frame and what its near-surface measure leaves out. */
  export interface INearSurfaceProps {
    /** Settled original scene, before inspection overlays are installed. */
    scene: Scene;
    /** Delivery camera with its crop, aspect and world transform current. */
    camera: Camera;
    /** Roots of the subjects whose surfaces never count as near. */
    subjects: readonly Object3D[];
    /** Depth along the view axis below which a surface is near, metres. */
    distance: number;
    /** Most triangles of near meshes the measure may read. */
    triangleBudget: number;
  }

  /** The near-surface measure, or why it stopped. */
  export type INearSurfaceResult = INearSurfaceMeasured | INearSurfaceStopped;

  /** A near-surface measure that cast every ray. */
  export interface INearSurfaceMeasured {
    /** Every ray was cast. */
    success: true;
    /** The covered fraction and its nodes. */
    value: INearSurface;
  }

  /** A near-surface measure stopped by its triangle budget. */
  export interface INearSurfaceStopped {
    /** The near triangles exceed the budget; a larger budget completes it. */
    success: false;
    /** How far the budget fell short. */
    reason: string;
  }

  /** How much of a frame near non-subject surfaces cover, and which. */
  export interface INearSurface {
    /** Rays cast, each standing for an equal share of the frame. */
    rays: number;
    /** Fraction of the frame whose first opaque surface is near, in [0, 1]. */
    fraction: number;
    /** Triangles of near meshes read. */
    triangles: number;
    /**
     * Paths of instanced or batched meshes and GPU-displaced materials whose
     * world box reaches inside the distance, which the CPU cannot read and
     * `fraction` therefore leaves out, in scene order.
     */
    skipped: string[];
    /** Each near node, largest share first and then by path. */
    nodes: INearSurfaceNode[];
  }

  /** One near node's share of a frame. */
  export interface INearSurfaceNode {
    /** Inspection path of the near mesh. */
    path: string;
    /** Fraction of the frame it covers, in [0, 1]. */
    fraction: number;
    /** Its smallest depth among the rays it took, metres. */
    depth: number;
    /** World point at that depth, metres. */
    point: IAutoMovieVector3;
  }

  /**
   * Measure how much of a delivered frame is covered by surfaces nearer than a
   * distance that belong to no subject, such as a wall the camera faces at
   * close range.
   *
   * A fixed grid of 24 x 24 rays passes through the centres of equal cells of
   * the frame, each standing for 1/576 of its pixels. A ray is near when its
   * first opaque drawn surface beyond the near plane, a face its material culls
   * from the camera passed, lies at a depth along the view axis below
   * `distance` and under no subject root; a subject in front of a wall takes
   * its rays from the wall. The surfaces are the posed surfaces the frame
   * draws, read as `AutoMovieRenderInspection.pick` reads them, from meshes
   * whose world box reaches inside the distance. Instanced and batched meshes
   * and GPU-displaced materials among those are listed in `skipped` rather than
   * silently left out.
   *
   * @param props The frame, its subjects, the distance and the budget.
   * @returns The near fraction and each near node, or the budget it exceeded.
   */
  export function measureNearSurface(
    props: AutoMovieRenderInspectionCamera.INearSurfaceProps,
  ): AutoMovieRenderInspectionCamera.INearSurfaceResult {
    const {
      scene,
      camera,
      subjects,
      distance,
      triangleBudget,
    }: AutoMovieRenderInspectionCamera.INearSurfaceProps = props;
    const corner: THREE.Vector3 = new THREE.Vector3();
    const view: THREE.Matrix4 = camera.matrixWorldInverse;
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const snapshot: InspectionSurfacesResult =
      snapshotInspectionSurfaces({
        scene,
        camera,
        // The camera looks down its local -z, so depth is the negated view z. A
        // box wholly behind the eye shows nothing, however near.
        admit: (box: THREE.Box3): boolean => {
          let nearest: number = Infinity;
          let farthest: number = -Infinity;
          for (const x of [box.min.x, box.max.x])
            for (const y of [box.min.y, box.max.y])
              for (const z of [box.min.z, box.max.z]) {
                const depth: number = -corner.set(x, y, z).applyMatrix4(view).z;
                nearest = Math.min(nearest, depth);
                farthest = Math.max(farthest, depth);
              }
          return nearest < distance && farthest > 0;
        },
        opaqueOnly: true,
        triangleBudget,
      });
    if (!snapshot.success) return { success: false, reason: snapshot.reason };

    // Which snapshotted surfaces a subject root holds.
    const held: Set<THREE.Object3D> = new Set<THREE.Object3D>();
    for (const root of subjects)
      root.traverse((object: THREE.Object3D): void => {
        held.add(object);
      });

    const nodes: Map<string, INearSurfaceTally> = new Map<
      string,
      INearSurfaceTally
    >();
    const at: THREE.Vector3 = new THREE.Vector3();
    let near: number = 0;
    let rays: number = 0;
    for (let row: number = 0; row < NEAR_SURFACE_GRID; ++row)
      for (let column: number = 0; column < NEAR_SURFACE_GRID; ++column) {
        ++rays;
        const ray: IInspectionFrameRay | null = frameInspectionRay(
          camera,
          ((column + 0.5) / NEAR_SURFACE_GRID) * 2 - 1,
          1 - ((row + 0.5) / NEAR_SURFACE_GRID) * 2,
        );
        if (ray === null || ray.along <= 0) continue;
        // Travel at which the ray reaches the distance, clipped to the far plane.
        const reach: number = Math.min(
          ray.travel,
          (distance - ray.originDepth) / ray.along,
        );
        if (reach < 0) continue;
        let first: IAutoMovieMeshRayHit | null = null;
        let owner: IInspectionSurface | null = null;
        for (const surface of snapshot.value.surfaces) {
          const hit: IAutoMovieMeshRayHit | null = drawnHit(
            surface,
            ray,
            first === null ? reach : first.distance,
          );
          if (hit !== null && (first === null || hit.distance < first.distance)) {
            first = hit;
            owner = surface;
          }
        }
        if (first === null || owner === null || held.has(owner.object)) continue;
        at.set(...ray.origin).addScaledVector(
          new THREE.Vector3(...ray.direction),
          first.distance,
        );
        const depth: number = ray.depth(at);
        // The reach rounds; the depth decides.
        if (depth >= distance) continue;
        ++near;
        const node: INearSurfaceTally | undefined = nodes.get(owner.path);
        if (node === undefined)
          nodes.set(owner.path, {
            rays: 1,
            depth,
            point: { x: at.x, y: at.y, z: at.z },
          });
        else {
          ++node.rays;
          if (depth < node.depth) {
            node.depth = depth;
            node.point = { x: at.x, y: at.y, z: at.z };
          }
        }
      }
    return {
      success: true,
      value: {
        rays,
        fraction: near / rays,
        triangles: snapshot.value.triangles,
        skipped: snapshot.value.skipped,
        nodes: [...nodes.entries()]
          .map(
            ([path, node]: [
              string,
              INearSurfaceTally,
            ]): AutoMovieRenderInspectionCamera.INearSurfaceNode => ({
              path,
              fraction: node.rays / rays,
              depth: node.depth,
              point: node.point,
            }),
          )
          .sort(
            (
              a: AutoMovieRenderInspectionCamera.INearSurfaceNode,
              b: AutoMovieRenderInspectionCamera.INearSurfaceNode,
            ): number =>
              b.fraction - a.fraction ||
              AutoMovieEngineText.compareCodeUnits(a.path, b.path),
          ),
      },
    };
  }

  /** Independent diagnostic rows emitted by placed camera observation. */
  export type IObservePlacedResult = Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  >;

  /**
   * Exact pixel counts from a settled placement, or a specific admission
   * refusal.
   */
  export type PlacedPixelMeasurement =
    | IMeasuredPlacedPixels
    | IUnavailablePlacedPixels;

  /** Isolated and visible pixel counts in one native sharp observation. */
  export interface IMeasuredPlacedPixels {
    /** The native mask finished counting. */
    readonly success: true;

    /** Whole delivery pixels occupied by the target alone and behind occluders. */
    readonly pixels: IAutoMovieCameraInspection.IPixels;

    /** Number of masks drawn. A box outside the raster needs none. */
    readonly passes: 0 | 1 | 2;
  }

  /** Why native masks could not establish pixel coverage. */
  export interface IUnavailablePlacedPixels {
    /** The current sample could supply no exact count. */
    readonly success: false;

    /**
     * The renderer, semantic, geometry or depth condition that prevented
     * measurement.
     */
    readonly reason: string;
  }

  /** Observes required-subject framing from the original delivered projection. */
  export function observe(
    props: AutoMovieRenderInspectionCamera.IObserveProps,
  ): IAutoMovieCameraInspection.IResult {
    return observeCameraSubject(props);
  }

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
  export function observePlaced(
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
      const clip: AutoMovieRenderInspectionCamera.INearClipResult =
        measureCameraNearClip({
          camera: sample.camera,
          meshes,
          ...(clipBounds === undefined ? {} : { bounds: clipBounds }),
          triangleBudget: clipTriangles,
        });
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
            measureCameraFrameEdge({
              camera: sample.camera,
              meshes,
              ...(edgeBounds === undefined ? {} : { bounds: edgeBounds }),
              triangleBudget:
                !clip.success && clip.type === "over-budget"
                  ? 0
                  : !clip.success && clip.type === "unmeasured"
                    ? clipTriangles
                    : clipTriangles - clip.triangles,
            }),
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
          : AutoMovieRenderInspectionCamera.observe({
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

  /**
   * Count a source-resolved object's isolated and visible delivery pixels at
   * this exact settled sample. Capture or delivery must supply its native
   * renderer and a unique semantic root. Supported opaque surfaces preserve
   * native binary-mask depth, with an explicit refusal when overlapping depth
   * ranges cannot prove image order.
   *
   * This sharp placed-sample observation assigns no legibility grade. To assess
   * a chosen maximum occlusion ratio, use the authored requirement in
   * {@link observePlaced}.
   *
   * @param sample Original placed scene, projection, raster and host mode.
   * @param target The semantic root of the required drawable.
   * @returns Measured native pixels or the reason the host could not establish
   *   them.
   */
  export function measurePlacedPixels(
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
    target: Object3D | undefined,
  ): PlacedPixelMeasurement {
    if (sample.mode === "viewer" || sample.auditRaster === undefined)
      return {
        success: false,
        reason:
          "Native placed pixels require a capture or delivery renderer audit.",
      };
    if (target === undefined)
      return {
        success: false,
        reason: "The source supplied no placed target root.",
      };
    return measureCameraOcclusionPixels({
      ...sample.auditRaster,
      scene: sample.scene,
      camera: sample.camera,
      target,
      width: sample.width,
      height: sample.height,
    });
  }

  /** Frame-edge input and outcome types shared by the camera evaluator. */
  /** The delivery camera and a required subject's bounds and admitted meshes. */
  export interface IFrameEdgeProps {
    /**
     * Delivery camera with its world matrices and projection, crop included,
     * already current.
     */
    camera: Camera;
    /**
     * Meshes from listCameraSubjectMeshes with current world matrices and
     * poses, or undefined when it refused the subject.
     */
    meshes: readonly Mesh[] | undefined;
    /**
     * Optional independently certified world envelope of the whole placed
     * subject, metres. It replaces the mesh box for the side test.
     */
    bounds?: IAutoMovieSubjectBox;
    /** Largest number of drawn triangles the surface check may examine. */
    triangleBudget: number;
  }

  /** A side of the delivered frame. */
  export type IAutoMovieRenderInspectionFrameEdgeSide =
    | "left"
    | "right"
    | "bottom"
    | "top";

  /** One side plane the subject's bounds cross. */
  export interface IFrameEdgeCrossing {
    /** The crossed side. */
    side: IAutoMovieRenderInspectionFrameEdgeSide;
    /**
     * How far the bounds beyond the near plane reach past this edge, in
     * normalized device units; absent when only the part before the near plane
     * crosses.
     */
    extent?: number;
  }

  /** Inside every side, crossing some side, or unmeasured. */
  export type IFrameEdgeResult =
    | IFrameEdgeInside
    | IFrameEdgeCrossed
    | IFrameEdgeUnmeasured;

  /** A frame-edge check whose bounds lie inside every side. */
  export interface IFrameEdgeInside {
    /** The bounds lie inside all four side planes. */
    success: true;
    /** Discriminator of bounds inside the frame. */
    type: "inside";
  }

  /** A frame-edge check whose bounds cross some side. */
  export interface IFrameEdgeCrossed {
    /** The bounds cross at least one side plane. */
    success: true;
    /** Discriminator of bounds crossing the frame. */
    type: "crossed";
    /** Crossed sides in right, left, bottom, top order. */
    crossings: IFrameEdgeCrossing[];
    /** The surface check of the cut, or clear when no crossing has extent. */
    surface: IFrameEdgeSurfaceResult;
  }

  /** A frame-edge check that cannot run. */
  export interface IFrameEdgeUnmeasured {
    /** The bounds or projection cannot be read. */
    success: false;
    /** Why the check cannot run. */
    reason: string;
  }

  /** Inputs for one required subject's camera frame-edge surface check. */
  export interface IFrameEdgeSurfaceProps {
    /** Admitted meshes with current world matrices and poses. */
    meshes: readonly Mesh[];
    /** Four normalized inward side planes of the delivery frustum. */
    sides: readonly Plane[];
    /** Normalized inward near plane of the delivery frustum. */
    near: Plane;
    /** World-to-clip matrix with crop and aspect included. */
    projection: Matrix4;
    /** Largest number of drawn triangles this call may examine. */
    triangleBudget: number;
  }
  /** Outcome of one camera frame-edge surface check. */
  export type IFrameEdgeSurfaceResult =
    CameraFrameEdgeSurface;
  /**
   * Check a required subject's drawn surface against the sides of the delivered
   * frame, under the caller's triangle budget.
   *
   * @param props Admitted meshes, the delivery frustum planes and projection,
   *   and the triangle budget.
   * @returns The cut, clear, over-budget or unmeasured outcome.
   */
  export function measureFrameEdgeSurface(
    props: IFrameEdgeSurfaceProps,
  ): IFrameEdgeSurfaceResult {
    return measureCameraFrameEdgeSurface(props);
  }

  /**
   * Turn an inspection view into the camera that draws it and the record that
   * repeats it, for a picture of `width` by `height` pixels at film second
   * `seconds`.
   *
   * | View                                  | Camera                                                                                                                                                                                                      |
   * | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   * | `film`                                | The subject's own `camera`, returned unchanged                                                                                                                                                              |
   * | Fixed                                 | A perspective camera at the position looking at the target, with the subject camera's field of view and clips, rolled to the view's up when it states one                                                   |
   * | Fixed with a scale                    | An orthographic camera at the position looking at the target, the picture's height spanning the scale times its pixels, with clips at a quarter and three and a half times the eye's distance to the target |
   * | A name the subject's `views` holds    | A perspective camera where that view places it at `seconds`, with the subject camera's field of view and clips                                                                                              |
   * | A named viewpoint                     | A perspective camera from the viewpoint's direction fitted to `bounds` by `frameViewerSubject`, with the subject camera's field of view                                                                     |
   * | A named viewpoint with `orthographic` | An orthographic camera from the same direction whose frame holds every corner of `bounds`, by the same margin                                                                                               |
   *
   * `bounds` is what the view frames: the host measures it on what is drawn, or
   * on the focus the view names through the inspection handle's `bounds`. A
   * subject's view wins a name over a named viewpoint, because the subject
   * knows its own staging. A vertical named view takes the up direction its
   * viewpoint documents, `-Z` from the top and `+Z` from the bottom; every
   * other view takes `+Y`. The record's `metresPerPixel` is the orthographic
   * frame's height over `height`.
   *
   * `@follow` changes only which seconds a host measures `bounds` over, the
   * drawn second alone, so it resolves as the fit it modifies. A fixed camera
   * with a scale repeats a fitted orthographic view exactly, because that view
   * stands twice its frame's radius from its target with clips at half and
   * seven times the radius.
   *
   * It throws for a size that is not positive, an unknown name with the
   * accepted names listed, a subject view asked to be orthographic, followed or
   * focused, and a fitted view without bounds, which means nothing is drawn to
   * frame. The record includes exact projection identity when its active
   * matrices are invertible.
   *
   * ```ts
   * const { camera, record } = AutoMovieRenderInspectionCamera.resolveView(
   *   {
   *     view: parseInspectionView("front@ortho"),
   *     text: "front@ortho",
   *     bounds: inspection.bounds(),
   *     camera: production.camera,
   *     views: production.views,
   *     seconds,
   *     width: 960,
   *     height: 540,
   *   },
   * );
   * ```
   */
  export function resolveView(
    props: AutoMovieRenderInspectionCamera.IResolveViewProps,
  ): AutoMovieRenderInspectionCamera.IResolveViewResult {
    return resolve(props, {});
  }

  /**
   * Resolve successive pictures of one subject with stable camera identities.
   *
   * Give each drawing purpose its own resolver and consume the returned camera
   * before resolving another picture with it. The resolver updates at most one
   * camera of each projection type in place, so Three.js can reuse transmission
   * targets keyed by camera ID in the renderer's scene state. The film view uses
   * the subject's own camera, and each record describes its resolution alone.
   */
  export function createViewResolver(): typeof resolveView {
    const cameras: IViewCameras = {};
    return (props: IResolveViewProps): IResolveViewResult =>
      resolve(props, cameras);
  }

  /**
   * Name a view for every observation station a composed environment's
   * buildings owe, so a capture or the inspector can check each interior from
   * where it must be read.
   *
   * Every built environment, every space that states a volume and every station
   * `AutoMovieEngineBuiltEnvironment.spaceObservationStations` places gives one
   * view keyed `station/<space id>/<station id>`, such as
   * `station/hall/corner-x-minus-z-minus`. Each places the camera at the
   * station's eye looking at its target, at every second. A station with a null
   * pose has no view. The eyes are kept clear of the environment's staged
   * pieces, each measured as its model's rest extent through its staged
   * transform; the pieces lowered from a building itself, its walls, slabs and
   * doors, are not obstacles. Keys are in code-unit order.
   *
   * Merge the result into the production's `views`, letting the production's
   * own names win a clash:
   *
   * ```ts
   * const views = {
   *   ...AutoMovieRenderInspectionCamera.stationViews(environment),
   *   ...production.views,
   * };
   * ```
   *
   * @param environment The composed environment whose buildings and staged set
   *   are inspected.
   * @returns The station views by key, for {@link IResolveViewProps.views}.
   * @throws {Error} Naming the space and station, when a key is not a legal
   *   inspection view name because the space id holds `@`, `:`, `;`, `,` or
   *   whitespace, or when two buildings owe one key because they share a space
   *   id.
   */
  export function stationViews(
    environment: IAutoMovieEnvironment,
  ): Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> {
    const lowered: Set<string> = new Set(
      environment.builtEnvironments.flatMap(
        (building: IAutoMovieBuiltEnvironment): string[] =>
          building.elements
            .filter(
              (element: IAutoMovieBuiltElement): boolean =>
                element.model !== null,
            )
            .map(
              (element: IAutoMovieBuiltElement): string =>
                `${building.id}/${element.id}`,
            ),
      ),
    );
    const models: Map<string, IAutoMovieModel> = new Map(
      environment.runtime.models.map(
        (model: IAutoMovieModel): [string, IAutoMovieModel] => [model.id, model],
      ),
    );
    const obstacles: IAutoMovieSubjectBox[] = [];
    for (const piece of environment.stage.set) {
      if (lowered.has(piece.node)) continue;
      const model: IAutoMovieModel | undefined = models.get(piece.model);
      if (model === undefined) continue;
      const rest: IAutoMovieComputeModelRestExtent.IResult =
        AutoMovieEngineFraming.computeModelRestExtent(model);
      if (rest !== null) obstacles.push(stagedBox(piece, rest));
    }

    const views: Map<string, IStationView> = new Map();
    for (const building of environment.builtEnvironments)
      for (const space of building.spaces) {
        const stations: IAutoMovieSpaceObservationStation[] =
          AutoMovieEngineBuiltEnvironment.spaceObservationStations(
            building,
            space.id,
            { obstacles },
          );
        for (const station of stations) {
          if (station.pose === null) continue;
          const key: string = `station/${space.id}/${station.id}`;
          if (!isViewName(key))
            throw new Error(
              `Station view "${key}" of space "${space.id}" station "${station.id}" is not an inspection view name, which holds no @, :, ;, , or space`,
            );
          const prior: IStationView | undefined = views.get(key);
          if (prior !== undefined)
            throw new Error(
              `Station view "${key}" of space "${space.id}" station "${station.id}" is owed by both building "${prior.building}" and building "${building.id}"`,
            );
          views.set(key, {
            building: building.id,
            view: {
              position: station.pose.position,
              target: station.pose.target,
            },
          });
        }
      }
    return Object.fromEntries(
      [...views.keys()]
        .sort(AutoMovieEngineText.compareCodeUnits)
        .map(
          (
            key: string,
          ): [string, (seconds: number) => IAutoMovieRenderDrawView] => {
            const view: IAutoMovieRenderDrawView = views.get(key)!.view;
            return [key, (): IAutoMovieRenderDrawView => view];
          },
        ),
    );
  }

  /**
   * Calculate an equality key for a recorded raster and camera projection. The
   * key includes the pixel dimensions, both applied matrices and the layer
   * mask. Use it to compare exact camera state across stored and current
   * views.
   *
   * @param identity A camera record's `projectionIdentity`, absent for an older
   *   record.
   * @returns The canonical key, or null when the record has no identity.
   */
  export function projectionKey(
    identity: IAutoMovieInspectionCamera.IProjectionIdentity | undefined,
  ): string | null {
    if (identity === undefined) return null;
    const { width, height, worldToView, viewToClip, layers } = identity;
    return JSON.stringify([width, height, worldToView, viewToClip, layers]);
  }

  /**
   * Read the camera a capture record's row stores, the JSON a draw page writes
   * of the camera its view resolved to.
   *
   * The text is decoded by the camera's grammar alone: an object with exactly
   * the camera's members, a perspective camera with a field of view and no
   * scale or an orthographic one with a scale and no field of view, and an
   * optional projection identity of two dimensions, two 16-number matrices and
   * a layer mask. Text that is not JSON or not such an object is refused with
   * its reason; any other error propagates.
   *
   * @param text A drawn cell's recorded `camera`.
   * @returns The camera, or the reason the text is not one.
   */
  export function decodeRecorded(
    text: string,
  ): IAutoMovieResult<IAutoMovieInspectionCamera> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch (error) {
      if (error instanceof SyntaxError)
        return refuse(`is not JSON: ${error.message}`);
      throw error;
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed))
      return refuse("is not an object");
    const {
      view,
      projection,
      position,
      target,
      up,
      fovDeg,
      metresPerPixel,
      near,
      far,
      projectionIdentity,
      ...extra
    }: Partial<Record<keyof IAutoMovieInspectionCamera, unknown>> = parsed;
    const foreign: string[] = Object.keys(extra);
    if (foreign.length !== 0)
      return refuse(`has members a camera does not: ${foreign.join(", ")}`);
    if (
      typeof view !== "string" ||
      !isVector(position) ||
      !isVector(target) ||
      !isVector(up) ||
      typeof near !== "number" ||
      typeof far !== "number"
    )
      return refuse("lacks a view, a pose or its clip distances");
    let lens: Pick<
      IAutoMovieInspectionCamera,
      "projection" | "fovDeg" | "metresPerPixel"
    >;
    if (
      projection === "perspective" &&
      typeof fovDeg === "number" &&
      metresPerPixel === null
    )
      lens = { projection, fovDeg, metresPerPixel };
    else if (
      projection === "orthographic" &&
      fovDeg === null &&
      typeof metresPerPixel === "number"
    )
      lens = { projection, fovDeg, metresPerPixel };
    else return refuse("pairs its projection with the wrong lens setting");
    if (projectionIdentity !== undefined && !isIdentity(projectionIdentity))
      return refuse("has a projection identity that is not one");
    return {
      success: true,
      value: {
        view,
        ...lens,
        position,
        target,
        up,
        near,
        far,
        ...(projectionIdentity === undefined ? {} : { projectionIdentity }),
      },
    };
  }

  /**
   * Calculate the equality key of a capture row's recorded camera: its text
   * read by `decodeRecorded`, then keyed by `projectionKey` of its projection
   * identity.
   *
   * @param camera A drawn cell's recorded `camera`, or null when the row
   *   records none.
   * @returns The canonical key, or null when the row records no camera, its
   *   text is not a camera, or the camera predates its projection identity.
   */
  export function recordedProjectionKey(camera: string | null): string | null {
    if (camera === null) return null;
    const decoded: IAutoMovieResult<IAutoMovieInspectionCamera> =
      AutoMovieRenderInspectionCamera.decodeRecorded(camera);
    return decoded.success
      ? AutoMovieRenderInspectionCamera.projectionKey(
          decoded.value.projectionIdentity,
        )
      : null;
  }

  /* Grade one subject and retain settled geometry when no sparse ray will run. */
  function observeCameraSubject(
    props: AutoMovieRenderInspectionCamera.IObserveProps,
    prepared?: IPreparedCameraSubject,
  ): IAutoMovieCameraInspection.IResult {
    const { camera, scene, target, maxOcclusionRatio, pixels } = props;
    function unavailable(): IAutoMovieCameraInspection.IResult {
      return AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection(
        {
          framing: "unavailable",
          maxOcclusionRatio,
          pixels,
        },
      );
    }
    if (target === undefined || !isDisplayed(scene, target)) return unavailable();

    camera.updateWorldMatrix(true, false);
    target.updateWorldMatrix(true, true);
    const meshes: Mesh[] | undefined =
      props.targetBounds === undefined && scene.overrideMaterial === null
        ? listCameraSubjectMeshes(target, camera)
        : undefined;
    const bounds: Box3 | undefined =
      props.targetBounds === undefined
        ? meshes === undefined
          ? undefined
          : boundCameraSubject(meshes)
        : toBounds(props.targetBounds);
    const projection: Matrix4 = new Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    if (bounds === undefined) return unavailable();
    // A singular projection has a frustum plane without a normal, which bounds
    // nothing; Three would normalize that plane by its zero length.
    if (projection.determinant() === 0) return unavailable();

    const frustum: Frustum = new Frustum().setFromProjectionMatrix(
      projection,
      camera.coordinateSystem,
      camera.reversedDepth,
    );
    const framing: IAutoMovieCameraInspection.Framing =
      // Three orders the normalized inward planes right, left, bottom, top, far, near.
      outsidePlane(bounds, frustum.planes[5])
        ? "before-near"
        : outsidePlane(bounds, frustum.planes[4])
          ? "past-far"
          : frustum.planes
                .slice(0, 4)
                .some((plane: Plane): boolean => outsidePlane(bounds, plane))
            ? "outside"
            : frustum.planes
                  .slice(0, 4)
                  .some((plane: Plane): boolean =>
                    crossesFrustumPlane(bounds, plane),
                  )
              ? "crosses-side"
              : "possible";
    if (prepared !== undefined && meshes?.every(hasStockCameraBounds)) {
      prepared.meshes = meshes;
      prepared.bounds = bounds;
    }
    const triangleBudget: number = props.triangleBudget ?? 0;
    const witnesses: IAutoMovieCameraInspection.IWitnesses | undefined =
      (framing === "possible" || framing === "crosses-side") &&
      pixels === undefined &&
      triangleBudget > 0
        ? sampleCameraOcclusion({
            scene,
            camera,
            target,
            bounds,
            projection,
            frustum,
            triangleBudget,
          })
        : undefined;
    return AutoMovieEngineProductionValidation.classifyAutoMovieCameraInspection(
      {
        framing,
        maxOcclusionRatio,
        pixels,
        witnesses,
      },
    );
  }

  function resolve(
    props: IResolveViewProps,
    cameras: IViewCameras,
  ): IResolveViewResult {
    if (props.width <= 0 || props.height <= 0)
      throw new Error(
        `Inspection picture ${props.width} x ${props.height} is not a positive size`,
      );
    const aspect: number = props.width / props.height;
    const view: IAutoMovieInspectionView = props.view;

    // The film camera is drawn as it is.
    if (view.type === "film")
      return {
        camera: props.camera,
        record: resolveInspectionViewRecord(props.text, props.camera, props),
      };

    // A fixed camera and a subject's view are a position and a target.
    const own: ((seconds: number) => IAutoMovieRenderDrawView) | undefined =
      view.type === "named" ? props.views?.[view.name] : undefined;
    if (view.type === "fixed" || own !== undefined) {
      if (
        view.type === "named" &&
        (view.orthographic || view.follow || view.focus !== null)
      )
        throw new Error(
          `Inspection view "${props.text}" is the subject's own view, which takes no switch`,
        );
      const placed: IAutoMovieRenderDrawView =
        view.type === "fixed" ? view : own!(props.seconds);
      const up: IAutoMovieVector3 =
        view.type === "fixed" && view.up !== null
          ? view.up
          : { x: 0, y: 1, z: 0 };

      // A fixed orthographic camera: its scale as written, its clips a quarter and three and a half times the eye's distance, a fitted orthographic view's own clips.
      if (view.type === "fixed" && view.metresPerPixel !== null) {
        const distance: number = Math.hypot(
          placed.target.x - placed.position.x,
          placed.target.y - placed.position.y,
          placed.target.z - placed.position.z,
        );
        const half: number = (view.metresPerPixel * props.height) / 2;
        const camera: THREE.OrthographicCamera =
          (cameras.orthographic ??= new THREE.OrthographicCamera());
        camera.left = -half * aspect;
        camera.right = half * aspect;
        camera.top = half;
        camera.bottom = -half;
        camera.near = distance / 4;
        camera.far = distance * 3.5;
        camera.updateProjectionMatrix();
        aim(camera, placed.position, placed.target, up);
        return {
          camera,
          record: resolveInspectionViewRecord(
            props.text,
            camera,
            props,
            placed.target,
          ),
        };
      }
      const camera: THREE.PerspectiveCamera = perspectiveViewCamera(
        cameras,
        props.camera.fov,
        aspect,
        props.camera.near,
        props.camera.far,
      );
      aim(camera, placed.position, placed.target, up);
      return {
        camera,
        record: resolveInspectionViewRecord(
          props.text,
          camera,
          props,
          placed.target,
        ),
      };
    }

    // A named viewpoint is fitted to the bounds.
    const viewpoints: IAutoMovieRenderViewerViewpoint[] = AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints();
    const viewpoint: IAutoMovieRenderViewerViewpoint | undefined =
      viewpoints.find(
        (candidate: IAutoMovieRenderViewerViewpoint): boolean =>
          candidate.id === view.name,
      );
    if (viewpoint === undefined)
      throw new Error(
        `Inspection view "${props.text}" names no view; the names are ${[
          ...Object.keys(props.views ?? {}),
          ...viewpoints.map(
            (candidate: IAutoMovieRenderViewerViewpoint): string => candidate.id,
          ),
        ].join(", ")}, besides film and x,y,z:tx,ty,tz`,
      );
    if (props.bounds === null)
      throw new Error(
        `Inspection view "${props.text}" has nothing to frame: nothing is drawn`,
      );
    const up: IAutoMovieVector3 = upOf(viewpoint);
    if (!view.orthographic) {
      const pose: IAutoMovieRenderViewerSubjectPose = frameViewerSubject(
        props.bounds,
        viewpoint,
        { fovDeg: props.camera.fov, aspect },
      );
      const camera: THREE.PerspectiveCamera = perspectiveViewCamera(
        cameras,
        props.camera.fov,
        aspect,
        pose.near,
        pose.far,
      );
      aim(camera, pose.position, pose.target, up);
      return {
        camera,
        record: resolveInspectionViewRecord(
          props.text,
          camera,
          props,
          pose.target,
        ),
      };
    }

    // Orthographic: stand back along the direction, then fit the frame to the box's corners on the picture plane.
    const min: IAutoMovieVector3 = props.bounds.min;
    const max: IAutoMovieVector3 = props.bounds.max;
    const centre: THREE.Vector3 = new THREE.Vector3(
      (min.x + max.x) / 2,
      (min.y + max.y) / 2,
      (min.z + max.z) / 2,
    );
    const radius: number = Math.max(
      Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2,
      FLOOR,
    );
    const azimuth: number = THREE.MathUtils.degToRad(viewpoint.azimuthDeg);
    const elevation: number = THREE.MathUtils.degToRad(viewpoint.elevationDeg);
    const direction: THREE.Vector3 = new THREE.Vector3(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimuth) * Math.cos(elevation),
    );
    const camera: THREE.OrthographicCamera =
      (cameras.orthographic ??= new THREE.OrthographicCamera());
    camera.near = radius / 2;
    camera.far = radius * 7;
    aim(
      camera,
      {
        x: centre.x + direction.x * radius * 2,
        y: centre.y + direction.y * radius * 2,
        z: centre.z + direction.z * radius * 2,
      },
      { x: centre.x, y: centre.y, z: centre.z },
      up,
    );
    let half: number = FLOOR;
    const corner: THREE.Vector3 = new THREE.Vector3();
    for (let k: number = 0; k < 8; k++) {
      corner
        .set(
          (k & 1) === 0 ? min.x : max.x,
          (k & 2) === 0 ? min.y : max.y,
          (k & 4) === 0 ? min.z : max.z,
        )
        .applyMatrix4(camera.matrixWorldInverse);
      half = Math.max(half, Math.abs(corner.y), Math.abs(corner.x) / aspect);
    }
    half *= viewpoint.distanceFactor;
    camera.top = half;
    camera.bottom = -half;
    camera.right = half * aspect;
    camera.left = -half * aspect;
    camera.updateProjectionMatrix();
    return {
      camera,
      record: resolveInspectionViewRecord(props.text, camera, props, {
        x: centre.x,
        y: centre.y,
        z: centre.z,
      }),
    };
  }
}

/*
 * The nearest triangle of a surface the frame draws along a ray within
 * `maximum` metres of travel, passing triangles their material culls from the
 * ray's side, such as a one-sided wall seen from behind.
 */
function drawnHit(
  surface: IInspectionSurface,
  ray: IInspectionFrameRay,
  maximum: number,
): IAutoMovieMeshRayHit | null {
  let excluded: Set<number> | null = null;
  for (;;) {
    const hit: IAutoMovieMeshRayHit | null = surface.caster.nearestHit(
      ray.origin,
      ray.direction,
      maximum,
      0,
      excluded === null ? undefined : { excludedTriangles: excluded },
    );
    if (
      hit === null ||
      isInspectionTriangleDrawn(surface, hit.triangle, ray.direction)
    )
      return hit;
    (excluded ??= new Set<number>()).add(hit.triangle);
  }
}

/*
 * The rays one near node took so far, with its nearest point.
 */
interface INearSurfaceTally {
  rays: number;
  depth: number;
  point: IAutoMovieVector3;
}

/*
 * Requires an unsuppressed chain all the way to the supplied beauty scene.
 */
function isDisplayed(scene: Scene, target: Object3D): boolean {
  for (
    let object: Object3D | null = target;
    object !== null;
    object = object.parent
  ) {
    if (!object.visible) return false;
    if (object === scene) return true;
  }
  return false;
}

/*
 * Copies and admits an externally certified enclosing world box.
 */
function toBounds(input: IAutoMovieSubjectBox): Box3 | undefined {
  const result: Box3 = new Box3(
    new Vector3(input.min.x, input.min.y, input.min.z),
    new Vector3(input.max.x, input.max.y, input.max.z),
  );
  return result.isEmpty() ? undefined : result;
}

interface IPreparedCameraSubject {
  meshes?: Mesh[];
  bounds?: Box3;
}

/* Keep overridden geometry and skin queries on the live surface path. */
function hasStockCameraBounds(mesh: Mesh): boolean {
  const skin: AutoMovieRenderSkinnedMesh | undefined =
    AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(mesh) ? mesh : undefined;
  const meshPrototype: Mesh =
    skin === undefined ? Mesh.prototype : AutoMovieRenderSkinnedMesh.prototype;
  if (
    Object.getPrototypeOf(mesh) !== meshPrototype ||
    mesh.getVertexPosition !== meshPrototype.getVertexPosition ||
    Object.getOwnPropertyDescriptor(mesh, "geometry")?.get !== undefined ||
    Object.getOwnPropertyDescriptor(mesh, "matrixWorld")?.get !== undefined ||
    mesh.geometry.getAttribute !== THREE.BufferGeometry.prototype.getAttribute ||
    mesh.geometry.computeBoundingBox !==
      THREE.BufferGeometry.prototype.computeBoundingBox
  )
    return false;
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  return skin === undefined
    ? hasStockCameraAttribute(position)
    : skin.computeBoundingBox ===
        AutoMovieRenderSkinnedMesh.prototype.computeBoundingBox &&
        skin.tolerance === AutoMovieRenderSkinnedMesh.prototype.tolerance &&
        !skin.geometry.morphAttributes.position?.length &&
        [position, skinIndex, skinWeight].every(hasStockCameraAttribute);
}

/* The bounds and skin readers can sample these attributes without user hooks. */
function hasStockCameraAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined,
): boolean {
  return (
    attribute !== undefined &&
    attribute.getX === THREE.BufferAttribute.prototype.getX &&
    attribute.getY === THREE.BufferAttribute.prototype.getY &&
    attribute.getZ === THREE.BufferAttribute.prototype.getZ &&
    attribute.getW === THREE.BufferAttribute.prototype.getW &&
    Object.getOwnPropertyDescriptor(attribute, "array")?.get === undefined
  );
}

/*
 * Tests the most inward corner with slack scaled to distance arithmetic.
 */
function outsidePlane(box: Box3, plane: Plane): boolean {
  const { x, y, z } = plane.normal;
  const xx: number = x * (x >= 0 ? box.max.x : box.min.x);
  const yy: number = y * (y >= 0 ? box.max.y : box.min.y);
  const zz: number = z * (z >= 0 ? box.max.z : box.min.z);
  const tolerance: number =
    32 *
    Number.EPSILON *
    (1 + Math.abs(xx) + Math.abs(yy) + Math.abs(zz) + Math.abs(plane.constant));
  return xx + yy + zz + plane.constant < -tolerance;
}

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
    AutoMovieRenderInspectionCamera.measureNearSurface({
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

/*
 * The picture-up a viewpoint documents: `-Z` from the top, `+Z` from the
 * bottom, `+Y` otherwise.
 */
function upOf(viewpoint: IAutoMovieRenderViewerViewpoint): IAutoMovieVector3 {
  if (Math.abs(viewpoint.elevationDeg) !== 90) return { x: 0, y: 1, z: 0 };
  const sign: number = Math.sign(viewpoint.elevationDeg);
  const azimuth: number = THREE.MathUtils.degToRad(viewpoint.azimuthDeg);
  return { x: -sign * Math.sin(azimuth), y: 0, z: -sign * Math.cos(azimuth) };
}

/*
 * Place an unparented camera and bring its matrices up to date.
 */
function aim(
  camera: THREE.Camera,
  position: IAutoMovieVector3,
  target: IAutoMovieVector3,
  up: IAutoMovieVector3,
): void {
  camera.position.set(position.x, position.y, position.z);
  camera.up.set(up.x, up.y, up.z);
  camera.lookAt(target.x, target.y, target.z);
  camera.updateMatrixWorld(true);
}

/* The two projections a drawing purpose may need in succession. */
interface IViewCameras {
  perspective?: THREE.PerspectiveCamera;
  orthographic?: THREE.OrthographicCamera;
}

/* Set the complete perspective frustum of this inspection picture. */
function perspectiveViewCamera(
  cameras: IViewCameras,
  fov: number,
  aspect: number,
  near: number,
  far: number,
): THREE.PerspectiveCamera {
  const camera: THREE.PerspectiveCamera =
    (cameras.perspective ??= new THREE.PerspectiveCamera());
  camera.fov = fov;
  camera.aspect = aspect;
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
  return camera;
}

/*
 * The record of a placed camera, its target one metre ahead when the camera was
 * not aimed here.
 */
function resolveInspectionViewRecord(
  text: string,
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  raster: Pick<
    AutoMovieRenderInspectionCamera.IResolveViewProps,
    "width" | "height"
  >,
  target?: IAutoMovieVector3,
): IAutoMovieInspectionCamera {
  camera.updateMatrixWorld(true);
  const position: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  const ahead: THREE.Vector3 = position.clone().add(forward);
  const up: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
    .transformDirection(camera.matrixWorld)
    .normalize();
  const orthographic: boolean =
    AutoMovieRenderThreeKind.isOrthographicCamera(camera);
  const projectionIdentity:
    | IAutoMovieInspectionCamera.IProjectionIdentity
    | undefined = observedProjection(camera, raster);
  return {
    view: text,
    projection: orthographic ? "orthographic" : "perspective",
    position: { x: position.x, y: position.y, z: position.z },
    target: target ?? { x: ahead.x, y: ahead.y, z: ahead.z },
    up: { x: up.x, y: up.y, z: up.z },
    fovDeg: AutoMovieRenderThreeKind.isPerspectiveCamera(camera)
      ? camera.fov
      : null,
    metresPerPixel: AutoMovieRenderThreeKind.isOrthographicCamera(camera)
      ? (camera.top - camera.bottom) / raster.height
      : null,
    near: camera.near,
    far: camera.far,
    ...(projectionIdentity === undefined ? {} : { projectionIdentity }),
  };
}

/* Use the applied camera matrices so window offsets and zoom survive the summary. */
function observedProjection(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  {
    width,
    height,
  }: Pick<
    AutoMovieRenderInspectionCamera.IResolveViewProps,
    "width" | "height"
  >,
): IAutoMovieInspectionCamera.IProjectionIdentity | undefined {
  // A singular matrix projects distinct points onto one, so it names no
  // exact projection to compare against.
  const matrices: readonly THREE.Matrix4[] = [
    camera.matrixWorldInverse,
    camera.projectionMatrix,
  ];
  if (
    matrices.some(
      (matrix: THREE.Matrix4): boolean => matrix.determinant() === 0,
    )
  )
    return undefined;
  return {
    width,
    height,
    worldToView: [...camera.matrixWorldInverse.elements],
    viewToClip: [...camera.projectionMatrix.elements],
    layers: camera.layers.mask,
  };
}

/*
 * One station's view and the building that owes it.
 */
interface IStationView {
  /*
   * The building whose space owes the station.
   */
  building: string;

  /*
   * The station's eye and target.
   */
  view: IAutoMovieRenderDrawView;
}

/*
 * The world box of one staged piece: its model's rest extent with all eight
 * corners carried through its staged transform.
 */
function stagedBox(
  piece: IAutoMovieStageSetPiece,
  rest: IAutoMovieSubjectBox,
): IAutoMovieSubjectBox {
  const matrix: number[] = AutoMovieEngineStaging.setPieceMatrix(piece);
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const x of [rest.min.x, rest.max.x])
    for (const y of [rest.min.y, rest.max.y])
      for (const z of [rest.min.z, rest.max.z]) {
        const corner: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformPoint(
          matrix,
          { x, y, z },
        );
        min.x = Math.min(min.x, corner.x);
        min.y = Math.min(min.y, corner.y);
        min.z = Math.min(min.z, corner.z);
        max.x = Math.max(max.x, corner.x);
        max.y = Math.max(max.y, corner.y);
        max.z = Math.max(max.z, corner.z);
      }
  return { min, max };
}

/*
 * Whether a key reads back as the bare named view it spells, so a capture
 * request can name it. The inspection view grammar owns what a name may hold.
 */
function isViewName(key: string): boolean {
  const view: IAutoMovieResult<IAutoMovieInspectionView> =
    readInspectionView(key);
  return view.success && view.value.type === "named" && view.value.name === key;
}

function refuse(problem: string): IAutoMovieResultFailure {
  return { success: false, reason: `The recorded camera ${problem}` };
}

function isVector(value: unknown): value is IAutoMovieVector3 {
  if (value === null || typeof value !== "object") return false;
  const { x, y, z, ...extra }: Partial<Record<"x" | "y" | "z", unknown>> =
    value;
  return (
    Object.keys(extra).length === 0 &&
    typeof x === "number" &&
    typeof y === "number" &&
    typeof z === "number"
  );
}

function isIdentity(
  value: unknown,
): value is IAutoMovieInspectionCamera.IProjectionIdentity {
  if (value === null || typeof value !== "object") return false;
  const {
    width,
    height,
    worldToView,
    viewToClip,
    layers,
    ...extra
  }: Partial<
    Record<keyof IAutoMovieInspectionCamera.IProjectionIdentity, unknown>
  > = value;
  return (
    Object.keys(extra).length === 0 &&
    typeof width === "number" &&
    typeof height === "number" &&
    isMatrix(worldToView) &&
    isMatrix(viewToClip) &&
    typeof layers === "number"
  );
}

function isMatrix(value: unknown): value is readonly number[] {
  return (
    Array.isArray(value) &&
    value.length === 16 &&
    value.every((entry: unknown): boolean => typeof entry === "number")
  );
}
