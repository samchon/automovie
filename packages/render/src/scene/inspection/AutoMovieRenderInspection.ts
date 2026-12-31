import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionDroppedLabel,
  IAutoMovieInspectionFocus,
  IAutoMovieInspectionLabelPlacement,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionRayError,
  IAutoMovieInspectionRayHit,
  IAutoMovieInspectionTrail,
  IAutoMovieMark,
  IAutoMovieObservedRenderResult,
  IAutoMoviePlanInspectionTrailTimesProps,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieResult,
  IAutoMovieSceneCollision,
  IAutoMovieSectionPlane,
  IAutoMovieSweptCollision,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

import { prepareInspectionRayQuery } from "../../internal/collision-inspection/prepareInspectionRayQuery";
import type { IInspectionMaterialColor } from "../../internal/inspection-identity/IInspectionMaterialColor";
import type { IPlaceInspectionLabelsProps } from "../../internal/inspection-identity/IPlaceInspectionLabelsProps";
import { applyInspectionSection } from "../../internal/inspection-identity/applyInspectionSection";
import { applyInspectionShade } from "../../internal/inspection-identity/applyInspectionShade";
import { applyRenderInspection } from "../../internal/inspection-identity/applyRenderInspection";
import { describeDroppedInspectionLabel } from "../../internal/inspection-identity/describeDroppedInspectionLabel";
import * as describeMissedFocusModule from "../../internal/inspection-identity/describeMissedFocus";
import { focusRenderInspection } from "../../internal/inspection-identity/focusRenderInspection";
import { markInspectionTrails } from "../../internal/inspection-identity/markInspectionTrails";
import * as observePlacedSceneModule from "../../internal/inspection-identity/observePlacedScene";
import * as observePlacedSceneCollisionMotionModule from "../../internal/inspection-identity/observePlacedSceneCollisionMotion";
import * as observePlacedSceneCollisionsModule from "../../internal/inspection-identity/observePlacedSceneCollisions";
import * as observeRendererFrameModule from "../../internal/inspection-identity/observeRendererFrame";
import { pickRenderInspection } from "../../internal/inspection-identity/pickRenderInspection";
import { placeInspectionLabels } from "../../internal/inspection-identity/placeInspectionLabels";
import { planInspectionTrailTimes } from "../../internal/inspection-identity/planInspectionTrailTimes";
import { readInspectionMaterialColor } from "../../internal/inspection-identity/readInspectionMaterialColor";
import { readInspectionTextureMean } from "../../internal/inspection-identity/readInspectionTextureMean";
import { readInspectionTrailSamples } from "../../internal/inspection-identity/readInspectionTrailSamples";
import * as selectPlacedChecksModule from "../../internal/inspection-identity/selectPlacedChecks";
import { readVisibleMaterial } from "../../internal/raster-processing/readVisibleMaterial";
import { prepareShadeDrawImplementation } from "../../internal/render-modes/prepareShadeDrawImplementation";
import * as markSectionLayersModule from "../../internal/section-layers/markSectionLayers";
import type { IAutoMovieRenderObservePlacedSceneProps } from "../assembly/IAutoMovieRenderObservePlacedSceneProps";
import type { IAutoMovieRenderObservePlacedSceneResult } from "../assembly/IAutoMovieRenderObservePlacedSceneResult";
import type { IAutoMovieRenderPass } from "../viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderViewerSubjectBounds } from "../viewer/IAutoMovieRenderViewerSubjectBounds";
import type { IAutoMovieRendererFrameCounters } from "../viewer/IAutoMovieRendererFrameCounters";
import type { AutoMovieRenderInspectionGeometry } from "./AutoMovieRenderInspectionGeometry";
import type { IAutoMovieRenderApplyInspectionProps } from "./IAutoMovieRenderApplyInspectionProps";
import type { IAutoMovieRenderInspectionHandle } from "./IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderInspectionPath } from "./IAutoMovieRenderInspectionPath";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "./IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderPickDescriber } from "./IAutoMovieRenderPickDescriber";
import type { IAutoMovieRenderSectionLayer } from "./IAutoMovieRenderSectionLayer";
import type { IAutoMovieRenderSectionRenderer } from "./IAutoMovieRenderSectionRenderer";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "./IAutoMovieRenderSelectPlacedChecksProps";

/** Public operations for Auto Movie Render Inspection. */
export namespace AutoMovieRenderInspection {
  /**
   * Read a mesh's single visible material for the inspected camera.
   *
   * See through the temporary masks and material slots that draw strands,
   * scattering, haze and outlines. A replaced draw slot fails the inspection.
   * Return null for a hidden mesh, a camera layer mismatch, a hidden material
   * or a mesh with material groups. The caller checks ancestors, scene overrides
   * and geometric coverage separately.
   */
  export function visibleMaterial(
    mesh: THREE.Mesh,
    camera: THREE.Camera,
  ): THREE.Material | null {
    return readVisibleMaterial(mesh, camera);
  }

  /** Props for observing renderer-confirmed work from one complete frame. */
  export interface IObserveRendererFrameProps<Output> {
    /** Renderer submission counters for the drawn frame. */
    renderer: IAutoMovieRendererFrameCounters;
    /** Draw one complete frame. */
    draw: () => Output;
  }

  /**
   * Count calls and triangles submitted across one complete frame.
   *
   * Accumulate renderer counters across all draws, including transition passes.
   * Leave unobservable work dimensions null.
   */
  export function observeRendererFrame<Output>(
    props: IObserveRendererFrameProps<Output>,
  ): IAutoMovieObservedRenderResult<Output> {
    return observeRendererFrameModule.observeRendererFrame(props);
  }
  /** Named input contract for applying a clipping section to a scene. */
  /** Scene, renderer and clipping plane for the inspection section. */
  export interface IApplySectionProps {
    /** Scene whose drawn materials receive the section plane. */
    scene: THREE.Scene;
    /** Renderer whose local clipping switch is borrowed. */
    renderer: IAutoMovieRenderSectionRenderer;
    /** Half-space removed from the scene. */
    section: IAutoMovieSectionPlane;
  }
  /** Named input and result contracts for applying an inspection shade. */
  /** Scene and shade to apply to its materials. */
  export interface IApplyShadeProps {
    /** Scene whose materials are shaded. */
    scene: THREE.Scene;
    /** Id of the pass to apply. */
    shade: string;
    /** Settings of the pass in the text of a request; its defaults when absent. */
    settings?: string;
    /** The passes the subject adds; none when absent. */
    passes?: readonly IAutoMovieRenderPass[];
  }
  /** Controls for updating the shade and restoring the scene. */
  export interface IApplyShadeResult {
    /** What the shade changed, as bits of `AutoMovieRenderInspectionEffect`. */
    effects: number;
    /** Bring the shade up to date before drawing. */
    update: () => void;
    /** Restore the scene's original materials. */
    restore: () => void;
  }
  /** Cut drawn scene materials and return a restoration callback. */
  export function applySection(
    props: AutoMovieRenderInspection.IApplySectionProps,
  ): () => void {
    return applyInspectionSection(props);
  }
  /** Apply a named inspection shade and return update and restore operations. */
  export function applyShade(props: IApplyShadeProps): IApplyShadeResult {
    return applyInspectionShade(props);
  }
  /** Named input contract for drawing one shaded frame. */
  /** One shaded frame's draw inputs, at the output raster. */
  export interface IDrawShadeProps {
    /** The renderer drawing the frame. */
    renderer: THREE.WebGLRenderer;
    /** True when the renderer is a real WebGL renderer driving render targets. */
    webgl: boolean;
    /** The scene the inspection shade is applied to. */
    scene: THREE.Scene;
    /** The camera drawing the frame. */
    camera: THREE.Camera;
    /** Id of the pass in force. */
    shade: string;
    /** Settings of the pass in the text of a request; its defaults when absent. */
    settings?: string;
    /** The passes the subject adds; none when absent. */
    passes?: readonly IAutoMovieRenderPass[];
    /** The output raster width in pixels. */
    width: number;
    /** The output raster height in pixels. */
    height: number;
  }
  /** A reusable shade-draw pipeline; `dispose` releases its GPU resources. */
  export interface IPreparedShadeDraw {
    /** Draw one shaded frame. */
    draw(props: IDrawShadeProps): void;
    /** Release the pipeline's GPU resources, once. */
    dispose(): void;
  }
  /**
   * Open the pipeline a host draws shaded frames through. It holds the drawer
   * of every pass that has one, such as a depth normalized to each frame; every
   * other pass is a plain render of the scene.
   */
  export function prepareShadeDraw(): IPreparedShadeDraw {
    return prepareShadeDrawImplementation();
  }
  /** Named input contract for the focus operation. */
  /** A mark and the object whose frame it belongs to, when anchored. */
  export interface IFocusMark {
    /** Inspection mark to frame or highlight. */
    mark: IAutoMovieMark;
    /** Scene-space point used to anchor the mark. */
    anchor: THREE.Object3D | null;
  }

  /** What to frame and the drawn geometry from which its bounds are measured. */
  export interface IFocusProps {
    /** What to frame. */
    focus: IAutoMovieInspectionFocus;
    /** The drawn, selected objects. */
    objects: readonly IAutoMovieRenderInspectionPath[];
    /** The drawn marks with the objects their frames belong to. */
    marks: readonly IFocusMark[];
  }
  /**
   * Measure one world box for the focused paths or flagged marks.
   *
   * Null when the pattern has no drawn match, or no mark is flagged.
   */
  export function focus(
    props: AutoMovieRenderInspection.IFocusProps,
  ): IAutoMovieRenderViewerSubjectBounds | null {
    return focusRenderInspection(props);
  }
  /** Tell that a view with a focus on nothing frames all that is drawn. */
  export function describeMissedFocus(view: string): IAutoMovieConstraintError {
    return describeMissedFocusModule.describeMissedFocus(view);
  }
  /** Operations for production policy active on a placed scene. */
  /** Named inputs for checking collisions between consecutive placed frames. */
  /** A collision layer readable at any placed instant. */
  export interface IPlacedSceneCollisionMotionLayer
    extends AutoMovieRenderInspectionGeometry.ILayer {
    /** Distinct layer identity, shared with placed-frame rows. */
    readonly id: string;
    /** Layer-local seconds at this instant. */
    readonly localSeconds: number;
    /** Whether delivery requires this layer's collision obligations. */
    readonly required?: boolean;
    /** Named permitted contact. */
    readonly allowances?: readonly IAutoMovieSceneCollision.IAllowance[];
    /** Role contact windows in film seconds, resolved to this layer's part paths. */
    readonly filmContactAllowances?: readonly IAutoMovieSceneCollision.IAllowance[];
  }

  /**
   * The next piece of work of an observation, named before it starts.
   */
  export interface IPlacedSceneCollisionWork {
    /** Vertices of a deforming surface to pose, or instants to place. */
    readonly kind: "vertex" | "placement";
    /** How many of them. */
    readonly count: number;
  }

  /** Work the observation may spend. A `null` count is no limit. */
  export interface IPlacedSceneCollisionMotionLimits {
    /** Extra instants that may be placed, including the preceding one. */
    placements: number | null;
    /**
     * Halvings of a span whose parts are not proven apart at both of its ends.
     * It is always limited, for a pair that stays in contact is never proven
     * apart by halving. While there is room between the parts at both ends,
     * the search goes on until the span is decided.
     */
    depth: number;
    /** Candidate pairs and their contact and witness comparisons. */
    comparisons: number | null;
    /** Posed vertices for exact skin bounds and witnesses. */
    posedVertices: number | null;
    /** Triangle visits spent on closed surfaces. */
    surfaceTriangles: number | null;
    /** Collected parts over every placed instant. */
    parts?: number | null;
  }

  /** A rigid drawn surface over the time between two placed instants. */
  export interface IPlacedSceneCollisionWay {
    /** The mesh or batch that draws it. */
    readonly object: THREE.Object3D;
    /**
     * Which instance of a batch it is: the slot that its generator gave it, else its index.
     * Absent for a mesh.
     */
    readonly slot?: number;
    /** Box around its drawn vertices, in its own axes. */
    readonly bounds: THREE.Box3;
    /** World matrix of these axes at the earlier instant. */
    readonly world: THREE.Matrix4;
    /** Film seconds of the earlier instant. */
    readonly from: number;
    /** Film seconds of the later instant. */
    readonly to: number;
  }

  /** The span, placement, layers and limits of one motion observation. */
  export interface IPlacedSceneCollisionMotionProps {
    /** The drawn sample's clock. */
    readonly time: IAutoMovieInspectionDiagnostics.ITime;
    /** Film seconds of the preceding output instant. */
    readonly fromSeconds: number;
    /** Whether the span between the two instants has a physical path. */
    readonly continuous: boolean;
    /** Places the scene at a film second through the playback placement. */
    readonly place: (filmSeconds: number) => void;
    /** Collision layers of the placed scene at a film second. */
    readonly layers: (
      filmSeconds: number,
    ) => readonly IPlacedSceneCollisionMotionLayer[];
    /** The initialized convex contact query. */
    readonly geometry: Pick<
      IAutoMoviePreparePhysicalGeometry.IQueries,
      "contact"
    >;
    /** Work the observation may spend. */
    readonly limits: IPlacedSceneCollisionMotionLimits;
    /**
     * Greatest metres, at any moment between two instants, between a point of a drawn surface
     * and the straight line that joins its places at both, at the same share of the time.
     *
     * It may be too large and never too small, and it covers jumps. `Infinity` tells that nothing
     * is known, also of whether the surface keeps its shape all the time. A surface that is hidden
     * in between counts as if it stayed drawn. While its way stays the same the answer does too.
     * Absent, nothing is known of any surface. A pair with an unknown one can still be found to
     * meet, and is never told to be clear.
     */
    readonly straying?: (way: IPlacedSceneCollisionWay) => number;
    /**
     * Whether the time is used up, as in {@link IPlacedSceneCollisionProps}.
     * A layer with pairs left over is reported as not checked, with the reason
     * `time-limit`.
     */
    readonly expired?: (next?: IPlacedSceneCollisionWork) => boolean;
    /** Filled at return with the work spent. */
    readonly spent?: IPlacedSceneCollisionMotionLimits;
  }
  /** Named inputs and result for placed-scene collision observation. */
  /** Work one observation may spend, by kind. A `null` count is no limit. */
  export interface IPlacedSceneCollisionLimits {
    /** Group, region, part, shape and witness comparisons. */
    comparisons: number | null;
    /** Posed vertices for exact skin bounds and witnesses. */
    posedVertices: number | null;
    /** Triangle visits spent testing points against closed surfaces. */
    surfaceTriangles: number | null;
    /** Elementary motion intervals. */
    sweptCells: number | null;
    /** Collected parts; a frame that runs out defers its layer. */
    parts?: number | null;
  }

  /** Source-certified motion cell between two named parts. */
  export interface IPlacedSceneCollisionSweptCell {
    /** The two part paths. */
    readonly paths: readonly [string, string];
    /** The Engine cell, without the depth the layer's windows decide. */
    readonly props: Omit<
      IAutoMovieSweptCollision.IProps,
      "maxPenetration"
    >;
    /** Film seconds minus layer seconds. */
    readonly filmOffset: number;
  }

  /** One source-owned layer after placement and world-matrix update. */
  export interface IPlacedSceneCollisionLayer
    extends AutoMovieRenderInspectionGeometry.ILayer {
    /** Distinct layer identity, the first element of every coverage key. */
    id: string;
    /** Layer-local seconds of this placement. */
    localSeconds: number;
    /** The layer's shot path, when known. */
    shotPath?: string;
    /** Whether delivery requires every collision obligation of this layer. */
    required?: boolean;
    /** Named permitted contact for placed frames and motion cells. */
    allowances?: readonly IAutoMovieSceneCollision.IAllowance[];
    /** Role contact windows at film seconds, resolved to this layer's part paths. */
    filmContactAllowances?: readonly IAutoMovieSceneCollision.IAllowance[];
    /** Source-certified motion cells with permitted depth from allowances. */
    sweeps?: readonly IPlacedSceneCollisionSweptCell[];
  }

  /** The placed frame, layers, initialized contact query and work limits. */
  export interface IPlacedSceneCollisionProps {
    /** The sample clock. */
    time: IAutoMovieInspectionDiagnostics.ITime;
    /** The placed layers. */
    layers: readonly IPlacedSceneCollisionLayer[];
    /** The initialized convex contact query. */
    geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
    /** Broad-phase refinement of overlapping groups. */
    refinement?: IAutoMovieSceneCollision.IProps["refinement"];
    /** Work the observation may spend. */
    limits: IPlacedSceneCollisionLimits;
    /**
     * Whether the time is used up, asked between units of work. With `next` it
     * is whether that work would go beyond the time. The pairs left over are
     * reported as not checked, with the reason `time-limit`.
     */
    expired?: (next?: IPlacedSceneCollisionWork) => boolean;
    /** Filled at return with the work actually spent, for budget measurement. */
    spent?: IPlacedSceneCollisionLimits;
  }

  /** Collision findings and coverage rows for the frame. */
  export type IPlacedSceneCollisionResult = Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  >;
  /**
   * Select active checks in declaration order at the placed sample.
   *
   * Continuity
   * uses both shot clocks across the preceding output boundary, with retimes
   * and breaks respected. Compare only when both endpoint records are valid.
   * Repeated, reverse and out-of-order reads select the same checks.
   *
   * @param props The placed sample and the declarations.
   * @returns The observer's checks for this sample, in declaration order.
   */
  export function selectPlacedChecks(
    props: IAutoMovieRenderSelectPlacedChecksProps,
  ): IAutoMovieRenderObservePlacedSceneCheck[] {
    return selectPlacedChecksModule.selectPlacedChecks(props);
  }
  /**
   * Read the settled scene and run its source-selected checks.
   *
   * Read current world matrices without seeking or choosing intended contact.
   *
   * @param props The original scene, delivery camera, placed clock and checks.
   * @returns Findings and coverage for this placed observation.
   */
  export function observePlacedScene(
    props: IAutoMovieRenderObservePlacedSceneProps,
  ): IAutoMovieRenderObservePlacedSceneResult {
    return observePlacedSceneModule.observePlacedScene(props);
  }
  /**
   * Observe one already placed scene frame for external contact and certified
   * interval violations. Every drawn object of a layer is collected once; the
   * result reports confirmed findings and unresolved coverage under the
   * supplied work limits.
   *
   * @param props The clock, layers, contact query, refinement and work limits.
   * @returns Findings and coverage rows for the frame.
   */
  export function observePlacedSceneCollisions(
    props: AutoMovieRenderInspection.IPlacedSceneCollisionProps,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    return observePlacedSceneCollisionsModule.observePlacedSceneCollisions(props);
  }
  /**
   * Check the motion between the preceding output instant and the placed one
   * for crossings that neither placed frame shows.
   *
   * Both endpoints are placed through the subject's own synchronous placement.
   * A pair is examined when it is external, a part of it moves and the boxes
   * around both endpoints, enlarged by the `straying` of each part, overlap.
   * Physics bounds the time in which the pair can meet, and the scene is placed
   * within that time alone, until an instant confirms the pair, every remaining
   * span is proven free of a crossing, or a work limit is reached. Where the
   * straying is unknown the boxes grow by half of the largest displacement and
   * an even turn is assumed. This only says where to look, so such a pair ends
   * as a finding or as not checked.
   *
   * Every row that is not checked names its cause: a work limit, `motion-unbounded`
   * for an unknown straying, `motion-part-unavailable` for a part and
   * `motion-layer-unavailable` for a layer that one of the instants lacks. A pair
   * that meets at an endpoint is excluded as `motion-endpoint-contact`, because
   * the check of that placed frame reports it. A checked layer row covers the
   * parts of both endpoints. A part drawn only between them is not seen.
   *
   * The comparison budget covers broad pair visits as well as their contact and
   * witness queries. No interval crossing a cut or a declared break is examined.
   * The drawn instant is placed again before returning, so every host keeps
   * drawing it.
   *
   * @param props The span, its continuity, the placement and layer readers, the
   *   contact query, what is known of the motion and the work limits.
   * @returns Sub-frame findings with their bracketing span, and one coverage
   *   row per layer and per pair that is found, unresolved or excluded.
   */
  export function observePlacedSceneCollisionMotion(
    props: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    return observePlacedSceneCollisionMotionModule.observePlacedSceneCollisionMotion(props);
  }
  /**
   * Draw sampled trails as marks for one drawn second: each moving object's
   * path as a line through its samples with a tick at every sample, and the
   * sample of the drawn second emphasised.
   *
   * Per trail, at path `<object path>/trail`: a polyline of kind `trail`
   * through the samples in time order, a points mark of the same kind with one
   * tick per sample, and a points mark of kind `trail/now` while `seconds` lies
   * in the sampled segment. Inside a segment the closest sample is highlighted,
   * favoring the earlier one on a tie. A stationary sample sequence has one
   * tick. The marks use world metres.
   *
   * | Kind        | Label                       | Colour               |
   * | ----------- | --------------------------- | -------------------- |
   * | `trail`     | `trail`                     | Chocolate `d2691e`   |
   * | `trail/now` | `trail at the drawn second` | Dodger blue `1e90ff` |
   *
   * @param trails The trails, as `AutoMovieRenderInspection.sampleTrails`
   *   returns them.
   * @param seconds The drawn film second.
   * @returns Each trail's observed line and ticks, and the emphasized current
   *   tick.
   */
  export function markTrails(
    trails: readonly IAutoMovieInspectionTrail[],
    seconds: number,
  ): IAutoMovieMark[] {
    return markInspectionTrails(trails, seconds);
  }

  /** A plane and the surfaces to cut by it. */
  export interface IMarkSectionLayersProps {
    /** The plane, any direction. Which side it removes does not matter here. */
    readonly section: IAutoMovieSectionPlane;
    /** The surfaces, in any number and in the order of their colours. */
    readonly layers: readonly IAutoMovieRenderSectionLayer[];
  }

  /**
   * Cut surfaces by a plane and draw the cut as marks: clothes over a body, a
   * wall with its insulation, the casing and the shaft of a motor.
   *
   * Per layer, at path `section/<layer>`, one polyline of kind
   * `section/<layer>` for each contour, coloured by the layer's order. Each
   * place where two layers cross is a flagged point of kind `section-crossing`
   * at path `section-crossing/<layer>/<layer>/<order>`, so a view focused on the
   * flagged marks frames the crossings. The marks use world metres.
   *
   * The `section` and `layers` keys of a request give the same marks for the
   * drawn scene. Use this for surfaces of your own.
   *
   * @param props The plane and the surfaces.
   * @returns The contours in layer order, then the crossings.
   */
  export function markSectionLayers(
    props: IMarkSectionLayersProps,
  ): IAutoMovieMark[] {
    return markSectionLayersModule.markSectionLayers(props);
  }

  /**
   * Apply a reversible inspection to a built scene.
   *
   * Validate selection first. The handle updates marks and shades after each seek
   * and restores camera-independent scene changes on release. Failure rolls back
   * earlier steps.
   *
   * With section clipping, custom shader materials must include Three.js clipping
   * chunks. Underlay pins set scale and rotation. Corner layouts must match the
   * image's shape to half a pixel on each side.
   */
  export function apply(
    props: IAutoMovieRenderApplyInspectionProps,
  ): IAutoMovieRenderInspectionHandle {
    return applyRenderInspection(props);
  }

  /**
   * Plan ascending trail sample times on the subject interval.
   *
   * Require positive reach and rate.
   */
  export function planTrailTimes(
    props: IAutoMoviePlanInspectionTrailTimesProps,
  ): number[] {
    return planInspectionTrailTimes(props);
  }

  /** Explicit input for sequential scene-trail sampling. */
  export interface ISampleTrailsProps {
    /** The scene containing the built subject. */
    scene: THREE.Scene;
    /** Path pattern selecting the objects whose trails are sampled. */
    pattern: string;
    /** Film seconds, sorted by the sampler before seeking. */
    times: readonly number[];
    /** Places the subject at a film second and resolves when it can be read. */
    seek: (seconds: number) => Promise<void>;
  }

  /**
   * Sample world origins for the shallowest matching paths.
   *
   * Seek in order and leave the scene at the last sample. Split on missing,
   * replaced or unmeasurable objects or changed ancestry. Refuse an invalid time
   * set, an unmatched path or a failed seek.
   */
  export function sampleTrails(
    props: ISampleTrailsProps,
  ): Promise<IAutoMovieInspectionTrail[]> {
    return readInspectionTrailSamples(props);
  }

  /** Explicit input for projected inspection labels. */
  export interface IPlaceLabelsProps {
    /** Paths to label with their world-space bounds in metres. */
    boxes: readonly AutoMovieRenderInspection.ILabelBox[];
    /**
     * The camera used to draw the picture, with current world and projection
     * matrices.
     */
    camera: THREE.Camera;
    /** Picture width in pixels. */
    width: number;
    /** Picture height in pixels. */
    height: number;
    /** Size of one label font pixel in picture pixels. */
    scale: number;
  }

  /**
   * Admit projected labels in input order against their paint boxes.
   *
   * Drop labels behind the camera, outside the picture or overlapping prior boxes.
   * Require positive safe-integer dimensions and scale.
   */
  export function placeLabels(
    props: IPlaceInspectionLabelsProps,
  ): IAutoMovieInspectionLabelPlacement {
    return placeInspectionLabels(props);
  }

  /** Say why a requested label is not on the picture. */
  export function describeDroppedLabel(
    reason: IAutoMovieInspectionDroppedLabel.Reason,
  ): string {
    return describeDroppedInspectionLabel(reason);
  }

  /** One path to label and its world-space bounds. */
  export interface ILabelBox {
    /** The labelled object path. */
    path: string;
    /** The bounds' minimum corner, world metres. */
    min: IAutoMovieVector3;
    /** The bounds' maximum corner, world metres. */
    max: IAutoMovieVector3;
  }

  /** Choose visible meshes by camera layers alone, including those behind the eye. */
  export interface IPrepareRayQueryProps {
    scene: THREE.Scene;
    camera: THREE.Camera;
    /**
     * Nonnegative safe integer counting complete drawn triangles after filtering.
     *
     * @minimum 0
     */
    triangleBudget: number;
    /** Exclude blended and transmissive materials. Masks remain geometric candidates. */
    opaqueOnly: boolean;
  }

  /**
   * A fixed world pose. Rebuild after pose, material or visibility changes.
   *
   * Each ray takes a finite XYZ origin and a finite nonzero direction.
   * Travel in metres includes both bounds. Minimum defaults to zero and
   * maximum may be positive infinity. Wrong vector lengths, zero directions,
   * negative minimum travel and reversed bounds throw.
   * A miss cannot establish clear space when skipped paths remain.
   */
  export interface IRayQuery {
    readonly triangles: number;
    /** Instanced, batched or CPU-unreadable vertex paths omitted from all queries. */
    readonly skipped: readonly string[];
    /** First hit in the order used by all, or null on a miss. */
    nearest: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
    ) => IAutoMovieInspectionRayHit | null;
    /** All drawn sides by travel, path, triangle then traversal order, including ties. */
    all: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
    ) => IAutoMovieInspectionRayHit[];
    /** Whether any admitted triangle intersects the segment, regardless of opacity. */
    blocked: (
      origin: readonly number[],
      direction: readonly number[],
      maximum: number,
      minimum?: number,
    ) => boolean;
  }

  /**
   * Index a settled pose for repeated geometric queries outside camera clipping.
   *
   * Reads posed CPU vertices once, without sampling material textures or pixels.
   * An invalid or exceeded triangle budget returns an error and no partial index.
   */
  export function prepareRayQuery(
    props: IPrepareRayQueryProps,
  ): IAutoMovieResult<IRayQuery, IAutoMovieInspectionRayError, null> {
    return prepareInspectionRayQuery(props);
  }

  /** The settled scene, the camera a frame is drawn through and one point. */
  export interface IPickProps {
    /** The settled scene, before inspection overlays are installed. */
    scene: THREE.Scene;
    /** The camera the frame is drawn through, with current matrices. */
    camera: THREE.Camera;
    /** The point, as fractions of the frame from its top-left corner. */
    point: IAutoMovieInspectionPickPoint;
    /** What the subject's own describers tell of a hit, after the built-in ones. */
    describers?: readonly IAutoMovieRenderPickDescriber[];
  }

  /**
   * Read all visible posed surfaces under one camera point, nearest first.
   *
   * Use the settled scene before inspection changes its layers or materials.
   * Report transparent hits, and with each hit its scene node, its bone on a
   * skin, its material and what `describers` add. Report each managed static
   * instance by its original member or slot and part ID. Report unbound
   * batches and CPU-unreadable vertex paths as skipped.
   *
   * @param props The scene, the camera and the point.
   * @returns The point, its ordered hits and the meshes it could not read.
   */
  export function pick(props: IPickProps): IAutoMovieInspectionPick {
    return pickRenderInspection(props);
  }

  /** Pre-light surface base colour reading for an inspected object material. */
  export type IMaterialColor = IInspectionMaterialColor;

  /**
   * Read the pre-light surface base colour of an object's material (material
   * colour times mean base texture, vertex colours and instance colours in
   * linear light), or `null` when the material declares no base colour.
   */
  export function readMaterialColor(
    object: IAutoMovieRenderInspectionPath["object"],
    material: THREE.Material,
  ): IMaterialColor | null {
    return readInspectionMaterialColor(object, material);
  }

  /**
   * Read the mean of a texture's texels in linear light, or `null` when its
   * texels cannot be read.
   */
  export function readTextureMean(
    texture: THREE.Texture,
    cutout: boolean,
  ): THREE.Color | null {
    return readInspectionTextureMean(texture, cutout);
  }
}
