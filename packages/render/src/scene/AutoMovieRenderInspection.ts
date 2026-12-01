import {
  type AutoMovieInspectionShade,
  type IAutoMovieInspectionDiagnostics,
  type IAutoMovieInspectionFocus,
  type IAutoMovieInspectionLabelPlacement,
  type IAutoMovieInspectionPick,
  type IAutoMovieInspectionPickPoint,
  type IAutoMovieInspectionTrail,
  type IAutoMovieMark,
  type IAutoMovieObservedRenderResult,
  type IAutoMoviePlanInspectionTrailTimesProps,
  type IAutoMoviePreparePhysicalGeometry,
  type IAutoMovieSceneCollision,
  type IAutoMovieSectionPlane,
  type IAutoMovieSweptCapsuleCollision,
  type IAutoMovieVector3,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "./AutoMovieRenderInspectionGeometry";
import { type IAutoMovieRenderApplyInspectionProps } from "./IAutoMovieRenderApplyInspectionProps";
import { type IAutoMovieRenderInspectionHandle } from "./IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderInspectionPath } from "./IAutoMovieRenderInspectionPath";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "./IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderObservePlacedSceneProps } from "./IAutoMovieRenderObservePlacedSceneProps";
import type { IAutoMovieRenderObservePlacedSceneResult } from "./IAutoMovieRenderObservePlacedSceneResult";
import type { IAutoMovieRenderSectionRenderer } from "./IAutoMovieRenderSectionRenderer";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "./IAutoMovieRenderSelectPlacedChecksProps";
import type { IAutoMovieRenderViewerSubjectBounds } from "./IAutoMovieRenderViewerSubjectBounds";
import type { IAutoMovieRendererFrameCounters } from "./IAutoMovieRendererFrameCounters";
import { applyInspection as applyInspectionImplementation } from "./inspection/internal/applyInspection";
import { applyInspectionSectionImplementation } from "./inspection/internal/applyInspectionSectionImplementation";
import { applyInspectionShadeImplementation } from "./inspection/internal/applyInspectionShadeImplementation";
import { focusInspection as focusInspectionImplementation } from "./inspection/internal/focusInspection";
import { markInspectionTrails as markInspectionTrailsImplementation } from "./inspection/internal/markInspectionTrails";
import { observeCollisionMotionImplementation } from "./inspection/internal/observeCollisionMotionImplementation";
import { observePlacedSceneImplementation } from "./inspection/internal/observePlacedSceneImplementation";
import { observeRendererFrameImplementation } from "./inspection/internal/observeRendererFrameImplementation";
import { observeSceneCollisionImplementation } from "./inspection/internal/observeSceneCollisionImplementation";
import { pickInspection } from "./inspection/internal/pickInspection";
import { placeInspectionLabels as placeInspectionLabelsImplementation } from "./inspection/internal/placeInspectionLabels";
import { planInspectionTrailTimes as planInspectionTrailTimesImplementation } from "./inspection/internal/planInspectionTrailTimes";
import { sampleInspectionTrails as sampleInspectionTrailsImplementation } from "./inspection/internal/sampleInspectionTrails";
import { selectPlacedChecks as selectPlacedChecksImplementation } from "./inspection/internal/selectPlacedChecks";

/** Public operations for Auto Movie Render Inspection. */
export namespace AutoMovieRenderInspection {
  /** Props for observing renderer-confirmed work from one complete frame. */
  export interface IObserveRendererFrameProps<Output> {
    /** Renderer submission counters for the drawn frame. */
    renderer: IAutoMovieRendererFrameCounters;
    /** Draw one complete frame. */
    draw: () => Output;
  }

  /**
   * Draw one complete frame while measuring renderer-confirmed submissions.
   *
   * `WebGLRenderer.info` is the authority for calls and triangles because it is
   * updated after camera layers, frustum culling, geometry groups, draw ranges,
   * and material visibility have selected the work that reaches the renderer.
   * Disabling its per-render reset makes the measurement frame-wide: a dissolve
   * therefore includes the outgoing draw, incoming draw, and composite pass.
   *
   * The remaining budget dimensions deliberately stay `null`. Three exposes
   * renderer-lifetime allocations for some of them and no post-culling frame
   * count for the rest; a scene traversal would be an estimate, not an
   * observation.
   */
  export function observeRendererFrame<Output>(
    props: IObserveRendererFrameProps<Output>,
  ): IAutoMovieObservedRenderResult<Output> {
    return observeRendererFrameImplementation(props.renderer, props.draw);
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
    /** Inspection shade to apply. */
    shade: AutoMovieInspectionShade;
  }
  /** Controls for updating the shade and restoring the scene. */
  export interface IApplyShadeResult {
    /** Bring the shade up to date before drawing. */
    update: () => void;
    /** Restore the scene's original materials. */
    restore: () => void;
  }
  /** Cut drawn scene materials and return a restoration callback. */
  export function applySection(props: IApplySectionProps): () => void {
    return applyInspectionSectionImplementation(props);
  }
  /** Apply a named inspection shade and return update and restore operations. */
  export function applyShade(props: IApplyShadeProps): IApplyShadeResult {
    return applyInspectionShadeImplementation(props.scene, props.shade);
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
   * Measure the world-space box a view's focus frames: the drawn objects and
   * marks a path pattern matches, or every drawn flagged mark, so a close-up on
   * a part or on a defect's region is one request.
   *
   * The boxes are those `AutoMovieRenderInspectionGeometry.measurePaths`
   * measures, joined into one. It throws when a pattern matches nothing drawn,
   * and when the flagged focus finds no flagged mark, saying no mark is
   * flagged.
   */
  export function focus(
    props: IFocusProps,
  ): IAutoMovieRenderViewerSubjectBounds {
    return focusInspectionImplementation(props);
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
  }

  /** Work the observation may spend. */
  export interface IPlacedSceneCollisionMotionLimits {
    /** Extra instants that may be placed, including the preceding one. */
    placements: number;
    /** Halvings of the span allowed for one pair. */
    depth: number;
    /** Pair and witness comparisons. */
    comparisons: number;
    /** Posed surface vertices read for witnesses. */
    posedVertices: number;
    /** Triangle visits spent on closed surfaces. */
    surfaceTriangles: number;
    /** Collected parts over every placed instant, when bounded. */
    parts?: number;
    /**
     * Whether `depth` is the film's resolution: a pair still moving enough to
     * hide a crossing after `depth` halvings is then clear, since no frame or
     * subdivision the film is read at shows one. Absent, such a pair is
     * deferred as unresolved, as interactive playback defers what it cannot
     * settle within its limits.
     */
    resolved?: boolean;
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
    /** Filled at return with the work spent. */
    readonly spent?: IPlacedSceneCollisionMotionLimits;
  }
  /** Named inputs and result for placed-scene collision observation. */
  /** Work one observation may spend, by kind. */
  export interface IPlacedSceneCollisionLimits {
    /** Group, region, part, shape and witness comparisons. */
    comparisons: number;
    /** Posed surface vertices read for witnesses. */
    posedVertices: number;
    /** Triangle visits spent testing points against closed surfaces. */
    surfaceTriangles: number;
    /** Elementary motion intervals. */
    sweptCells: number;
    /** Collected parts, when bounded; a frame that runs out defers its layer. */
    parts?: number;
  }

  /** Source-certified motion cell between two named parts. */
  export interface IPlacedSceneCollisionSweptCell {
    /** The two part paths. */
    readonly paths: readonly [string, string];
    /** The Engine cell, without the depth the layer's windows decide. */
    readonly props: Omit<
      IAutoMovieSweptCapsuleCollision.IProps,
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
    /** Filled at return with the work actually spent, for budget measurement. */
    spent?: IPlacedSceneCollisionLimits;
  }

  /** Collision findings and coverage rows for the frame. */
  export type IPlacedSceneCollisionResult = Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  >;
  /**
   * Select the production's declared checks active at one placed sample, for
   * `AutoMovieRenderInspection.observePlacedScene`.
   *
   * A support or grip contributes its phase or window containing the sample
   * second. Custody contributes the holder its schedule allows at that second
   * and reads the actual holder from the displayed scene graph. A continuity
   * track contributes its authored record at the live shot clock and, from the
   * second output frame on, the step from the previous output frame. The cut
   * decides that step's boundary and both shot clocks, so a retime, a seam, a
   * transition, a cut and a declared break follow the playback mapping, and the
   * rate limits apply over the elapsed shot-local seconds. A step whose
   * endpoint record is itself invalid is not compared; the record check reports
   * it.
   *
   * Nothing depends on a previous call, so a sample yields the same checks
   * whether it is reached forward, backward or by a jump.
   *
   * @param props The placed sample, the output rate and the declarations.
   * @returns The observer's checks for this sample, in declaration order.
   */
  export function selectPlacedChecks(
    props: IAutoMovieRenderSelectPlacedChecksProps,
  ): IAutoMovieRenderObservePlacedSceneCheck[] {
    return selectPlacedChecksImplementation(props);
  }
  /**
   * Observe displayed native placement and the source checks selected for a
   * placed sample. It reads current world matrices and never seeks or chooses
   * intended contact ownership itself.
   *
   * @param props The original scene, delivery camera, placed clock and checks.
   * @returns Findings and coverage for this placed observation.
   */
  export function observePlacedScene(
    props: IAutoMovieRenderObservePlacedSceneProps,
  ): IAutoMovieRenderObservePlacedSceneResult {
    return observePlacedSceneImplementation(props);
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
    props: IPlacedSceneCollisionProps,
  ): IPlacedSceneCollisionResult {
    return observeSceneCollisionImplementation(props);
  }
  /**
   * Check the motion between the preceding output instant and the placed one
   * for crossings that neither placed frame shows, by bounded subdivision.
   *
   * Both endpoints are placed through the subject's own synchronous placement.
   * A pair is examined when it is external, neither endpoint confirms it, its
   * motion exceeds half the thinner part's thickness, and its conservative
   * swept bounds overlap: each endpoint box enlarged by half of the part's
   * largest feature displacement, which covers a rotation of up to half a turn.
   * The interval is bisected at placed instants until a midpoint confirms the
   * pair, every remaining span moves less than that half-thickness or leaves
   * the swept bounds apart, or the placement or depth limit is reached. No
   * interval crossing a cut or a declared break is examined. The drawn instant
   * is placed again before returning, so every host keeps drawing it.
   *
   * @param props The span, its continuity, the placement and layer readers, the
   *   contact query and the work limits.
   * @returns Sub-frame findings with their bracketing span, and one coverage
   *   row per layer and per unresolved pair.
   */
  export function observePlacedSceneCollisionMotion(
    props: IPlacedSceneCollisionMotionProps,
  ): IPlacedSceneCollisionResult {
    return observeCollisionMotionImplementation(props);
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
   * tick. The marks use world metres. At the exact drawn sample, its optional
   * authored route is a separate `trail/route` polyline.
   *
   * | Kind        | Label                       | Colour               |
   * | ----------- | --------------------------- | -------------------- |
   * | `trail`     | `trail`                     | Chocolate `d2691e`   |
   * | `trail/now` | `trail at the drawn second` | Dodger blue `1e90ff` |
   *
   * @param trails The trails, as `AutoMovieRenderInspection.sampleTrails`
   *   returns them.
   * @param seconds The drawn film second.
   * @returns Each available authored route for the drawn sample, its observed
   *   line and ticks, and the emphasized current tick.
   */
  export function markTrails(
    trails: readonly IAutoMovieInspectionTrail[],
    seconds: number,
  ): IAutoMovieMark[] {
    return markInspectionTrailsImplementation(trails, seconds);
  }

  /**
   * Turn a built scene into the picture an inspection request asks for, in
   * place, and return the handle that keeps its shade and marks current and
   * puts the scene back.
   *
   * The applied scene is drawn by three.js like any other, so the inspector
   * page and the draw-only function show the same picture. In order:
   *
   * 1. **Kinds.** `listInspectionKindOptions` admits lifetime declarations,
   *    supplied kinds, and kinds the inspection measures under the request. A
   *    `marks` pattern that matches none throws and lists the available names.
   *    Matching supplied or measured marks provide the geometry to draw.
   * 2. **Measured marks.** Asked edges and defect kinds are measured on every
   *    drawn, visible mesh that `hide` does not leave out; batched meshes are
   *    not measured. Edges drawn over a surface show how its triangles follow
   *    the form, and with `surface` off they are drawn alone; no material is
   *    switched to wireframe. With `grid`, the asked `grid`, `grid/axis` and
   *    `grid/origin` kinds are measured on the floor rectangle: one mark per
   *    line, `grid/x<v>` or `grid/z<v>`, so a label reads its coordinate.
   * 3. **Selection.** Every drawn object and every mark of an asked kind has a
   *    path, and a mark's path extends the path of the object it belongs to, so
   *    one pattern selects, hides, labels and colours objects and marks alike:
   *    `parts=hero/torso/section/3` draws one curve. An object or a mark is
   *    selected when `parts` is empty or one of its patterns matches, and no
   *    `hide` pattern matches; a mark whose anchor object is invisible or
   *    matched by `hide` is left out too. A `parts`, `hide`, `label` or `color`
   *    pattern that matches no object, mark or kind throws before anything
   *    changes, so a mistyped name is not an empty picture.
   * 4. **Isolation.** Unselected objects, and every mesh when `surface` is off,
   *    are taken off all layers. A layer is tested per object, so the objects
   *    beneath an isolated one stay as they were selected, which hiding it
   *    would not allow.
   * 5. **Shade.** Surfaces are coloured by `shade`. The `outline` pass draws its
   *    shells around the selected meshes only. The `pose` pass draws the
   *    skeleton of the whole scene, since a bone is not a drawn object and has
   *    no path to select.
   * 6. **Colours and marks.** Meshes a `color` pattern matches take its colour as
   *    `AutoMovieRenderInspectionMaterial.colorObjects` draws it. Selected
   *    marks are drawn in their kind's colour, or the `color` a pattern gives
   *    the kind, or the flag colour when flagged, as lines `stroke` pixels wide
   *    and points three strokes across. Two kinds in one picture never share a
   *    colour, and no kind takes the flag colour or the active shade's surface
   *    colours; a clash throws naming both. With `xray` marks ignore depth.
   *    With `underlay`, the named image of `references` is laid on the floor as
   *    an unlit plane drawn over coplanar floor geometry. Two pins fix its
   *    metres per pixel and its turn in closed form from the texture's pixel
   *    size, with the first pin's pixel on its floor point; corners lay it
   *    unturned. The legend lists it with the resolved metres per pixel and
   *    turn. A name the references lack, a texture without pixels, and a corner
   *    rectangle whose aspect ratio differs from the image's by more than 1%
   *    throw before anything changes.
   * 7. **Section.** With `section`, the plane is given to every material in the
   *    scene, marks included. It cuts three.js's built-in materials, the guide
   *    passes and inspection shades, and the marks. A film's own shader
   *    material is cut only when its shader includes three.js's clipping
   *    chunks.
   *
   * The legend lists each drawn kind once with its number of marks, a flag
   * entry per kind with flagged marks, and under the faces shade the two
   * surface colours with the number of surfaces shaded. `selected` lists the
   * paths the request selected, and `labels` places the names the `label`
   * patterns ask for on a picture.
   *
   * A failure at any step undoes the steps before it and throws. An engine
   * refusal while measuring a mesh is rethrown naming the mesh's path.
   *
   * ```ts
   * const inspection = applyInspection({
   *   scene,
   *   request,
   *   marks: production.marks?.(2.4),
   * });
   * try {
   *   production.seek(2.4);
   *   inspection.update(production.marks?.(2.4));
   *   renderer.render(scene, camera);
   * } finally {
   *   inspection.restore();
   * }
   * ```
   */
  export function apply(
    props: IAutoMovieRenderApplyInspectionProps,
  ): IAutoMovieRenderInspectionHandle {
    return applyInspectionImplementation(props);
  }

  /**
   * Plan the drawn second and surrounding trail sample seconds in time order.
   * The request's positive finite reach and ticks per second are clipped to the
   * subject's finite running interval. A clipped request above 1,201 samples
   * rejects before any scene placement.
   */
  export function planTrailTimes(
    props: IAutoMoviePlanInspectionTrailTimesProps,
  ): number[] {
    return planInspectionTrailTimesImplementation(props);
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
   * Sample world origins for the shallowest matching object paths. Await each
   * seek in time order and leave the scene at the final sample. Missing,
   * replaced or unmeasurable objects and changes in ancestor identity split
   * segments. A segment can describe stationary sampled origins. An empty or
   * invalid time set, more than 1,201 samples or 64 selected paths, an
   * unmatched path or a failed seek rejects.
   */
  export function sampleTrails(
    props: ISampleTrailsProps,
  ): Promise<IAutoMovieInspectionTrail[]> {
    return sampleInspectionTrailsImplementation({
      scene: props.scene,
      patterns: [props.pattern],
      times: props.times,
      seek: async (seconds: number): Promise<null> => {
        await props.seek(seconds);
        return null;
      },
    });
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
   * Admit projected labels in input order against the box each stamp paints.
   * Report labels behind the camera, outside the picture or overlapping an
   * earlier paint box as dropped. Width, height and scale are positive safe
   * integers. Returned coordinates identify the projected pixel anchors.
   */
  export function placeLabels(
    props: IPlaceLabelsProps,
  ): IAutoMovieInspectionLabelPlacement {
    return placeInspectionLabelsImplementation(props);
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

  /** The settled scene, the camera a frame is drawn through and one point. */
  export interface IPickProps {
    /** The settled scene, before inspection overlays are installed. */
    scene: THREE.Scene;
    /** The camera the frame is drawn through, with current matrices. */
    camera: THREE.Camera;
    /** The point, as fractions of the frame from its top-left corner. */
    point: IAutoMovieInspectionPickPoint;
  }

  /**
   * Report every drawn surface under one point of a camera's frame, nearest
   * first, so a writer finds which node, bone or material causes a penetration
   * or an occlusion.
   *
   * The ray through the point runs from the near plane to the far plane over
   * every visible mesh on the camera's layers. Each mesh is read through its
   * own `getVertexPosition` and world matrix, so morph targets and linear or
   * dual-quaternion skinning give the posed surface the frame draws, and is
   * indexed by the engine's mesh ray caster. Transparent surfaces are reported
   * with `opaque` false and the ray continues through them and through opaque
   * ones alike; a triangle its material's side culls from the camera is not
   * drawn there and not reported. Hits are ordered by view depth, then path,
   * then triangle; a ray across a shared edge reports the mesh once. A skinned
   * mesh's hit names its dominant bone, the bone whose skin weights, blended
   * across the hit triangle, are largest there. Instanced and batched meshes
   * and materials that displace vertices on the GPU are listed in `skipped`.
   *
   * Call it on the settled scene before an inspection changes its materials or
   * layers, so the answer describes the delivered surfaces.
   *
   * @param props The scene, the camera and the point.
   * @returns The point, its ordered hits and the meshes it could not read.
   */
  export function pick(props: IPickProps): IAutoMovieInspectionPick {
    return pickInspection(props);
  }
}
