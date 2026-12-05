import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawCall,
  IAutoMovieDrawDescription,
  IAutoMovieDrawResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionTrail,
  IAutoMovieInspectionView,
} from "@automovie/interface";
import * as THREE from "three";
import type { AutoMovieRenderFilmAlpha } from "../../scene/AutoMovieRenderFilmAlpha";
import { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";
import { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import { AutoMovieRenderInspectionRequest } from "../../scene/AutoMovieRenderInspectionRequest";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/IAutoMovieRenderViewerSubjectBounds";
import { renderWithInspectionDiagnostics } from "../diagnostic-overlays/renderWithInspectionDiagnostics";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import { AutoMovieRenderDrawGlobals } from "../../draw/AutoMovieRenderDrawGlobals";
import { AutoMovieRenderDrawPlacement } from "../../draw/AutoMovieRenderDrawPlacement";
import type { AutoMovieRenderDrawSubjects } from "../../draw/AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawFunction } from "../../draw/IAutoMovieRenderDrawFunction";
import type { IAutoMovieRenderDrawGlobal } from "../../draw/IAutoMovieRenderDrawGlobal";
import type { IAutoMovieRenderDrawProps } from "../../draw/IAutoMovieRenderDrawProps";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import { AutoMovieDrawBeauty } from "../film-compositing/AutoMovieDrawBeauty";
import { configureDrawRaster } from "./configureDrawRaster";
import { createDrawInspection } from "./createDrawInspection";
import { describeDrawScene } from "./describeDrawScene";
import { readDrawResult } from "./readDrawResult";
import { updateInspectionTransforms } from "./updateInspectionTransforms";
import { selectAutoMovieDrawSubject } from "./selectAutoMovieDrawSubject";
import { isAutoMoviePlainBeautyRequest } from "./isAutoMoviePlainBeautyRequest";

/**
 * Install the draw-only function on a page: read the props the host injected,
 * and answer `describe` and `draw` for the subject they name, drawing
 * offscreen with no interface.
 *
 * The page's script calls it once with its module's `subjects`. The subject
 * is created on the first call, with one WebGL renderer on a canvas that is
 * never attached to the document, without antialiasing. A draw then:
 *
 * 1. Admits the background: `transparent` only for `beauty`; the `graphics`
 *    plate is always drawn over a transparent background, so its alpha is the
 *    graphics' coverage. Before each layer is drawn the canvas is sized to
 *    the drawn raster, the call's raster or for the `beauty` shade twice each
 *    side, and cleared to alpha 0 for a transparent picture or 1 otherwise;
 * 2. For a fitted view, places and inspects each framing second through
 *    `AutoMovieRenderDrawPlacement`, as the shot that second's picture shows,
 *    and frames the union of what the inspection leaves drawn, or its focus,
 *    measured once per view and selection;
 * 3. Plans the second through `AutoMovieRenderDrawFilm`: the shot it shows,
 *    `playbackShownLayer` of the layers `AutoMovieRenderDraw.planLayers`
 *    gives, and, for the film picture, a delivered or plain `beauty` picture
 *    or `graphics` plate, a transition's layers. Every layer of positive
 *    weight but the shown one is placed on its own entry's clock, drawn and
 *    held, and a sampled film's shutter and lens samples of the shown layer
 *    are accumulated, each on that layer's own clock;
 * 4. Places the second itself through `AutoMovieRenderDrawPlacement.inspect`,
 *    which restores the previous inspection and places the shown layer on its
 *    own entry's clock, at each of the request's trail times and then at the
 *    call's second, by `seekShot` when it is a transition's outgoing shot, so
 *    marks, trails, diagnostics, mouths, the camera record and every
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
 * 6. Reads the picture back and assembles the result by `readDrawResult`.
 *
 * It reads the renderer's own canvas back in the same task. Without optics
 * the scene is drawn straight to the canvas, so colour conversion and tone
 * mapping are the ones the interactive page applies to its canvas; with
 * optics the stage's final pass writes the canvas, so the response is the
 * film's whatever the renderer's own curve and exposure. The film camera's
 * aspect is set to the picture's, as the page sets it to its canvas. A
 * picture outside every transition is drawn exactly as a subject without a
 * sequence is, except that a shutter sample or a trail time outside the live
 * entry's span, the film's first frame included, places that entry rather
 * than another shot, its handle by `seekShot` or without `seekShot` its
 * nearest live second by `seek`, and that a fitted view's framing second
 * inside a transition is placed as that transition's picture shows it,
 * through `seekShot`. Without `seekShot`, such a framing second is refused
 * like any picture inside a transition, which refuses the fitted view's every
 * cell.
 *
 * `speak` hands a subject with `speak` the film's dialogue mouths; each
 * result's `mouths` are what the subject read for the drawn second.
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
  target: IAutoMovieRenderDrawGlobal<Props | null> = globalThis,
): void {
  // The host injects the props its own subjects take, by the page contract.
  const injected: IAutoMovieRenderDrawProps<Props | null> = target[
    AutoMovieRenderDrawGlobals.props
  ] ?? {
    subject: null,
    props: null,
  };
  // Publish one preparation promise when the first call needs a scene.
  let loading: Promise<ILoaded> | undefined;
  function load(): Promise<ILoaded> {
    return (loading ??= Promise.resolve().then(async (): Promise<ILoaded> => {
      const offered: Readonly<Record<string, IAutoMovieRenderDrawSubject>> =
        subjects(injected.props);
      const name: string = selectAutoMovieDrawSubject(
        Object.keys(offered),
        injected.subject,
      );
      const scene: IAutoMovieRenderDrawScene = await offered[name]!.create();
      const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
        antialias: false,
        // The drawing buffer carries alpha for transparent output.
        alpha: true,
        preserveDrawingBuffer: false,
      });
      renderer.setPixelRatio(1);
      return {
        name,
        scene,
        renderer,
        rasterSize: new THREE.Vector2(),
        placement: new AutoMovieRenderDrawPlacement(name, scene, renderer),
        inspection: createDrawInspection(),
        beauty: new AutoMovieDrawBeauty(renderer),
        resolveView: AutoMovieRenderInspectionCamera.createViewResolver(),
        resolvePreparedView:
          AutoMovieRenderInspectionCamera.createViewResolver(),
      };
    }));
  }

  const draw: IAutoMovieRenderDrawFunction = {
    describe: async (): Promise<IAutoMovieDrawDescription> => {
      const loaded: ILoaded = await load();
      const context: WebGLRenderingContext | WebGL2RenderingContext =
        loaded.renderer.getContext();
      const debug: WEBGL_debug_renderer_info | null = context.getExtension(
        "WEBGL_debug_renderer_info",
      );
      return {
        subject: describeDrawScene(loaded.name, loaded.scene),
        renderer: String(
          context.getParameter(
            debug === null ? context.RENDERER : debug.UNMASKED_RENDERER_WEBGL,
          ),
        ),
      };
    },
    speak: async (track: IAutoMovieDialogueMouthTrack): Promise<void> => {
      const loaded: ILoaded = await load();
      loaded.inspection.clear();
      loaded.placement.speak(track);
    },
    draw: async (call: IAutoMovieDrawCall): Promise<IAutoMovieDrawResult> =>
      drawCall(await load(), call),
  };
  target[AutoMovieRenderDrawGlobals.draw] = draw;

  // Leaving the page releases what it holds.
  target.addEventListener?.(
    "pagehide",
    (): void => {
      void loading
        ?.catch((): undefined => undefined)
        .then((loaded: ILoaded | undefined): void => {
          if (loaded === undefined) return;

          loaded.resolveView = AutoMovieRenderInspectionCamera.resolveView;
          loaded.resolvePreparedView =
            AutoMovieRenderInspectionCamera.resolveView;
          restoreRenderModeState([
            (): void => loaded.placement.restore(),
            (): void => loaded.scene.dispose(),
            (): void => loaded.beauty.dispose(),
            // The renderer owns the scene's transmission targets.
            (): void => loaded.renderer.dispose(),
          ]);
        });
    },
    { once: true },
  );
}

/**
 * Side of the block the beauty pass is drawn at and averaged down from, so its
 * edges are antialiased by area: two, the supersampling the motion harness drew
 * its stills at.
 */
const SUPERSAMPLE = 2 as const;

/**
 * The created subject and the page's renderer.
 */
interface ILoaded {
  /**
   * The subject's name.
   */
  name: string;

  /**
   * The created subject.
   */
  scene: IAutoMovieRenderDrawScene;

  /**
   * The renderer, on a canvas never attached to the document.
   */
  renderer: THREE.WebGLRenderer;

  /** Logical renderer size read before each raster configuration. */
  rasterSize: THREE.Vector2;

  /**
   * The subject's placement, inspection and dialogue mouths.
   */
  placement: AutoMovieRenderDrawPlacement;

  /** Stock inspection reuse for consecutive draws on this page. */
  inspection: ReturnType<typeof createDrawInspection>;

  /**
   * The beauty pass's stages and a transition's held layers; they allocate
   * nothing for a subject that never asks for them.
   */
  beauty: AutoMovieDrawBeauty;

  /** The shown picture, including its picks and camera record. */
  resolveView: typeof AutoMovieRenderInspectionCamera.resolveView;

  /** Preparation draws a held transition layer or shutter samples. */
  resolvePreparedView: typeof AutoMovieRenderInspectionCamera.resolveView;
}

/**
 * Draw one call on the loaded page, as `installDraw` states.
 */
async function drawCall(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
): Promise<IAutoMovieDrawResult> {
  const { scene, renderer, placement, beauty }: ILoaded = loaded;
  const inspection = loaded.inspection.begin();
  const shade: IAutoMovieDrawCall["request"]["shade"] = call.request.shade;

  // 1. The background, admitted before anything is placed or drawn. A
  // transparent picture clears to alpha 0, and its beauty renders leave the
  // backdrop undrawn; an opaque picture clears opaque, as the page always did.
  if (call.background === "transparent" && shade !== "beauty")
    throw new Error(
      `A transparent background is drawn only in the beauty pass, not ${shade}`,
    );
  const transparent: boolean =
    call.background === "transparent" || shade === "graphics";
  const alpha: AutoMovieRenderFilmAlpha | undefined =
    call.background === "transparent" ? "transparent" : undefined;

  // The supersampled surface keeps marks at the requested output-pixel width.
  const factor: number = shade === "beauty" ? SUPERSAMPLE : 1;
  const width: number = call.width * factor;
  const height: number = call.height * factor;
  function configureRaster(hookCanReadCanvas: boolean): void {
    configureDrawRaster(
      renderer,
      width,
      height,
      loaded.rasterSize,
      transparent ? 0 : 1,
      hookCanReadCanvas ||
        scene.scene.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender,
    );
  }

  // 2. A fitted view's framing over the call's seconds.
  const view: IAutoMovieInspectionView = AutoMovieRenderInspectionRequest.parseView(
    call.view,
  );
  const fitted: boolean =
    view.type === "named" && scene.views?.[view.name] === undefined;
  const bounds: IAutoMovieRenderViewerSubjectBounds | null =
    fitted && view.type === "named" ? await placement.frame(call, view) : null;
  if (scene.camera.aspect !== call.width / call.height) {
    scene.camera.aspect = call.width / call.height;
    scene.camera.updateProjectionMatrix();
  }
  function resolveAt(
    at: number,
    resolveView: typeof AutoMovieRenderInspectionCamera.resolveView =
      loaded.resolveView,
  ): AutoMovieRenderInspectionCamera.IResolveViewResult {
    return resolveView({
      view,
      text: call.view,
      bounds,
      camera: scene.camera,
      ...(scene.views === undefined ? {} : { views: scene.views }),
      seconds: at,
      width: call.width,
      height: call.height,
    });
  }
  function cameraAt(at: number): THREE.Camera {
    return resolveAt(at, loaded.resolvePreparedView).camera;
  }

  // 3. The picture's plan: the shot it shows and, for the film picture, every
  // other layer of its transition placed, drawn and held, and the shown
  // layer's samples accumulated, before the shown layer is placed.
  const delivery: boolean = call.inspectionDiagnostics === "delivery";
  const picture: AutoMovieRenderDrawFilm = new AutoMovieRenderDrawFilm({
    ...{ name: loaded.name, scene, renderer, beauty, shade, width, height },
    seconds: call.seconds,
    ...(alpha === undefined ? {} : { alpha }),
    transparent,
    film:
      (shade === "beauty" || shade === "graphics") &&
      (delivery || isAutoMoviePlainBeautyRequest({ ...call.request, shade: "beauty" })),
    camera: cameraAt,
    configureRaster: (): void =>
      configureRaster(scene.beforeDraw !== undefined),
    restore: (): void => placement.restore(),
  });
  const drawPicture: (camera: THREE.Camera) => void = await picture.prepare();

  // 4. The second itself, once the subject is ready: the shown layer, placed
  // by `seekShot` when it is a transition's outgoing shot.
  let diagnostics: IAutoMovieInspectionDiagnostics | undefined;
  let picks: IAutoMovieInspectionPick[] | undefined;
  let motionTrails: readonly IAutoMovieInspectionTrail[] | undefined;
  const handle: IAutoMovieRenderInspectionHandle = await placement.inspect(
    { ...call.request, stroke: call.request.stroke * factor },
    call.seconds,
    (placed, clearMouths): void => {
      if (call.omitInspectionDiagnostics !== true)
        diagnostics = inspection.observe(
          scene,
          call.seconds,
          delivery ? "delivery" : "capture",
          { renderer, factor: SUPERSAMPLE },
          picture.byShot,
          placed,
          clearMouths,
        );
      else if (scene.inspectPlaced !== undefined)
        updateInspectionTransforms(scene);
      scene.beforeDraw?.(renderer, call.seconds);
      // Picks read the delivered surfaces, before the inspection swaps
      // materials or layers, through the camera the picture is drawn with.
      if (call.request.pick.length !== 0) {
        const camera: THREE.Camera = resolveAt(call.seconds).camera;
        picks = call.request.pick.map(
          (point: IAutoMovieInspectionPickPoint): IAutoMovieInspectionPick =>
            AutoMovieRenderInspection.pick({
              scene: scene.scene,
              camera,
              point,
            }),
        );
      }
    },
    (trails): void => {
      const sourceTrails = trails.filter((trail) => trail.motion !== undefined);
      if (sourceTrails.length !== 0) motionTrails = sourceTrails;
    },
    picture.placed,
  );

  // 5. Draw through the resolved camera at the drawn raster. Only the beauty
  // shade and the graphics plate have a camera response; the other structural
  // passes never ask for optics. A composited transition takes the witness
  // cubes over its composite, at full strength.
  const resolved: ReturnType<typeof resolveAt> = resolveAt(call.seconds);
  configureRaster(false);
  handle.resize(width, height);
  if (picture.composites) drawPicture(resolved.camera);
  const diagnosticLegend: readonly IAutoMovieInspectionLegendEntry[] =
    renderWithInspectionDiagnostics({
      scene: picture.composites ? beauty.overlay : scene.scene,
      diagnostics: delivery || shade !== "beauty" ? undefined : diagnostics,
      render: (): void => {
        if (picture.composites) beauty.over(resolved.camera);
        else if (shade === "beauty" || shade === "graphics")
          drawPicture(resolved.camera);
        else renderer.render(scene.scene, resolved.camera);
      },
      width,
      height,
      stroke: call.request.stroke * factor,
    });

  // 6. Read back before the task ends, then the labels at the output raster.
  const result: IAutoMovieDrawResult = readDrawResult({
    ...{ renderer, call, width, height, factor, handle, diagnosticLegend },
    scene: scene.scene,
    resolved,
    shade,
    diagnostics,
    picks,
    motionTrails,
    mouths: placement.mouths(),
  });
  inspection.complete();
  return result;
}
