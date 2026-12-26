import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureLayout,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureTime,
  IAutoMovieConstraintError,
  IAutoMovieDrawCall,
  IAutoMovieFilmColorLayer,
  IAutoMovieFilmStack,
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionPass,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieMark,
  IAutoMoviePlaybackLayer,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieResult,
  IAutoMovieStagedLoad,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type { Object3D, OrthographicCamera, PerspectiveCamera, Scene } from "three";

import { appendInspectionMarkFindings } from "../internal/diagnostic-overlays/appendInspectionMarkFindings";
import { openDrawing } from "../internal/draw-faults/openDrawing";
import type { IPlanDrawCallPlan } from "../internal/draw-session/IPlanDrawCallPlan";
import type { IPlanDrawPictureResult } from "../internal/draw-session/IPlanDrawPictureResult";
import { admitDrawControlPasses } from "../internal/draw-session/admitDrawControlPasses";
import { bindDrawnSources } from "../internal/drawn-sources/bindDrawnSources";
import { mountSoftPropSource } from "../internal/drawn-sources/mountSoftPropSource";
import { blendsTransition as blendsTransitionInternal } from "../internal/draw-session/blendsTransition";
import { composeDrawLayers } from "../internal/draw-session/composeDrawLayers";
import { disturbsPlacedSteps as disturbsPlacedStepsInternal } from "../internal/draw-session/disturbsPlacedSteps";
import { installDraw } from "../internal/draw-session/installDraw";
import { observePlacedInspection } from "../internal/draw-session/observePlacedInspection";
import { placeDrawLayer } from "../internal/draw-session/placeDrawLayer";
import { planDrawCall } from "../internal/draw-session/planDrawCall";
import { planDrawLayers } from "../internal/draw-session/planDrawLayers";
import { planDrawPicture } from "../internal/draw-session/planDrawPicture";
import { prepareDrawInspectionMarks } from "../internal/draw-session/prepareDrawInspectionMarks";
import { prepareDrawPicture } from "../internal/draw-session/prepareDrawPicture";
import { preparePlacedScene as preparePlacedSceneInternal } from "../internal/draw-session/preparePlacedScene";
import { readMixedSources } from "../internal/draw-session/readMixedSources";
import { refuseSceneRecomposition } from "../internal/draw-session/refuseSceneRecomposition";
import { samplePlayedTrails as samplePlayedTrailsInternal } from "../internal/draw-session/samplePlayedTrails";
import { selectDrawSubject } from "../internal/draw-session/selectDrawSubject";
import { readRequestEffects } from "../internal/inspection-identity/readRequestEffects";
import { readStagedMarks } from "../internal/production-admission/readStagedMarks";
import { BEAUTY_PASS } from "../internal/render-passes/BEAUTY_PASS";
import type { IAutoMovieRenderPass } from "../scene/viewer/IAutoMovieRenderPass";
import type { AutoMovieRenderDrawSubjects } from "./AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawGlobal } from "./IAutoMovieRenderDrawGlobal";
import type { IAutoMovieRenderDrawScene } from "./IAutoMovieRenderDrawScene";

/** Public capture and picture planning operations owned by Render's draw topic. */
export namespace AutoMovieRenderDraw {
  /** Inspection marks shared with a film's staged plays. */
  export type StagedMarkKind = "joint" | "bone" | "contact" | "force";

  /** A compiled motion and its already placed sample on the staging clock. */
  export interface IStagedMarksProps extends IAutoMovieFilmView.IStaged {
    /** An empty set draws nothing. */
    readonly kinds: ReadonlySet<StagedMarkKind>;
    /**
     * Supply one entry per motion relation at the sample's second and side
     * for force marks. A null entry bears nothing. A missing array or slot
     * leaves the corresponding force unmeasured. Other kinds never read it.
     */
    readonly loads?: readonly (IAutoMovieStagedLoad | null)[];
    /** Resolve a body id to its drawn model. An unbound body uses staging axes. */
    readonly objectOf: (body: string) => Object3D | undefined;
    /** Root for identifying displayed models. */
    readonly scene: Object3D;
    /** Camera with the current projection of the picture. */
    readonly camera: PerspectiveCamera | OrthographicCamera;
  }

  /**
   * Draw the selected marks in world metres without playing the motion again.
   *
   * A placed model's parent carries its marks. The strongest force spans a
   * quarter of the picture height at its depth. An unknown force marks its
   * rigid contact point when available. A relation without a rigid frame
   * has no point to mark. Invalid load entries leave independent marks intact.
   * Work is linear in the visited links, relation frames and load slots, plus
   * resolving each marked body's ancestry and disambiguating sibling names.
   * A force whose magnitude exceeds binary64 range gives a range finding.
   */
  export function stagedMarks(
    props: IStagedMarksProps,
  ): IAutoMovieResult<readonly IAutoMovieMark[], IAutoMovieConstraintError> {
    return readStagedMarks(props);
  }

  /** Append mark constraints and service findings to the same sample in reading order. */
  export function reportMarkFindings(
    packet: IAutoMovieInspectionDiagnostics | undefined,
    scope: string,
    time: IAutoMovieInspectionDiagnostics.ITime,
    findings: readonly IAutoMovieRenderDrawScene.MarkFinding[],
  ): IAutoMovieInspectionDiagnostics | undefined {
    return appendInspectionMarkFindings(packet, scope, time, findings);
  }

  /** Drawing findings shared by the layers, passes and views of one output. */
  export interface IDrawing {
    /** Append the actual draw's findings to its placed observations. */
    report(
      packet: IAutoMovieInspectionDiagnostics | undefined,
      scope: string,
      time: IAutoMovieInspectionDiagnostics.ITime,
    ): IAutoMovieInspectionDiagnostics | undefined;

    /** Release the scene even when a seek or draw failed or was cancelled. */
    dispose(): void;
  }

  /**
   * Open a scene's drawing observation before placing or painting any layers.
   * Report once after drawing them all and dispose before the next picture.
   */
  export function beginDrawing(scene: Scene): IDrawing {
    return openDrawing(scene);
  }
  /**
   * Bind a subject's marks to the request before sampling.
   *
   * Read supplied marks only when marks or colour assignments require them.
   */
  export function prepareInspectionMarks(
    subject: IAutoMovieRenderDrawScene,
    request: IAutoMovieInspectionRequest,
    report?: IAutoMovieRenderDrawScene.MarkReporter,
  ): IAutoMovieRenderDrawScene["marks"] {
    return prepareDrawInspectionMarks(subject, request, report);
  }

  /** The capture-plan fields needed to plan one draw page call. */
  export interface IPlanCallProps {
    /** The width and height of the capture subject. */
    subject: Pick<IAutoMovieCaptureSubject, "width" | "height" | "labelFont">;
    /** The times covered by the capture plan, in seconds. */
    times: readonly Pick<IAutoMovieCaptureTime, "seconds">[];
    /** The planned raster layout of the capture cell. */
    layout: Pick<IAutoMovieCaptureLayout, "cell">;
  }

  /**
   * Admit the passes to draw beside a film, in requested order. `offered` are
   * the passes of the subject, the built-in ones when absent.
   */
  export function admitControlPasses(
    passes: readonly string[],
    offered?: readonly IAutoMovieInspectionPass[],
  ): IAutoMovieResult<
    IAutoMovieInspectionPass[],
    IAutoMovieVideoEncodingError,
    null
  > {
    return admitDrawControlPasses(passes, offered);
  }

  /**
   * Build the host draw call for one capture cell.
   *
   * A fitted view uses the full framing span. With `@follow`, fit only to the
   * cell's second.
   *
   * @param cell The capture cell's time, view and request.
   * @param plan The subject raster, plan times and cell layout.
   * @returns The draw call for the cell.
   */
  export function planCall(
    cell: Pick<IAutoMovieCaptureCell, "time" | "view" | "request">,
    plan: IPlanDrawCallPlan,
  ): IAutoMovieDrawCall {
    return planDrawCall(cell, plan);
  }

  /**
   * Plan transition layers in outgoing-to-live order.
   *
   * Return null for live-only placement. A subject without `seekShot` shows the
   * live shot alone in a transition, and its scene names the shot left out.
   *
   * @param name The subject's name, included in placement errors.
   * @param scene The subject's retained production, cut and optional seekShot.
   * @param seconds The second drawn on the playback clock.
   * @returns Transition layers, or null for a single live placement.
   */
  export function planLayers(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seekShot"> & Partial<Pick<IAutoMovieRenderDrawScene, "scene">>,
    seconds: number,
  ): ILayer[] | null {
    return planDrawLayers(name, scene, seconds);
  }

  /** A planned playback layer with the window it may be limited to. */
  export interface ILayer extends IAutoMoviePlaybackLayer {
    /** The part of the film to which the layer is limited. Absent, all of it. */
    window?: IAutoMovieFilmStack.IWindow;
  }

  /** The transition layers and placement selected for a picture. */
  export interface IPlanPicture {
    readonly filler?: IPlanDrawPictureResult["filler"];
    /** Transition layers, or null outside a transition. */
    layers: ILayer[] | null;
    /** The layer shown most, or null outside a transition. */
    shown: ILayer | null;
    /** The entry and shot placed, or null without a cut. */
    placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null;
  }

  /**
   * Choose the displayed layer and placement entry for a picture.
   *
   * Use the greater transition weight, preferring the live layer on ties.
   * Outside a transition, place the live entry and leave the shown layer null.
   *
   * @param name The subject's name, included in placement errors.
   * @param scene The subject's retained production, cut and optional seekShot.
   * @param seconds The second drawn on the playback clock.
   * @returns The transition layers, shown layer and placed entry.
   */
  export function planPicture(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seekShot"> & Partial<Pick<IAutoMovieRenderDrawScene, "scene">>,
    seconds: number,
  ): IPlanDrawPictureResult {
    return planDrawPicture(name, scene, seconds);
  }

  /** A picture and its entries' clocks for one draw of a subject. */
  export interface IPreparedPicture {
    readonly plan: IPlanDrawPictureResult;

    /**
     * Place the requested play. A shutter sample at another second, a changed
     * production or an entry outside the picture checks its own clock.
     */
    place(
      layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
      seconds: number,
    ): Promise<void>;
  }

  /**
   * Plan one output instant for all its layers, cameras and passes. Release
   * the returned picture with that draw. A refused plan throws before a seek.
   */
  export function preparePicture(
    name: string,
    scene: Parameters<typeof placeDrawLayer>[1],
    seconds: number,
  ): IPreparedPicture {
    return prepareDrawPicture(name, scene, seconds);
  }

  /** One drawn transition layer with its display slot and blend weight. */
  export interface ICompositeLayer {
    /** The planned playback layer. */
    layer: IAutoMoviePlaybackLayer;
    /** Held display slot: 1 for the live layer, 0, 2, 3 and on for the others. */
    slot: number;
    /**
     * Blend weight in (0, 1].
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    weight: number;
    /**
     * The part of the film to which the picture is limited, over the layers
     * before it. Absent, all of the film.
     */
    window?: IAutoMovieFilmStack.IWindow;
  }

  /** The layers a transition picture draws, in plan order. */
  export interface ILayerComposition {
    /** Every layer of positive weight; empty at a fade's cleared midpoint. */
    layers: readonly ICompositeLayer[];
    /** The drawn layers other than the shown one, placed before it. */
    beforeShown: readonly ICompositeLayer[];
    /** The shown layer when it has positive weight, otherwise null. */
    shown: ICompositeLayer | null;
    /**
     * The colour of a gap that shows through the layers, in a pass whose traits
     * show a gap's colour. Omitted: black, or nothing in a transparent picture.
     */
    backdrop?: IAutoMovieFilmColorLayer;
  }

  /**
   * The sources that a transition picture is mixed from in a pass: its held
   * layers and, where the pass shows it, the colour behind them. Empty for a
   * cleared picture.
   */
  export function mixedSources(
    composition: ILayerComposition,
    pass: Pick<IAutoMovieRenderPass, "traits" | "transparent">,
  ): (ICompositeLayer | IAutoMovieFilmColorLayer)[] {
    return readMixedSources(composition, pass);
  }

  /**
   * Compose positive-weight transition layers in plan order.
   *
   * Use slot 1 for live and 0, 2, 3 and on for the others. Place the shown layer last.
   * Return null outside a transition.
   */
  export function composeLayers(
    layers: readonly ILayer[] | null,
    shown: ILayer | null,
    backdrop?: IAutoMovieFilmColorLayer,
  ): AutoMovieRenderDraw.ILayerComposition | null {
    return composeDrawLayers(layers, shown, backdrop);
  }

  /**
   * Sample world-origin trails for the paths matching the drawn pose.
   * Each time uses the entry the film picture actually shows. Entry changes,
   * declared playback breaks and missing samples separate segments. An object
   * or ancestor change also starts a segment unless the producer authorizes the
   * same supported origin within that occurrence. Positions are sampled world
   * metres. Stationary segments describe only sampled positions. Each sample
   * carries its exact shot clock and its delivery-camera projection. With
   * `motionTrails`, a trail also carries every channel registered for its path,
   * and changes in what the object does or in its support split segments.
   *
   * An empty trail request takes no placements. Invalid time rejects before
   * placement. Selection first places the drawn second; sampling then
   * shares one awaited placement across paths at each planned second. The
   * caller must place the drawn second again before observing or painting it.
   * An optional current check stops obsolete work between placements and
   * discards its results.
   */
  export function samplePlayedTrails(
    name: string,
    scene: IAutoMovieRenderDrawScene<never>,
    request: IAutoMovieInspectionRequest,
    seconds: number,
    current?: () => boolean,
  ): Promise<IAutoMovieInspectionTrail[]> {
    return samplePlayedTrailsInternal(name, scene, request, seconds, current);
  }

  /**
   * Read producer-owned soft props after each placement.
   *
   * Pass the output second. After `seekShot`, the producer describes the placed
   * shot at its shot-local time.
   */
  export function bindAutoMovieDrawSceneSoftProps(
    subject: IAutoMovieRenderDrawScene,
    read: (seconds: number) => readonly IAutoMovieRenderSoftPropFrame[],
  ): IAutoMovieRenderDrawScene {
    return bindDrawnSources(subject, [{
      id: "soft-props",
      mount: (stage) => mountSoftPropSource(stage, ({ seconds }) => read(seconds)),
    }]);
  }

  /**
   * Install the draw-only function on a page: read the props the host injected,
   * and answer `describe` and `draw` for the subject they name, drawing
   * offscreen with no interface.
   *
   * The page's script calls it once with its module's `subjects`. The subject
   * is created on the first call, with one WebGL renderer on a canvas that is
   * never attached to the document, without antialiasing. A draw then:
   *
   * 1. Reads the background: over a `transparent` one every pass keeps its
   *    coverage as alpha, and the `graphics` plate is always drawn so.
   *    Before each layer is drawn the canvas is sized to
   *    the drawn raster, the call's raster or for a pass that averages samples
   *    twice each side, and cleared to alpha 0 for a transparent picture or 1
   *    otherwise;
   * 2. For a fitted view, places and inspects each framing second through
   *    `AutoMovieRenderDrawPlacement`, as the shot that second's picture shows,
   *    and frames the union of what the inspection leaves drawn, or its focus,
   *    measured once per view and selection;
   * 3. Plans the second through `AutoMovieRenderDrawFilm`: the shot it shows,
   *    `playbackShownLayer` of the layers `AutoMovieRenderDraw.planLayers`
   *    gives, and, in a pass that mixes shots, for a delivered picture or one
   *    whose request changes nothing else, a transition's layers. Every layer
   *    of positive
   *    weight but the shown one is placed on its own entry's clock, drawn and
   *    held, and a sampled film's shutter and lens samples of the shown layer
   *    are accumulated, each on that layer's own clock;
   * 4. Places the second itself through `AutoMovieRenderDrawPlacement.inspect`,
   *    which restores the previous inspection and places the shown layer on its
   *    own entry's clock, at each of the request's trail times and then at the
   *    call's second, by `seekShot` when it is a transition's outgoing shot, so
   *    marks, trails, diagnostics, the camera record and every
   *    structural pass follow the shot on screen. When the subject supplies
   *    diagnostics, the draw observes the settled scene on the requested
   *    diagnostic passes before applying the fresh inspection. Consecutive
   *    draws of the same settled stock film sample reuse that observation.
   *    Drawing uses each call's placement. The subject's `beforeDraw` runs
   *    after each placement, including transition layers and sub-frame samples,
   *    before the render mode applies;
   * 5. Draws through the camera `AutoMovieRenderInspectionCamera.resolveView`
   *    gives, mark lines at the supersampling factor's width: the `beauty`
   *    shade by `AutoMovieDrawBeauty`, whose stages give a subject's optics and
   *    shading their response; the `graphics` plate by its `plate`; every other
   *    pass straight to the canvas. A film picture inside a transition holds
   *    the shown layer too and composites the held layers by their weights
   *    through `renderFilmFrame`, toward alpha 0 over a transparent background
   *    and for the plate, then draws the witness cubes of the shown shot's
   *    diagnostics over the composite at full strength;
   * 6. Reads the picture back and assembles the result by `readDrawResultParts`.
   *
   * It reads the renderer's own canvas back in the same task. Beauty geometry
   * is multisampled in a frame of its own, while identity, depth and guide
   * passes keep one sample per texel. Without optics that frame is
   * display-encoded and copied to the canvas, so colour conversion and tone
   * mapping are the ones the interactive page applies to its canvas; with
   * optics the stage's final pass writes the canvas, so the response is the
   * film's whatever the renderer's own curve and exposure. The film camera's
   * aspect is set to the picture's, as the page sets it to its canvas. A
   * picture outside every transition is drawn exactly as a subject without a
   * sequence is, except that a shutter sample or a trail time outside the live
   * entry's span, the film's first frame included, places that entry rather
   * than another shot, its handle by `seekShot`, and that a fitted view's framing second
   * inside a transition is placed as that transition's picture shows it,
   * through `seekShot`. Without `seekShot`, such a framing second shows the live
   * shot alone, like any picture inside a transition.
   *
   * ```ts
   * import { AutoMovieRenderDraw } from "@automovie/render";
   *
   * import { subjects } from "./subjects";
   *
   * AutoMovieRenderDraw.installAutoMovieDraw(subjects);
   * ```
   */
  export function installAutoMovieDraw<Props = unknown>(
    subjects: AutoMovieRenderDrawSubjects<Props | null>,
    target?: IAutoMovieRenderDrawGlobal<Props | null>,
  ): void {
    installDraw<Props>(subjects, target);
  }

  /**
   * Whether the picture of a request mixes the shots of a transition as the
   * delivered film does. Any other picture shows the shot of the most weight
   * alone.
   *
   * @param passes The passes the subject adds.
   */
  export function blendsTransition(
    request: IAutoMovieInspectionRequest,
    passes?: readonly IAutoMovieRenderPass[],
  ): boolean {
    return blendsTransitionInternal(request, passes);
  }

  /**
   * Recognize requests for the film's own picture without inspection changes.
   *
   * Plain beauty uses the delivery frame's draw path.
   */
  export function isAutoMoviePlainBeautyRequest(
    request: IAutoMovieInspectionRequest,
  ): boolean {
    return (
      request.shade === BEAUTY_PASS.id && readRequestEffects(request) === 0
    );
  }

  /**
   * What a scene drawn only as composed refuses of a request, one finding for
   * each view that is not its own and each selection that takes something away.
   *
   * A host that mounts a scene asks before it draws, as the capture plan, the
   * preview and the draw page do. A scene without `asComposed` refuses nothing
   * here.
   *
   * @param name The subject's name, which the findings name.
   * @param scene The created subject.
   * @param request The views and the inspection asked for.
   */
  export function refuseRecomposition(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "views" | "asComposed">,
    request: Pick<IAutoMovieCapturePlanRequest, "views" | "inspection"> &
      Partial<Pick<IAutoMovieCapturePlanRequest, "sweep" | "stages">>,
  ): readonly IAutoMovieCaptureAdmissionError[] {
    return refuseSceneRecomposition(name, scene, request);
  }

  /**
   * Observe diagnostics on the original settled scene and delivery camera.
   *
   * Call after seek and before inspection. Capture and delivery may supply a
   * raster audit context. Outgoing `seekShot` samples have no film-clock `place`.
   * Refuse diagnostics whose time or frame does not match the sample. Every
   * `observe` step of the subject runs in order, and their findings are joined
   * under the first one's scope.
   *
   * @param subject Subject whose placement has completed.
   * @param seconds Film second at which the subject was placed.
   * @param mode Host that requested this observation.
   * @param auditRaster Optional offscreen renderer and sample factor for a
   *   capture or delivery.
   * @param byShot Whether the subject was placed by `seekShot`; absent or false
   *   for `seek`.
   * @param collisions Which drawn parts are tested against each other; absent
   *   as the mode has it.
   * @returns The producer's findings and coverage at the subject clock, or
   *   undefined when diagnostics are absent.
   * @throws {Error} If the producer returns another sample's time or frame.
   */
  export function observeAutoMoviePlacedInspection(
    subject: IAutoMovieRenderDrawScene,
    seconds: number,
    mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
    auditRaster?: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
    byShot: boolean = false,
    collisions?: IAutoMovieRenderDrawScene.IPlacedSample["collisions"],
  ): IAutoMovieInspectionDiagnostics | undefined {
    return observePlacedInspection(subject, seconds, mode, auditRaster, byShot, undefined, undefined, collisions);
  }

  /**
   * Whether an inspection with these effects would make one of the subject's
   * steps on its placed scene read something else.
   *
   * Restore such an inspection before placing the subject, run the steps, and
   * install it again. A subject without steps is never disturbed.
   *
   * @param subject Subject whose steps are asked.
   * @param effects The `effects` of the inspection in force.
   */
  export function disturbsPlacedSteps<TRenderer>(
    subject: Pick<
      IAutoMovieRenderDrawScene<TRenderer>,
      "inspectPlaced" | "beforeDraw" | "placedSteps"
    >,
    effects: number,
  ): boolean {
    return disturbsPlacedStepsInternal(subject, effects);
  }

  /**
   * Run the subject's drawing work on its placed scene, after its observations
   * and before any inspection or pass changes it.
   *
   * The renderer's target, viewport and scissor are put back after each step.
   *
   * @param subject Subject whose placement has completed.
   * @param renderer The renderer to draw with, or null when there is none.
   * @param seconds Film second at which the subject was placed.
   * @returns The ids of the steps left out for want of a renderer.
   */
  export function preparePlacedScene<
    TRenderer extends IAutoMovieRenderDrawScene.IStepRenderer,
  >(
    subject: Pick<
      IAutoMovieRenderDrawScene<TRenderer>,
      "inspectPlaced" | "beforeDraw" | "placedSteps"
    >,
    renderer: TRenderer | null,
    seconds: number,
  ): readonly string[] {
    return preparePlacedSceneInternal(subject, renderer, seconds);
  }

  /**
   * Place a draw subject as one layer of its film picture shows it at an output
   * second: on that layer's own entry clock, never on another entry's.
   *
   * Without a layer or a `cut` the subject is placed by `seek`, the only clock
   * it has. Otherwise, at an output second inside the entry's live span, from
   * its start to the next entry's, where `playbackEntryAt` resolves it, `seek`
   * places that entry on its own clock. At any other second, a transition's
   * outgoing tail, a shutter sample or trail time before the in-point, the
   * film's first frame included, or a trail time after the out-point,
   * `seekShot` places the layer's shot at `playbackEntryTime` of its entry,
   * with the output second for the film-clock readings. Outside the trimmed
   * span that time runs into the entry's handles, the shot's own source before
   * the trim's start or after its end, as an editor's handle frames supply a
   * shot's edge; beyond the shot's own ends the shot answers as its clips
   * clamp, holding their end states. So a frame or a trail at a hard cut shows
   * only the entry's own shot.
   *
   * A shot that the subject cannot place, without `seekShot` or as an entry that
   * its edit does not have, is replaced by what the film shows at that second.
   * The scene, when given, carries it as the fault `shot-unplaced`.
   *
   * @param name The subject's name, which a fault names.
   * @param scene The created subject.
   * @param layer The layer's entry and shot, or null for a subject placed on
   *   the film clock alone.
   * @param seconds The output second placed: the drawn one, a sample's or a
   *   trail's.
   * @returns The subject's placement promise.
   */
  export function placeAutoMovieDrawLayer(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "production" | "cut" | "seek" | "seekShot"> & Partial<Pick<IAutoMovieRenderDrawScene, "scene">>,
    layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
    seconds: number,
  ): Promise<void> {
    return placeDrawLayer(name, scene, layer, seconds);
  }

  /**
   * Select the named subject, or the only subject when no name is supplied.
   *
   * Refuse an empty set, an unknown name or an omitted ambiguous name.
   */
  export function selectAutoMovieDrawSubject(
    offered: readonly string[],
    name: string | null,
  ): string {
    return selectDrawSubject(offered, name);
  }
}
