import type {
  IAutoMovieDrawCall,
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
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/IAutoMovieRenderViewerSubjectBounds";
import { resolveInspectionCameraView } from "../camera-inspection/resolveInspectionCameraView";
import { renderWithInspectionDiagnostics } from "../diagnostic-overlays/renderWithInspectionDiagnostics";
import { drawBeautyOverlay } from "../film-compositing/drawBeautyOverlay";
import { parseInspectionView } from "../inspection-identity/parseInspectionView";
import { pickRenderInspection } from "../inspection-identity/pickRenderInspection";
import type { IDrawFilm } from "./IDrawFilm";
import type { ILoaded } from "./ILoaded";
import { SUPERSAMPLE } from "./SUPERSAMPLE";
import { configureDrawRaster } from "./configureDrawRaster";
import { createDrawFilm } from "./createDrawFilm";
import { frameDrawPlacement } from "./frameDrawPlacement";
import { inspectDrawPlacement } from "./inspectDrawPlacement";
import { isPlainBeautyRequest } from "./isPlainBeautyRequest";
import { prepareDrawFilm } from "./prepareDrawFilm";
import { readDrawPlacementMouths } from "./readDrawPlacementMouths";
import { readDrawResult } from "./readDrawResult";
import { restoreDrawPlacement } from "./restoreDrawPlacement";
import { updateInspectionTransforms } from "./updateInspectionTransforms";

/**
 * Draw one call on the loaded page, as `installDraw` states.
 */
export async function drawCall(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
): Promise<IAutoMovieDrawResult> {
  const { scene, renderer, placement, beauty, port }: ILoaded = loaded;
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
  const view: IAutoMovieInspectionView = parseInspectionView(call.view);
  const fitted: boolean =
    view.type === "named" && scene.views?.[view.name] === undefined;
  const bounds: IAutoMovieRenderViewerSubjectBounds | null =
    fitted && view.type === "named"
      ? await frameDrawPlacement(placement, call, view)
      : null;
  if (scene.camera.aspect !== call.width / call.height) {
    scene.camera.aspect = call.width / call.height;
    scene.camera.updateProjectionMatrix();
  }
  function resolveAt(
    at: number,
    resolveView: typeof resolveInspectionCameraView = loaded.resolveView,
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
  const picture: IDrawFilm = createDrawFilm({
    ...{ name: loaded.name, scene, renderer, shade, width, height },
    beauty: port,
    seconds: call.seconds,
    ...(alpha === undefined ? {} : { alpha }),
    transparent,
    film:
      (shade === "beauty" || shade === "graphics") &&
      (delivery || isPlainBeautyRequest({ ...call.request, shade: "beauty" })),
    camera: cameraAt,
    configureRaster: (): void =>
      configureRaster(scene.beforeDraw !== undefined),
    restore: (): void => restoreDrawPlacement(placement),
  });
  const composites: boolean = picture.layers !== null;
  const drawPicture: (camera: THREE.Camera) => void =
    await prepareDrawFilm(picture);

  // 4. The second itself, once the subject is ready: the shown layer, placed
  // by `seekShot` when it is a transition's outgoing shot.
  let diagnostics: IAutoMovieInspectionDiagnostics | undefined;
  let picks: IAutoMovieInspectionPick[] | undefined;
  let motionTrails: readonly IAutoMovieInspectionTrail[] | undefined;
  const handle: IAutoMovieRenderInspectionHandle = await inspectDrawPlacement(
    placement,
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
            pickRenderInspection({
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
  if (composites) drawPicture(resolved.camera);
  const diagnosticLegend: readonly IAutoMovieInspectionLegendEntry[] =
    renderWithInspectionDiagnostics({
      scene: composites ? beauty.displays.overlay : scene.scene,
      diagnostics: delivery || shade !== "beauty" ? undefined : diagnostics,
      render: (): void => {
        if (composites) drawBeautyOverlay(beauty, resolved.camera);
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
    mouths: readDrawPlacementMouths(placement),
  });
  inspection.complete();
  return result;
}
