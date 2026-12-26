import type {
  IAutoMovieConstraintError,
  IAutoMovieDrawCall,
  IAutoMovieDrawnFilmCameras,
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionTrail,
  IAutoMovieInspectionView,
  IAutoMovieTrackedPoint,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { AutoMovieRenderFilmAlpha } from "../../scene/lighting/AutoMovieRenderFilmAlpha";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { fitCameraAspect } from "../camera-inspection/fitCameraAspect";
import { observedProjection } from "../camera-inspection/observedProjection";
import { resolveInspectionCameraView } from "../camera-inspection/resolveInspectionCameraView";
import { appendInspectionMarkFindings } from "../diagnostic-overlays/appendInspectionMarkFindings";
import { renderWithInspectionDiagnostics } from "../diagnostic-overlays/renderWithInspectionDiagnostics";
import { trackSurfacePoints } from "../diagnostic-overlays/trackSurfacePoints";
import { openDrawing } from "../draw-faults/openDrawing";
import { drawBeautyOverlay } from "../film-compositing/drawBeautyOverlay";
import { renderWithoutBackdrop } from "../film-compositing/renderWithoutBackdrop";
import { withFrozenSceneMatrices } from "../film-compositing/withFrozenSceneMatrices";
import { parseInspectionView } from "../inspection-identity/parseInspectionView";
import { readRequestEffects } from "../inspection-identity/readRequestEffects";
import type { IPictureBudget } from "../render-budget/IPictureBudget";
import { openPictureBudget } from "../render-budget/openPictureBudget";
import { readPassTraits } from "../render-passes/readPassTraits";
import { settleRequestPass } from "../render-passes/settleRequestPass";
import type { IDrawFilm } from "./IDrawFilm";
import type { IFramePicks } from "./IFramePicks";
import type { ILoaded } from "./ILoaded";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import type { ISubmittedDrawCall } from "./ISubmittedDrawCall";
import { SUPERSAMPLE } from "./SUPERSAMPLE";
import { configureDrawRaster } from "./configureDrawRaster";
import { createDrawFilm } from "./createDrawFilm";
import { frameDrawPlacement } from "./frameDrawPlacement";
import { inspectDrawPlacement } from "./inspectDrawPlacement";
import { prepareDrawPicture } from "./prepareDrawPicture";
import { prepareDrawFilm } from "./prepareDrawFilm";
import { preparePlacedScene } from "./preparePlacedScene";
import { readDrawResultParts } from "./readDrawResultParts";
import { readDrawnFilmCameras } from "./readDrawnFilmCameras";
import { readFramePicks } from "./readFramePicks";
import { readPlacedSteps } from "./readPlacedSteps";
import { refuseSceneRecomposition } from "./refuseSceneRecomposition";
import { restoreDrawPlacement } from "./restoreDrawPlacement";
import { updateInspectionTransforms } from "./updateInspectionTransforms";

/**
 * Place, inspect and draw one call on the loaded page and queue its readback,
 * resolving once the readback is queued. The submitted call's bytes and
 * metadata arrive through `parts`, into an output buffer taken from
 * `loaded.packedBuffers`. The page's scene and inspection belong to this call
 * until it resolves. A view or a selection that a scene drawn only as composed
 * does not allow rejects before anything is placed.
 */
export async function submitDrawCall(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
  deep?: "srgb" | "pq" | "hlg",
): Promise<ISubmittedDrawCall> {
  // The page is the last place before a picture, whatever host asked for it.
  const refused: ReturnType<typeof refuseSceneRecomposition> =
    refuseSceneRecomposition(loaded.name, loaded.scene, {
      views: [call.view],
      inspection: call.request,
    });
  if (refused.length !== 0)
    throw new Error(refused.map(({ reason }): string => reason).join("\n"));
  const drawing: ReturnType<typeof openDrawing> = openDrawing(loaded.scene.scene);
  try {
    return await submit(loaded, call, drawing, deep);
  } finally {
    drawing.dispose();
  }
}

/** Place and draw inside a single output's observation, up to its readback. */
async function submit(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
  drawing: ReturnType<typeof openDrawing>,
  deep?: "srgb" | "pq" | "hlg",
): Promise<ISubmittedDrawCall> {
  const { scene, renderer, placement, beauty, port }: ILoaded = loaded;
  const inspection = loaded.inspection.begin();
  const steps: readonly IAutoMovieRenderDrawScene.IPlacedStep[] =
    readPlacedSteps(scene);
  const { pass, values }: ReturnType<typeof settleRequestPass> =
    settleRequestPass(call.request, scene.passes);
  const traits: IAutoMovieRenderPass.ISettledTraits = readPassTraits(pass);

  // 1. The background. A pass may be transparent by itself.
  const transparent: boolean =
    call.background === "transparent" || pass.transparent === true;
  const alpha: AutoMovieRenderFilmAlpha | undefined =
    call.background === "transparent" && pass.transparent !== true
      ? "transparent"
      : undefined;

  // The supersampled surface keeps marks at the requested output-pixel width.
  const beautyScale: number = call.supersample ?? SUPERSAMPLE;
  const factor: number = traits.samples ? beautyScale : 1;
  const width: number = call.width * factor;
  const height: number = call.height * factor;
  const side: number = renderer.capabilities.maxTextureSize;
  if (factor < 1 || factor % 1 !== 0 || Math.max(width, height) > side)
    throw new RangeError(
      `${factor} samples per side of a ${call.width}x${call.height} picture need a ${width}x${height} target; samples are a whole number and the device draws up to ${side} pixels a side`,
    );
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
    view.type === "named" &&
    (view.from === "viewpoint" || scene.views?.[view.name] === undefined);
  let viewFindings: readonly IAutoMovieConstraintError[] = [];
  const bounds: IAutoMovieRenderViewerSubjectBounds | null =
    fitted && view.type === "named"
      ? await frameDrawPlacement(placement, call, view, (findings): void => {
          viewFindings = findings;
        })
      : null;
  fitCameraAspect(scene.camera, call.width / call.height);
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

  // 3. The picture's plan.
  const delivery: boolean = call.inspectionDiagnostics === "delivery";
  const recordsCameras: boolean = delivery && traits.samples;
  const held: (
    | IAutoMovieInspectionCamera.IProjectionIdentity
    | undefined
  )[] = [];
  function drawSurface(camera: THREE.Camera): void {
    const shadeDraw: AutoMovieRenderInspection.IPreparedShadeDraw =
      (loaded.shadeDraw ??= AutoMovieRenderInspection.prepareShadeDraw());
    // A pass writes alpha 1 where it draws, so over a clear to alpha 0 its
    // alpha is the coverage.
    renderWithoutBackdrop(scene.scene, alpha, (): void =>
      shadeDraw.draw({
        renderer,
        webgl: true,
        scene: scene.scene,
        camera,
        shade: pass.id,
        settings: call.request.settings[pass.id],
        passes: scene.passes,
        width,
        height,
      }),
    );
  }
  const filmMode: boolean =
    traits.layers === "blend" &&
    (delivery || readRequestEffects(call.request) === 0);
  const prepared: ReturnType<typeof prepareDrawPicture> =
    prepareDrawPicture(loaded.name, scene, call.seconds);
  const willComposite: boolean = filmMode && prepared.plan.layers !== null;
  const useDeepTarget: boolean =
    deep !== undefined &&
    loaded.downsampler !== undefined &&
    !willComposite &&
    prepared.plan.filler === undefined;
  const picture: IDrawFilm = createDrawFilm({
    ...{ name: loaded.name, scene, renderer, pass, values, width, height },
    surface: drawSurface,
    ...{ supersample: factor },
    beauty: port,
    seconds: call.seconds,
    ...(alpha === undefined ? {} : { alpha }),
    transparent,
    film: filmMode,
    camera: cameraAt,
    ...(recordsCameras
      ? {
          held: (camera: THREE.Camera): void => {
            held.push(observedProjection(camera, call));
          },
        }
      : {}),
    configureRaster: (): void =>
      configureRaster(
        steps.some(({ phase }): boolean => phase === "prepare"),
      ),
    restore: (): void => restoreDrawPlacement(placement),
    ...(useDeepTarget ? { deep: true } : {}),
    ...(useDeepTarget && (deep === "pq" || deep === "hlg") ? { uncut: true } : {}),
  }, prepared);
  const composites: boolean = picture.layers !== null;
  // Only stated limits have a picture measured.
  const budget: IPictureBudget | undefined =
    scene.costLimits === undefined || call.omitInspectionDiagnostics === true
      ? undefined
      : openPictureBudget({
          renderer,
          scene: scene.scene,
          context: renderer.getContext() as WebGL2RenderingContext,
          limits: scene.costLimits,
          ...(loaded.allocations === undefined
            ? {}
            : { allocations: loaded.allocations }),
        });
  const drawPicture: (camera: THREE.Camera) => void =
    budget === undefined
      ? await prepareDrawFilm(picture)
      : await budget.prepare(
          (): ReturnType<typeof prepareDrawFilm> => prepareDrawFilm(picture),
        );

  // 4. Place and inspect the drawn second.
  let diagnostics: IAutoMovieInspectionDiagnostics | undefined;
  let frame: IFramePicks | undefined;
  let tracked: readonly IAutoMovieTrackedPoint[] | undefined;
  let motionTrails: readonly IAutoMovieInspectionTrail[] | undefined;
  const markFindings: IAutoMovieRenderDrawScene.MarkFinding[] = [];
  const handle: IAutoMovieRenderInspectionHandle = await inspectDrawPlacement(
    placement,
    { ...call.request, stroke: call.request.stroke * factor },
    call.seconds,
    (placed, forget): void => {
      if (call.omitInspectionDiagnostics !== true)
        diagnostics = inspection.observe(
          scene,
          call.seconds,
          delivery ? "delivery" : "capture",
          { renderer, factor: beautyScale },
          picture.byShot,
          placed,
          forget,
          call.witnessWindow,
          call.request.collisions,
        );
      else if (steps.some(({ phase }): boolean => phase === "observe"))
        updateInspectionTransforms(scene);
      preparePlacedScene(scene, renderer, call.seconds);
      if (call.request.pick.length !== 0) {
        const camera: THREE.Camera = resolveAt(call.seconds).camera;
        frame = readFramePicks(
          scene.scene,
          camera,
          call.request.pick,
          delivery || call.omitInspectionDiagnostics === true || diagnostics?.model !== undefined
            ? undefined
            : (diagnostics?.scope ?? placement.name),
          scene.pickDescribers,
        );
      }
      if (call.track !== undefined)
        tracked = trackSurfacePoints(
          scene.scene,
          resolveAt(call.seconds).camera,
          call.width,
          call.height,
          call.track,
        );
    },
    (trails): void => {
      const sourceTrails = trails.filter((trail) => trail.samples !== undefined);
      if (sourceTrails.length !== 0) motionTrails = sourceTrails;
    },
    picture.placed,
    (findings, projected): void => {
      markFindings.push(...findings);
      if (projected) markFindings.push(projected);
    },
    picture.filler !== undefined,
    prepared.place,
  );
  diagnostics = appendInspectionMarkFindings(
    diagnostics, placement.name, { filmTime: call.seconds },
    [...viewFindings, ...markFindings],
  );

  // 5. Draw through the resolved camera at the drawn raster.
  const resolved: ReturnType<typeof resolveAt> = resolveAt(call.seconds);
  configureRaster(false);
  handle.resize(width, height);
  let deepTarget: THREE.WebGLRenderTarget | undefined;
  if (useDeepTarget && loaded.downsampler !== undefined) {
    if (
      loaded.downsampler.deepTarget === undefined ||
      loaded.downsampler.deepWidth !== width ||
      loaded.downsampler.deepHeight !== height
    ) {
      loaded.downsampler.deepTarget?.dispose();
      loaded.downsampler.deepTarget = new THREE.WebGLRenderTarget(
        width,
        height,
        {
          format: THREE.RGBAFormat,
          type: THREE.HalfFloatType,
          minFilter: THREE.NearestFilter,
          magFilter: THREE.NearestFilter,
          depthBuffer: true,
          stencilBuffer: false,
          generateMipmaps: false,
          colorSpace: THREE.NoColorSpace,
        },
      );
      loaded.downsampler.deepWidth = width;
      loaded.downsampler.deepHeight = height;
    }
    deepTarget = loaded.downsampler.deepTarget;
  }
  function drawShown(): readonly IAutoMovieInspectionLegendEntry[] {
    if (composites) drawPicture(resolved.camera);
    return renderWithInspectionDiagnostics({
      scene: composites ? beauty.displays.overlay : scene.scene,
      diagnostics:
        delivery || (!traits.overlay && call.drawInspectionDiagnostics !== true)
          ? undefined
          : diagnostics,
      render: (): void => {
        if (picture.filler) drawPicture(resolved.camera);
        else if (composites) drawBeautyOverlay(beauty, resolved.camera);
        else
          withFrozenSceneMatrices(scene.scene, (): void =>
            drawPicture(resolved.camera),
          );
      },
      width,
      height,
      stroke: call.request.stroke * factor,
    });
  }
  let diagnosticLegend: readonly IAutoMovieInspectionLegendEntry[];
  let parts: Promise<IReadDrawResultParts>;
  try {
    if (deepTarget !== undefined) {
      renderer.setRenderTarget(deepTarget);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
    }
    diagnosticLegend =
      budget === undefined ? drawShown() : budget.draw(drawShown);
    if (call.omitInspectionDiagnostics !== true)
      diagnostics = drawing.report(diagnostics, placement.name, { filmTime: call.seconds });

    // 6. Queue the readback before the task ends; the metadata reads the scene
    // now, while the transfer completes after the next call may have begun.
    const filmCameras: IAutoMovieDrawnFilmCameras | undefined =
      recordsCameras && !picture.filler
        ? readDrawnFilmCameras(
            picture,
            call.seconds,
            resolved.record.projectionIdentity,
            held,
          )
        : undefined;
    const packedBuffer: Uint8Array | undefined = loaded.packedBuffers.pop();
    parts = readDrawResultParts({
      ...{ renderer, call, width, height, factor, handle, diagnosticLegend },
      scene: scene.scene,
      resolved,
      pass,
      diagnostics,
      picks: frame?.picks,
      tracked,
      ...(frame?.instanceInspection === undefined ? {} : { instanceInspection: frame.instanceInspection }),
      motionTrails,
      voices: delivery && !picture.filler ? scene.voices?.() : undefined,
      filmCameras,
      ...(deep === undefined ? {} : { deep }),
      ...(deepTarget === undefined ? {} : { halfFloatBound: true }),
      ...(loaded.readBuffer === undefined
        ? {}
        : { readBuffer: loaded.readBuffer }),
      ...(loaded.deepReadBuffer === undefined
        ? {}
        : { deepReadBuffer: loaded.deepReadBuffer }),
      ...(packedBuffer === undefined ? {} : { packedBuffer }),
      ...(loaded.downsampler === undefined
        ? {}
        : { downsampler: loaded.downsampler }),
    }).then(async (read: IReadDrawResultParts): Promise<IReadDrawResultParts> => {
      if (read.readBuffer !== undefined) loaded.readBuffer = read.readBuffer;
      if (read.deepReadBuffer !== undefined)
        loaded.deepReadBuffer = read.deepReadBuffer;
      if (budget === undefined) return read;
      return {
        ...read,
        metadata: {
          ...read.metadata,
          diagnostics: await budget.judge(
            read.metadata.diagnostics,
            placement.name,
            { filmTime: call.seconds },
          ),
        },
      };
    });
  } finally {
    if (deepTarget !== undefined) renderer.setRenderTarget(null);
  }
  inspection.complete();
  return { parts };
}
