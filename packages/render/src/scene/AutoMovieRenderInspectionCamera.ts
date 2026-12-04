import type {
  IAutoMovieCameraInspection,
  IAutoMovieEnvironment,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionView,
  IAutoMovieResult,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  Matrix4,
  Mesh,
  Object3D,
  Plane,
  Scene,
  Camera,
  OrthographicCamera,
  PerspectiveCamera,
} from "three";
import type { IAutoMovieRenderDrawScene } from "../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawView } from "../draw/IAutoMovieRenderDrawView";
import type { IAutoMovieRenderViewerSubjectBounds } from "./IAutoMovieRenderViewerSubjectBounds";
import type { CameraFrameEdgeSurface } from "../internal/camera-inspection/CameraFrameEdgeSurface";
import { measureInspectionNearSurface } from "../internal/camera-inspection/measureInspectionNearSurface";
import { observeInspectionCamera } from "../internal/camera-inspection/observeInspectionCamera";
import { observePlacedInspectionCamera } from "../internal/camera-inspection/observePlacedInspectionCamera";
import { measurePlacedInspectionPixels } from "../internal/camera-inspection/measurePlacedInspectionPixels";
import { measureInspectionFrameEdgeSurface } from "../internal/camera-inspection/measureInspectionFrameEdgeSurface";
import { resolveInspectionCameraView } from "../internal/camera-inspection/resolveInspectionCameraView";
import { prepareInspectionCameraViewResolver } from "../internal/camera-inspection/prepareInspectionCameraViewResolver";
import { planInspectionStationViews } from "../internal/camera-inspection/planInspectionStationViews";
import { createInspectionProjectionKey } from "../internal/camera-inspection/createInspectionProjectionKey";
import { decodeRecordedInspectionCamera } from "../internal/camera-inspection/decodeRecordedInspectionCamera";
import { createRecordedInspectionProjectionKey } from "../internal/camera-inspection/createRecordedInspectionProjectionKey";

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
    return measureInspectionNearSurface(props);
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
    return observeInspectionCamera(props);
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
    return observePlacedInspectionCamera(props);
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
    return measurePlacedInspectionPixels(sample, target);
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
    return measureInspectionFrameEdgeSurface(props);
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
    return resolveInspectionCameraView(props);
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
    return prepareInspectionCameraViewResolver();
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
    return planInspectionStationViews(environment);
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
    return createInspectionProjectionKey(identity);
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
    return decodeRecordedInspectionCamera(text);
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
    return createRecordedInspectionProjectionKey(camera);
  }
}
