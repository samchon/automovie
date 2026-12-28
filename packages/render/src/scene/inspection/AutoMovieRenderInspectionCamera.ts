import type {
  IAutoMovieCameraError,
  IAutoMovieCameraInspection,
  IAutoMovieFrameEdgeError,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionCameraRecordError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionView,
  IAutoMovieNearSurfaceError,
  IAutoMoviePlacedPixelsError,
  IAutoMovieResult,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { Camera, Matrix4, Mesh, Object3D, Plane, Scene } from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { ICameraThreeRuntime } from "../../internal/camera-inspection/ICameraThreeRuntime";
import { createInspectionProjectionKey } from "../../internal/camera-inspection/createInspectionProjectionKey";
import { createRecordedInspectionProjectionKey } from "../../internal/camera-inspection/createRecordedInspectionProjectionKey";
import { decodeRecordedInspectionCamera } from "../../internal/camera-inspection/decodeRecordedInspectionCamera";
import { fitCameraAspect } from "../../internal/camera-inspection/fitCameraAspect";
import { frameInspectionCamera } from "../../internal/camera-inspection/frameInspectionCamera";
import { holdInspectionCamera } from "../../internal/camera-inspection/holdInspectionCamera";
import { measureInspectionFrameEdgeSurface } from "../../internal/camera-inspection/measureInspectionFrameEdgeSurface";
import { measureInspectionNearSurface } from "../../internal/camera-inspection/measureInspectionNearSurface";
import { measureInspectionPixel } from "../../internal/camera-inspection/measureInspectionPixel";
import { measurePlacedInspectionPixels } from "../../internal/camera-inspection/measurePlacedInspectionPixels";
import { observeInspectionCamera } from "../../internal/camera-inspection/observeInspectionCamera";
import { observePlacedInspectionCamera } from "../../internal/camera-inspection/observePlacedInspectionCamera";
import { planInspectionStationViews } from "../../internal/camera-inspection/planInspectionStationViews";
import { precheckCamera } from "../../internal/camera-inspection/precheckCamera";
import { precheckFilmCamera } from "../../internal/camera-inspection/precheckFilmCamera";
import { prepareCameraCopy } from "../../internal/camera-inspection/prepareCameraCopy";
import { prepareInspectionCameraViewResolver } from "../../internal/camera-inspection/prepareInspectionCameraViewResolver";
import { readCameraLens } from "../../internal/camera-inspection/readCameraLens";
import { readInspectionFallbackBounds } from "../../internal/camera-inspection/readInspectionFallbackBounds";
import { resolveInspectionCameraView } from "../../internal/camera-inspection/resolveInspectionCameraView";
import { updateWorldPlacement } from "../../internal/scene-assembly/updateWorldPlacement";
import type { IAutoMovieRenderInspectionHandle } from "./IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderViewerSubjectBounds } from "../viewer/IAutoMovieRenderViewerSubjectBounds";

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
     * The subject's delivery camera, of any kind: the film view itself, and the
     * lens the other views take.
     */
    camera: Camera;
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
    camera: Camera;
    /** Serializable camera and view record for the inspection result. */
    record: IAutoMovieInspectionCamera;
  }

  /** A camera's lens: its kind, the size of its picture and its clip depths. */
  export type ILens = IPerspectiveLens | IOrthographicLens;

  /** A lens whose picture widens with depth. */
  export interface IPerspectiveLens {
    /** Discriminator of a perspective lens. */
    type: "perspective";
    /** Vertical angle of the picture, degrees. */
    fovDeg: number;
    /** Depth of the near plane, metres. */
    near: number;
    /** Depth of the far plane, metres; infinite without one. */
    far: number;
  }

  /** A lens whose picture has one size at every depth. */
  export interface IOrthographicLens {
    /** Discriminator of an orthographic lens. */
    type: "orthographic";
    /** Height of the picture, metres. */
    height: number;
    /** Depth of the near plane, metres; negative behind the eye. */
    near: number;
    /** Depth of the far plane, metres; infinite without one. */
    far: number;
  }

  /**
   * Read any camera's lens, from its projection matrix when the camera states
   * none itself.
   */
  export function readLens(camera: Camera): ILens {
    return readCameraLens(camera);
  }

  /**
   * Give a perspective or orthographic camera a picture's aspect. A perspective
   * camera keeps its angle and shift, an orthographic one its height; any other
   * camera stays.
   *
   * @returns Whether the projection changed.
   */
  export function fitAspect(camera: Camera, aspect: number): boolean {
    return fitCameraAspect(camera, aspect);
  }

  /**
   * Bring the world matrix of a camera to where it and everything it hangs from
   * stand now. `Object3D.updateWorldMatrix` of three.js leaves a camera that
   * composes no matrix of its own at its old place under a parent that moved.
   */
  export function updatePlacement(camera: Camera): void {
    updateWorldPlacement(camera);
  }

  /**
   * Create a camera that stands in for another one, so a picture can have its
   * own aspect without a change to the camera of a scene. Each call brings the
   * same object to the source's present place, lens and the given aspect.
   */
  export function createCopy(): (source: Camera, aspect: number) => Camera {
    return prepareCameraCopy();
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

  /** A near-clip check that found no surface in front of the near plane. */
  export interface INearClipClear {
    /** Discriminator of a clear check. */
    type: "clear";
    /** Drawn triangles examined. */
    triangles: number;
  }

  /** A near-clip check that found a clipped surface, with its witness. */
  export interface INearClipClipped {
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

    /** Minimum projected height as a fraction of the frame for a planned shot scale. */
    readonly minScreenHeight?: number;

    /** Headless check clearance at each edge, from zero to half the frame size. */
    readonly minScreenMargin?: number;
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
     * Absent, the frame has no such check, and `measureNearSurface` still
     * measures it on request.
     */
    nearSurface?: INearSurfaceLimit;
  }

  /**
   * A limit on how much of a frame near non-subject surfaces may cover, with
   * near stated in metres or by the distance of the subject.
   */
  export type INearSurfaceLimit =
    | INearSurfaceDistanceLimit
    | INearSurfaceRelativeLimit;

  /** The coverage every near-surface limit states. */
  export interface INearSurfaceCoverageLimit {
    /**
     * Largest fraction of the frame near surfaces may cover, in [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    readonly maxCoverage: number;
  }

  /** A near-surface limit at a depth in metres. */
  export interface INearSurfaceDistanceLimit extends INearSurfaceCoverageLimit {
    /** Depth along the view axis below which a surface is near, metres. */
    readonly distance: number;
  }

  /** A near-surface limit that fits a ring and a building alike. */
  export interface INearSurfaceRelativeLimit extends INearSurfaceCoverageLimit {
    /**
     * Part of the depth of the nearest required subject below which a surface
     * is near, above zero. The depth is that of the nearest corner of the
     * subject's box that lies in front of the camera.
     */
    readonly subjectDistanceRatio: number;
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

  /** How much of a frame near non-subject surfaces cover, and which. */
  export interface INearSurface {
    /** Rays cast, each standing for an equal share of the frame. */
    rays: number;
    /**
     * Fraction of the frame whose first opaque surface is near, in [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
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
    /**
     * Fraction of the frame it covers, in [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    fraction: number;
    /** Its smallest depth among the rays it took, metres. */
    depth: number;
    /** World point at that depth, metres. */
    point: IAutoMovieVector3;
  }

  /**
   * Estimate near non-subject coverage using a 24 by 24 ray grid.
   *
   * Use the first opaque drawn surface in view-axis depth. Exclude subject
   * roots. Report unreadable instanced, batched or GPU-displaced meshes within
   * the distance.
   *
   * @param props The frame, its subjects, the distance and the budget.
   * @returns The near fraction and each near node, or the budget it exceeded.
   */
  export function measureNearSurface(
    props: AutoMovieRenderInspectionCamera.INearSurfaceProps,
  ): IAutoMovieResult<INearSurface, IAutoMovieNearSurfaceError, null> {
    return measureInspectionNearSurface(props);
  }

  /** Independent diagnostic rows emitted by placed camera observation. */
  export type IObservePlacedResult = Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  >;

  /** How much of a subject the delivery camera sees. */
  export interface IMeasuredPlacedPixels {
    /**
     * Samples the subject has alone, and those of them the whole scene leaves
     * it. A small subject is sampled finer than the delivery's raster, so the
     * two compare with each other and not with a count of delivered pixels.
     */
    readonly pixels: IAutoMovieCameraInspection.IPixels;

    /** Number of pictures drawn. A subject outside the raster needs none. */
    readonly passes: number;

    /** The bodies that hide the subject, from the one that hides most on. */
    readonly hiders: readonly IHidingBody[];
  }

  /** A body that stands before a subject. */
  export interface IHidingBody {
    /** Inspection path of the body. */
    readonly path: string;

    /** Samples of the subject it hides. */
    readonly pixels: number;
  }

  /** Observes required-subject framing from the original delivered projection. */
  export function observe(
    props: AutoMovieRenderInspectionCamera.IObserveProps,
  ): IAutoMovieCameraInspection.IResult {
    return observeInspectionCamera(props);
  }

  /** Stock Three constructors used by the framing and ray witnesses. */
  export type IThreeRuntime = ICameraThreeRuntime;

  /** Cadence and triangle budget of a CPU-only visibility pre-check. */
  export interface IPrecheckOptions {
    /**
     * Samples per film second, with at least one at each shot's start. Absent,
     * `precheckFilm` samples every frame of the film, so nothing passes between
     * two samples unseen, and `precheck` samples 24 a second.
     */
    rate?: number;

    /** Optional largest number of triangles admitted per required-subject check. */
    triangleBudget?: number;

    /** Stock Three namespace used by a film whose Three installation is separate from the renderer's. */
    three?: IThreeRuntime;

    /**
     * Occlusions the film means, each by target and film interval. A sample
     * one covers is reported in `intended` instead of as an error.
     */
    occlusions?: readonly IPrecheckOcclusion[];
  }

  /** An occlusion the film means: a target hidden over a closed interval. */
  export interface IPrecheckOcclusion {
    /** The required subject's path. */
    subject: string;

    /** First film second the occlusion is meant, at least zero. */
    from: number;

    /** Last film second it is meant, at least `from`. */
    to: number;

    /**
     * Inspection path of the mesh meant to hide it; absent when any blocker
     * may.
     */
    blocker?: string;

    /** Why the occlusion is meant. */
    reason: string;
  }

  /** A sample whose occlusion a declared `IPrecheckOcclusion` covered. */
  export interface IPrecheckIntended {
    shot: string;
    subject: string;
    filmTime: number;

    /** Blocked share of the sample's visibility witnesses. */
    occludedShare: number;

    /** Inspection path of the mesh the witnesses met, when known. */
    blocker?: string;

    /** The covering occlusion's reason. */
    reason: string;
  }

  /** A settled scene and the targets the camera should show. */
  export interface IPrecheckSample {
    scene: Scene;
    camera: Camera;
    targets: readonly IObservePlacedRequirement[];
  }

  /** A shot occurrence placed on the film clock. */
  export interface IPrecheckShot {
    id: string;
    from: number;
    to: number;
    sample: (filmTime: number) => IPrecheckSample | Promise<IPrecheckSample>;
  }

  /** The independently observed evidence for a target at one sample. */
  export interface IPrecheckObservation {
    shot: string;
    subject: string;
    filmTime: number;
    result: IAutoMovieCameraInspection.IResult;
    screenBox?: IAutoMovieCameraError.IScreenBox;
  }

  /** Every sampled camera observation, including unavailable evidence. */
  export interface IPrecheckReport {
    observations: IPrecheckObservation[];

    /** Samples over their limit whose occlusion the film declared meant. */
    intended: IPrecheckIntended[];
  }

  /**
   * Sample authored shots for sparse visibility and framing, without WebGL.
   *
   * A target hidden beyond its `maxOcclusionRatio` is an error. A target
   * without that limit is an error only where every witness is blocked; the
   * smaller shares stand in the observations. Adjacent samples of one finding
   * are one entry with its `span`.
   */
  export function precheck(
    props: IPrecheckOptions & { shots: readonly IPrecheckShot[] },
  ): Promise<IAutoMovieResult<IPrecheckReport, IAutoMovieCameraError>> {
    return precheckCamera(props);
  }

  /**
   * Mount and sample a film's delivery camera without starting a browser.
   * The active `inspectionCamera` requirements take precedence. Without that
   * reader the check observes displayed human performance paths, registered
   * polygon cast, or displayed physical bodies when neither identifies a cast.
   */
  export function precheckFilm(
    name: string,
    film: IAutoMovieRenderFilm,
    options?: IPrecheckOptions,
  ): Promise<IAutoMovieResult<IPrecheckReport, IAutoMovieCameraError>> {
    return precheckFilmCamera(name, film, options);
  }

  /**
   * Check active source camera requirements on the delivery camera.
   *
   * Viewer budgets can defer checks. Capture and delivery also audit authored
   * pixel coverage. A side cut is a warning. Near-surface coverage is checked
   * only against an authored limit, in the Viewer without the meshes the CPU
   * cannot read, which make that coverage unsupported there.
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
   * Measure isolated and visible delivery pixels at the settled sample.
   *
   * Supply the native renderer. Every drawn surface is counted, whatever its
   * material and whatever bends it, and one seen through hides its share.
   *
   * @param sample Original placed scene, projection, raster and host mode.
   * @param target The semantic root of the required drawable.
   * @returns Measured native pixels or the reason the host could not establish
   *   them.
   */
  export function measurePlacedPixels(
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
    target: Object3D | undefined,
  ): IAutoMovieResult<IMeasuredPlacedPixels, IAutoMoviePlacedPixelsError, null> {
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

  /** A frame-edge check whose bounds lie inside every side. */
  export interface IFrameEdgeInside {
    /** Discriminator of bounds inside the frame. */
    type: "inside";
  }

  /** A frame-edge check whose bounds cross some side. */
  export interface IFrameEdgeCrossed {
    /** Discriminator of bounds crossing the frame. */
    type: "crossed";
    /** Crossed sides in right, left, bottom, top order. */
    crossings: IFrameEdgeCrossing[];
    /** The surface check of the cut, or clear when no crossing has extent. */
    surface: IAutoMovieResult<IFrameEdgeSurfaceClear | IFrameEdgeSurfaceCut, IAutoMovieFrameEdgeError, null>;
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
  /** The drawn surface beyond the near plane stays within the frame. */
  export interface IFrameEdgeSurfaceClear {
    /** Every examined triangle stays inside all four side planes. */
    type: "clear";

    /** Drawn triangles examined. */
    triangles: number;
  }

  /** Some drawn surface beyond the near plane crosses a frame edge. */
  export interface IFrameEdgeSurfaceCut {
    /** At least one drawn triangle reaches outside a side plane. */
    type: "cut";

    /** Drawn triangles examined. */
    triangles: number;

    /** Whether a cut vertex lies on an opaque stock surface. */
    opaque: boolean;

    /**
     * Projected surface area inside the frame, as a share in [0, 1]. Absent
     * when the surface projects to no area.
     *
     * @minimum 0
     * @maximum 1
     */
    fraction?: number;
  }
  /**
   * Check the required subject's drawn surface against the frustum sides.
   *
   * Respect the caller's triangle budget.
   *
   * @param props Admitted meshes, the delivery frustum planes and projection,
   *   and the triangle budget.
   * @returns The cut, clear, over-budget or unmeasured outcome.
   */
  export function measureFrameEdgeSurface(
    props: IFrameEdgeSurfaceProps,
  ): IAutoMovieResult<IFrameEdgeSurfaceClear | IFrameEdgeSurfaceCut, IAutoMovieFrameEdgeError, null> {
    return measureInspectionFrameEdgeSurface(props);
  }

  /**
   * Resolve an inspection camera and its replay record.
   *
   * Reuse the source camera for `film`. Subject views take precedence over named
   * viewpoints. Named viewpoints fit the measured bounds. A fixed scale gives
   * an orthographic view in metres per pixel.
   *
   * Refuse nonpositive rasters, unknown views and fitted views without bounds.
   * Subject views cannot be made orthographic, followed or focused.
   */
  export function resolveView(
    props: AutoMovieRenderInspectionCamera.IResolveViewProps,
  ): AutoMovieRenderInspectionCamera.IResolveViewResult {
    return resolveInspectionCameraView(props);
  }

  /**
   * Reuse one inspection camera per projection type.
   *
   * Use a resolver per drawing purpose and consume its mutable camera before the
   * next resolution. The film view keeps the source camera.
   */
  export function createViewResolver(): (
    props: AutoMovieRenderInspectionCamera.IResolveViewProps,
  ) => AutoMovieRenderInspectionCamera.IResolveViewResult {
    return prepareInspectionCameraViewResolver();
  }

  /** A drawn camera to keep as a fixed view. */
  export interface IHoldProps {
    /** The record of the drawn camera. */
    record: IAutoMovieInspectionCamera;
    /**
     * World box of what is drawn, for a camera that was not aimed at anything,
     * such as the film's; null keeps the record's own target.
     */
    bounds: IAutoMovieRenderViewerSubjectBounds | null;
    /** The delivery camera's clips, which a fixed view takes by itself. */
    delivery: Pick<IAutoMovieInspectionCamera, "near" | "far">;
  }

  /** A drawn camera and the box it is to frame. */
  export interface IFrameProps {
    /** The record of the drawn camera. */
    record: IAutoMovieInspectionCamera;
    /** World box to frame, metres. */
    bounds: IAutoMovieRenderViewerSubjectBounds;
    /**
     * Boxes of what a single point belongs to, nearest owner first. A box
     * without size takes the size of the first that has one.
     */
    sizes: readonly IAutoMovieRenderViewerSubjectBounds[];
    /** Picture width, pixels. */
    width: number;
    /** Picture height, pixels. */
    height: number;
    /** The delivery camera's clips, which a fixed view takes by itself. */
    delivery: Pick<IAutoMovieInspectionCamera, "near" | "far">;
  }

  /**
   * Write a drawn camera as the fixed view that draws the same picture.
   *
   * The target of a camera that was not aimed lies on its line of sight at the
   * depth of what is drawn.
   */
  export function hold(props: IHoldProps): string {
    return holdInspectionCamera(props);
  }

  /**
   * Write the fixed view that frames a box from the drawn camera's direction.
   *
   * The box's outermost corner touches the picture's edge. When
   * neither the box nor any of `sizes` has a size, the camera turns to it.
   *
   * @returns The view text, or null when such a camera already stands there.
   */
  export function frame(props: IFrameProps): string | null {
    return frameInspectionCamera(props);
  }

  /** Views of one space under names of their own. */
  export interface IStationGroup {
    readonly building: string;
    readonly space: string;
    readonly stations: readonly {
      readonly id: string;

      /** Null where no eye could stand. */
      readonly pose: Pick<IAutoMovieRenderDrawView, "position" | "target"> | null;
    }[];
  }

  /**
   * Build fixed views named
   * `station/<building id>/<space id>/<station id>` in key order, together
   * with the production's own views.
   *
   * Omit stations without a pose. An own view takes the place of the station
   * view of its name, and of two stations of one name the later stands. An id
   * stays in the name as it is; a view request writes its `@`, `:`, `;`, `,`
   * and whitespace as percent codes.
   *
   * @param groups Station results from the environment reader.
   * @param own The production's own views by name.
   * @returns The views by name, for {@link IResolveViewProps.views}.
   */
  export function stationViews(
    groups: readonly IStationGroup[],
    own: Readonly<
      Record<string, (seconds: number) => IAutoMovieRenderDrawView>
    > = {},
  ): Readonly<Record<string, (seconds: number) => IAutoMovieRenderDrawView>> {
    return planInspectionStationViews(groups, own);
  }

  /**
   * Key raster dimensions, applied camera matrices and layer mask.
   *
   * Return null when no projection identity was recorded.
   *
   * @param identity A camera record's `projectionIdentity`, absent when its
   *   view or projection matrix was singular.
   * @returns The canonical key, or null when the record has no identity.
   */
  export function projectionKey(
    identity: IAutoMovieInspectionCamera.IProjectionIdentity | undefined,
  ): string | null {
    return createInspectionProjectionKey(identity);
  }

  /**
   * Read a stored camera using the record grammar.
   *
   * Require a field of view for perspective or a scale for orthographic.
   * Report malformed JSON at the input root or collect invalid fields by their
   * record paths. An older record may omit its projection identity.
   *
   * @param text A drawn cell's recorded `camera`.
   * @returns The decoded camera or the errors that prevented replay.
   */
  export function decodeRecorded(
    text: string,
  ): IAutoMovieResult<IAutoMovieInspectionCamera, IAutoMovieInspectionCameraRecordError, null> {
    return decodeRecordedInspectionCamera(text);
  }

  /**
   * Key a recorded camera's exact projection.
   *
   * Return null for missing or unreadable camera text or absent projection identity.
   *
   * @param camera A drawn cell's recorded `camera`, or null when the row
   *   records none.
   * @returns The canonical key, or null when the row records no camera, its
   *   text is not a camera, or the camera predates its projection identity.
   */
  export function recordedProjectionKey(camera: string | null): string | null {
    return createRecordedInspectionProjectionKey(camera);
  }

  /**
   * Measure how many world metres one vertical pixel spans at `point` through
   * `camera` for a picture of `height` pixels.
   */
  export function measurePixel(
    camera: Camera,
    point: IAutoMovieVector3,
    height: number,
  ): number {
    return measureInspectionPixel(camera, point, height);
  }

  /**
   * Compute fallback owner-ancestor and whole-scene world bounds for framing a
   * single-point selection.
   */
  export function fallbackBounds(
    inspection: Pick<IAutoMovieRenderInspectionHandle, "selected" | "bounds">,
    scene: Object3D,
  ): IAutoMovieRenderViewerSubjectBounds[] {
    return readInspectionFallbackBounds(inspection, scene);
  }
}
