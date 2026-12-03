import {
  AutoMovieEngineMath,
  AutoMovieEnginePlayback,
} from "@automovie/engine";
import type {
  AutoMovieGuidePass,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureTime,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawCall,
  IAutoMovieDrawDescription,
  IAutoMovieDrawResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
  IAutoMovieInspectionRequest,
  IAutoMovieInspectionTrail,
  IAutoMovieInspectionView,
  IAutoMoviePlaybackEntry,
  IAutoMoviePlaybackLayer,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";
import * as THREE from "three";

import { scaleCaptureLabels } from "../capture/internal/scaleCaptureLabels";
import { isGuidePass } from "../internal/isGuidePass";
import type { AutoMovieRenderFilmAlpha } from "../scene/AutoMovieRenderFilmAlpha";
import { AutoMovieRenderInspection } from "../scene/AutoMovieRenderInspection";
import { AutoMovieRenderInspectionCamera } from "../scene/AutoMovieRenderInspectionCamera";
import { AutoMovieRenderInspectionRequest } from "../scene/AutoMovieRenderInspectionRequest";
import { AutoMovieRenderSceneRenderMode } from "../scene/AutoMovieRenderSceneRenderMode";
import type { IAutoMovieRenderInspectionHandle } from "../scene/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderSceneSoftProps } from "../scene/IAutoMovieRenderSceneSoftProps";
import type { IAutoMovieRenderViewerSubjectBounds } from "../scene/IAutoMovieRenderViewerSubjectBounds";
import { matchInspectionPath } from "../scene/inspection/internal/matchInspectionPath";
import { renderWithInspectionDiagnostics } from "../scene/inspection/internal/renderWithInspectionDiagnostics";
import { sampleInspectionTrails } from "../scene/inspection/internal/sampleInspectionTrails";
import { buildSceneSoftProps } from "../scene/internal/buildSceneSoftProps";
import { restoreRenderModeState } from "../scene/internal/restoreRenderModeState";
import { AutoMovieRenderDrawFilm } from "./AutoMovieRenderDrawFilm";
import { AutoMovieRenderDrawGlobals } from "./AutoMovieRenderDrawGlobals";
import { AutoMovieRenderDrawPlacement } from "./AutoMovieRenderDrawPlacement";
import type { AutoMovieRenderDrawSubjects } from "./AutoMovieRenderDrawSubjects";
import type { IAutoMovieRenderDrawFunction } from "./IAutoMovieRenderDrawFunction";
import type { IAutoMovieRenderDrawGlobal } from "./IAutoMovieRenderDrawGlobal";
import type { IAutoMovieRenderDrawProps } from "./IAutoMovieRenderDrawProps";
import type { IAutoMovieRenderDrawScene } from "./IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "./IAutoMovieRenderDrawSubject";
import { AutoMovieDrawBeauty } from "./internal/AutoMovieDrawBeauty";
import { describeDrawScene } from "./internal/describeDrawScene";
import { readDrawResult } from "./internal/readDrawResult";
import { readMotionTrailSample } from "./internal/readMotionTrailSample";

/*
 * Side of the block the beauty pass is drawn at and averaged down from, so its
 * edges are antialiased by area: two, the supersampling the motion harness drew
 * its stills at.
 */
const SUPERSAMPLE = 2 as const;

const MAXIMUM_PATTERNS: number = 16;

/** Public capture and picture planning operations owned by Render's draw topic. */
export namespace AutoMovieRenderDraw {
  /**
   * Bind a subject's marks to a picture request before reading the placed
   * second. Colour assignments also need undeclared kinds for admission.
   * Without either demand, the host has no supplied marks to read.
   */
  export function prepareInspectionMarks(
    subject: IAutoMovieRenderDrawScene,
    request: IAutoMovieInspectionRequest,
  ): IAutoMovieRenderDrawScene["marks"] {
    if (request.marks.length === 0 && request.color.length === 0)
      return undefined;
    if (subject.prepareMarks === undefined)
      return subject.marks === undefined
        ? undefined
        : (seconds) => subject.marks?.(seconds) ?? [];
    return subject.prepareMarks((kind: string): boolean =>
      request.marks.some(
        (pattern: string): boolean =>
          pattern !== "" && matchInspectionPath(kind, pattern),
      ),
    );
  }

  /** The capture-plan fields needed to plan one draw page call. */
  export interface IPlanCallProps {
    /** The width and height of the capture subject. */
    subject: Pick<IAutoMovieCaptureSubject, "width" | "height">;
    /** The times covered by the capture plan, in seconds. */
    times: readonly Pick<IAutoMovieCaptureTime, "seconds">[];
    /** The planned raster layout of the capture cell. */
    layout: Pick<IAutoMovieCaptureLayout, "cell">;
  }

  /**
   * Admit the control passes drawn beside a film, preserving their requested
   * order.
   */
  export function admitControlPasses(
    passes: readonly string[],
  ): Exclude<AutoMovieGuidePass, "beauty">[] {
    const admitted: Exclude<AutoMovieGuidePass, "beauty">[] = [];
    for (const pass of passes) {
      if (!isGuidePass(pass))
        throw new Error(`Control pass "${pass}" is not a guide pass`);
      if (pass === "beauty")
        throw new Error(
          'Control pass "beauty" is the film itself; name only the guide passes drawn beside it',
        );
      if (admitted.includes(pass))
        throw new Error(`Control pass "${pass}" is named twice`);
      admitted.push(pass);
    }
    return admitted;
  }

  /**
   * Turn one planned capture cell into the call a draw page answers: the cell's
   * second, view and inspection request, subject raster, framing span, and
   * label scale. Every planned second frames a fitted view, so it keeps one
   * camera across the capture; a view with @follow frames on the cell's own
   * second. The call's pass remains the request's shade.
   *
   * @param cell The capture cell's time, view and request.
   * @param plan The subject raster, plan times and cell layout.
   * @returns The draw call for the cell.
   */
  export function planCall(
    cell: Pick<IAutoMovieCaptureCell, "time" | "view" | "request">,
    plan: IPlanDrawCallPlan,
  ): IAutoMovieDrawCall {
    const view: IAutoMovieInspectionView = AutoMovieRenderInspectionRequest.parseView(cell.view);
    return {
      seconds: cell.time.seconds,
      view: cell.view,
      request: cell.request,
      width: plan.subject.width,
      height: plan.subject.height,
      frame:
        view.type === "named" && view.follow
          ? [cell.time.seconds]
          : plan.times.map(
              (time: Pick<IAutoMovieCaptureTime, "seconds">): number =>
                time.seconds,
            ),
      scale: scaleCaptureLabels(plan.subject, plan.layout),
    };
  }

  /**
   * Return the layers a film picture composites at a second, outgoing first, or
   * null for the live placement alone. The result comes from engine
   * playbackLayersAt on the subject's sequence and cut. It is null when either
   * is absent and outside a transition, where one live layer has weight 1.
   *
   * If an outgoing layer needs placing and the subject has no seekShot, this
   * throws an error naming the subject, second, entry, transition kind and
   * missing placer.
   *
   * @param name The subject's name, included in placement errors.
   * @param scene The subject's sequence, cut and optional seekShot.
   * @param seconds The second drawn on the playback clock.
   * @returns Transition layers, or null for a single live placement.
   */
  export function planLayers(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "sequence" | "cut" | "seekShot">,
    seconds: number,
  ): IAutoMoviePlaybackLayer[] | null {
    if (scene.sequence === undefined || scene.cut === undefined) return null;
    const layers: IAutoMoviePlaybackLayer[] = AutoMovieEnginePlayback.playbackLayersAt(
      scene.sequence,
      scene.cut,
      seconds,
    );
    if (layers.length === 1 && layers[0]!.live && layers[0]!.weight === 1)
      return null;
    const outgoing: IAutoMoviePlaybackLayer | undefined = layers.find(
      (layer: IAutoMoviePlaybackLayer): boolean => !layer.live,
    );
    if (outgoing !== undefined && scene.seekShot === undefined) {
      const kind: string =
        scene.sequence.shots[outgoing.entry + 1]?.transition?.kind ??
        "transition";
      throw new Error(
        `Subject "${name}" draws a ${kind} into sequence entry ${outgoing.entry + 1} at ${seconds} s, but supplies no seekShot to place the outgoing shot "${outgoing.shot}"`,
      );
    }
    return layers;
  }

  /** The transition layers and placement selected for a picture. */
  export interface IPlanPicture {
    /** Transition layers, or null outside a transition. */
    layers: IAutoMoviePlaybackLayer[] | null;
    /** The layer shown most, or null outside a transition. */
    shown: IAutoMoviePlaybackLayer | null;
    /** The entry and shot placed, or null without a cut. */
    placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null;
  }

  /**
   * Plan a picture's layers, the layer shown most (greater weight, live on a
   * tie), and the entry used for placement. Outside a transition, the shown
   * layer is null; placement uses the live entry at the second, or null when
   * there is no cut. Draw pages, capture and Viewer use this same plan so the
   * picture and its records follow the same shot.
   *
   * Throws the missing-seekShot error from planLayers when an outgoing shot
   * cannot be placed.
   *
   * @param name The subject's name, included in placement errors.
   * @param scene The subject's sequence, cut and optional seekShot.
   * @param seconds The second drawn on the playback clock.
   * @returns The transition layers, shown layer and placed entry.
   */
  export function planPicture(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "sequence" | "cut" | "seekShot">,
    seconds: number,
  ): IPlanDrawPictureResult {
    const layers: IAutoMoviePlaybackLayer[] | null = AutoMovieRenderDraw.planLayers(
      name,
      scene,
      seconds,
    );
    const shown: IAutoMoviePlaybackLayer | null =
      layers === null ? null : AutoMovieEnginePlayback.playbackShownLayer(layers);
    return {
      layers,
      shown,
      placed:
        shown ??
        (scene.cut === undefined
          ? null
          : AutoMovieEnginePlayback.playbackEntryAt(scene.cut.entries, seconds)),
    };
  }

  /** One drawn transition layer with its display slot and blend weight. */
  export interface ICompositeLayer {
    /** The planned playback layer. */
    layer: IAutoMoviePlaybackLayer;
    /** Held display slot: 1 for the live layer, 0 for the outgoing one. */
    slot: 0 | 1;
    /** Blend weight in (0, 1]. */
    weight: number;
  }

  /** The layers a transition picture draws, in plan order. */
  export interface ILayerComposition {
    /** Every layer of positive weight; empty at a fade's cleared midpoint. */
    layers: readonly ICompositeLayer[];
    /** The drawn layers other than the shown one, placed before it. */
    beforeShown: readonly ICompositeLayer[];
    /** The shown layer when it has positive weight, otherwise null. */
    shown: ICompositeLayer | null;
  }

  /**
   * Select which planned transition layers a picture draws and holds: layers of
   * positive weight, in plan order, the live one in slot 1 and an outgoing one
   * in slot 0, with every drawn layer but the shown one placed first. Film
   * drawing and the Viewer inspector share this policy; each keeps its own
   * graphics, optics and disposal. Returns null outside a transition.
   */
  export function composeLayers(
    layers: readonly IAutoMoviePlaybackLayer[] | null,
    shown: IAutoMoviePlaybackLayer | null,
  ): AutoMovieRenderDraw.ILayerComposition | null {
    if (layers === null) return null;
    const visible: AutoMovieRenderDraw.ICompositeLayer[] = [];
    const beforeShown: AutoMovieRenderDraw.ICompositeLayer[] = [];
    let shownDrawing: AutoMovieRenderDraw.ICompositeLayer | null = null;
    for (const layer of layers) {
      if (layer.weight <= 0) continue;
      const drawing: AutoMovieRenderDraw.ICompositeLayer = {
        layer,
        slot: layer.live ? 1 : 0,
        weight: layer.weight,
      };
      visible.push(drawing);
      if (layer === shown) shownDrawing = drawing;
      else beforeShown.push(drawing);
    }
    return { layers: visible, beforeShown, shown: shownDrawing };
  }

  /**
   * Sample bounded world-origin trails for the paths matching the drawn pose.
   * Each time uses the entry the film picture actually shows. Entry changes,
   * declared playback breaks and missing samples separate segments. An object
   * or ancestor change also starts a segment unless the producer authorizes the
   * same supported origin within that occurrence. Positions are sampled world
   * metres. Stationary segments describe only sampled positions. With
   * `inspectMotionTrail`, each sample can also carry the source route, exact
   * shot clock, placed forward, delivery-camera projection and selected support
   * observation. Changes in route or support identity split segments.
   *
   * An empty trail request takes no placements. Invalid time or more than 16
   * patterns rejects before placement, and more than 64 selected paths rejects
   * before sampling. Selection first places the drawn second; sampling then
   * shares one awaited placement across paths at each planned second. The
   * caller must place the drawn second again before observing or painting it.
   * An optional current check stops obsolete work between placements and
   * discards its results.
   */
  export async function samplePlayedTrails(
    name: string,
    scene: IAutoMovieRenderDrawScene<never>,
    request: IAutoMovieInspectionRequest,
    seconds: number,
    current?: () => boolean,
  ): Promise<IAutoMovieInspectionTrail[]> {
    if (request.trail.length === 0 || current?.() === false) return [];
    if (request.trail.length > MAXIMUM_PATTERNS)
      throw new Error(
        "A trail can request at most " + MAXIMUM_PATTERNS + " path patterns",
      );
    const times: number[] = AutoMovieRenderInspection.planTrailTimes({
      request,
      seconds,
      durationSeconds: scene.durationSeconds,
    });
    const producer = scene.inspectMotionTrail;
    const {
      cut,
      sequence,
      trailDiscontinuities,
    }: IAutoMovieRenderDrawScene<never> = scene;
    const interrupted =
      cut === undefined ||
      sequence === undefined ||
      trailDiscontinuities === undefined ||
      trailDiscontinuities.length === 0
        ? undefined
        : (before: number, after: number): boolean => {
            const relation =
              AutoMovieEnginePlayback.classifyAutoMoviePlaybackBoundary({
                sequence,
                timeline: cut,
                before,
                after,
                discontinuities: trailDiscontinuities,
              });
            return (
              relation.success &&
              (relation.boundary === "discontinuity" ||
                relation.boundary === "cut")
            );
          };
    let time: IAutoMovieInspectionDiagnostics.ITime;
    let entryIndex: number | null = null;
    async function seek(at: number): Promise<number | null> {
      const plan = AutoMovieRenderDraw.planPicture(name, scene, at);
      await AutoMovieRenderDraw.placeAutoMovieDrawLayer(name, scene, plan.placed, at);
      entryIndex = plan.placed?.entry ?? null;
      if (producer !== undefined) {
        const entry: IAutoMoviePlaybackEntry | undefined =
          entryIndex === null ? undefined : scene.cut?.entries[entryIndex];
        const index: number = Math.round(at * scene.fps);
        time = {
          filmTime: at,
          ...(index >= 0 && index / scene.fps === at && at < scene.durationSeconds
            ? { outputFrame: index }
            : {}),
          ...(entry === undefined
            ? {}
            : {
                shot: {
                  path: entry.shot,
                  time: AutoMovieEnginePlayback.playbackEntryTime(entry, at),
                },
              }),
        };
        const aspect: number = scene.width / scene.height;
        if (scene.camera.aspect !== aspect) {
          scene.camera.aspect = aspect;
          scene.camera.updateProjectionMatrix();
        }
        scene.camera.updateWorldMatrix(true, false);
      }
      return entryIndex;
    }
    await seek(seconds);
    if (current?.() === false) return [];
    return sampleInspectionTrails({
      scene: scene.scene,
      patterns: request.trail,
      times,
      seek,
      ...(interrupted === undefined ? {} : { interrupted }),
      ...(producer === undefined
        ? {}
        : {
            inspect: (path, object, origin) => {
              const query = { time, entry: entryIndex, path, object };
              return readMotionTrailSample(
                scene,
                query,
                origin,
                producer.read(query),
              );
            },
          }),
      ...(current === undefined ? {} : { current }),
    });
  }

  /**
   * Route soft prop surfaces from a producer into the draw subject's scene. The
   * producer is read right after the subject has placed its other objects, by
   * `seek`, `place` or `seekShot`, with the output second, and describes that
   * placement, as every reader of a draw subject does: after `seekShot`, the
   * placed shot at its own shot-local time.
   */
  export function bindAutoMovieDrawSceneSoftProps(
    subject: IAutoMovieRenderDrawScene,
    read: (seconds: number) => readonly IAutoMovieRenderSoftPropFrame[],
  ): IAutoMovieRenderDrawScene {
    const props: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(subject.scene);
    let closed: boolean = false;
    return {
      ...subject,
      seek: async (seconds: number): Promise<void> => {
        if (closed) throw new Error("The soft prop draw subject is closed.");
        await subject.seek(seconds);
        if (closed) throw new Error("The soft prop draw subject is closed.");
        props.update(read(seconds));
      },
      ...(subject.place === undefined
        ? {}
        : {
            place: (seconds: number): void => {
              if (closed)
                throw new Error("The soft prop draw subject is closed.");
              subject.place!(seconds);
              props.update(read(seconds));
            },
          }),

      // A shot placement reads the producer right after it, with the output
      // second, so the producer describes the shot just placed.
      ...(subject.seekShot === undefined
        ? {}
        : {
            seekShot: async (
              shot: string,
              time: number,
              seconds: number,
            ): Promise<void> => {
              if (closed)
                throw new Error("The soft prop draw subject is closed.");
              await subject.seekShot!(shot, time, seconds);
              if (closed)
                throw new Error("The soft prop draw subject is closed.");
              props.update(read(seconds));
            },
          }),
      dispose: AutoMovieRenderSceneRenderMode.restoreOnce((): void => {
        closed = true;
        restoreRenderModeState([
          props.dispose,
          (): void => subject.dispose(),
        ]);
      }),
    };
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
   *    diagnostic passes before applying the fresh inspection. Drawing uses
   *    that placement. The subject's `beforeDraw` runs after each placement,
   *    including transition layers and sub-frame samples, before the render
   *    mode applies;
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
        const name: string = AutoMovieRenderDraw.selectAutoMovieDrawSubject(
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
          placement: new AutoMovieRenderDrawPlacement(name, scene, renderer),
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
        (await load()).placement.speak(track);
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
   * Whether an inspection request asks for the film picture alone: the `beauty`
   * shade with no part selection, hiding, marks, trail, colouring, labels,
   * section or x-ray.
   *
   * Such a capture shows what the delivered frame shows, so the draw host gives
   * it a sampled film's shutter and lens samples as it does a delivery draw.
   */
  export function isAutoMoviePlainBeautyRequest(
    request: IAutoMovieInspectionRequest,
  ): boolean {
    return (
      request.shade === "beauty" &&
      request.parts.length === 0 &&
      request.hide.length === 0 &&
      request.marks.length === 0 &&
      request.trail.length === 0 &&
      request.color.length === 0 &&
      request.label.length === 0 &&
      request.section === null &&
      request.underlay === null &&
      !request.xray
    );
  }

  /**
   * Read production diagnostics once from a settled scene and its delivery
   * camera.
   *
   * Call after the outer seek is ready, before inspection changes the scene.
   * The subject's raster determines the delivery projection regardless of the
   * review view. The offscreen capture and delivery hosts supply the actual
   * raster audit context; the Viewer never does.
   *
   * The sample offers the subject's synchronous `place` only when the placement
   * was its film-clock `seek`. A transition's outgoing shot placed by
   * `seekShot` lies on a clock `place` cannot reach, so its sample offers none,
   * and a check that would place other seconds and the drawn one again leaves
   * the shot as placed instead of putting the live entry there.
   *
   * @param subject Subject whose placement has completed.
   * @param seconds Film second at which the subject was placed.
   * @param mode Host that requested this observation.
   * @param auditRaster Optional offscreen renderer and sample factor for a
   *   capture or delivery.
   * @param byShot Whether the subject was placed by `seekShot`; absent or false
   *   for `seek`.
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
  ): IAutoMovieInspectionDiagnostics | undefined {
    if (subject.inspectPlaced === undefined) return undefined;
    const { scene, camera, width, height, fps, durationSeconds } = subject;
    updateInspectionTransforms(subject);

    const index: number = Math.round(seconds * fps);
    const outputFrame: number | undefined =
      index >= 0 && index / fps === seconds && seconds < durationSeconds
        ? index
        : undefined;
    const time: IAutoMovieInspectionDiagnostics.ITime = {
      filmTime: seconds,
      ...(outputFrame === undefined ? {} : { outputFrame }),
    };
    const packet: IAutoMovieInspectionDiagnostics = subject.inspectPlaced({
      time,
      scene,
      camera,
      width,
      height,
      mode,
      ...(subject.place === undefined || byShot
        ? {}
        : {
            place: (at: number): void => {
              subject.place!(at);
              scene.updateMatrixWorld();
              camera.updateWorldMatrix(true, false);
            },
          }),
      ...(mode === "viewer" || auditRaster === undefined ? {} : { auditRaster }),
    });
    if (
      packet.time.filmTime !== time.filmTime ||
      (packet.time.outputFrame !== undefined &&
        packet.time.outputFrame !== outputFrame)
    )
      throw new Error(
        `Inspection diagnostics do not match the placed sample at ${seconds} s.`,
      );
    return outputFrame === undefined
      ? packet
      : { ...packet, time: { ...packet.time, outputFrame } };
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
   * A subject without `seekShot`, which only a transition requires and whose
   * transitions `AutoMovieRenderDraw.planLayers` refuses, has no clock but
   * `seek`: a second outside the entry's live span is held at the nearest
   * second the entry is live at, its in-point or the last representable second
   * before the next entry's start, so a cut's first frame shows nothing of the
   * previous shot and only its shutter trail is shorter.
   *
   * @param name The subject's name, which an error names.
   * @param scene The created subject.
   * @param layer The layer's entry and shot, or null for a subject placed on
   *   the film clock alone.
   * @param seconds The output second placed: the drawn one, a sample's or a
   *   trail's.
   * @returns The subject's placement promise.
   */
  export async function placeAutoMovieDrawLayer(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "cut" | "seek" | "seekShot">,
    layer: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null,
    seconds: number,
  ): Promise<void> {
    const entries: readonly IAutoMoviePlaybackEntry[] | undefined =
      scene.cut?.entries;
    if (layer === null || entries === undefined) return scene.seek(seconds);
    const entry: IAutoMoviePlaybackEntry | undefined = entries[layer.entry];
    if (entry === undefined)
      throw new Error(
        `Subject "${name}" has no sequence entry ${layer.entry} to place the shot "${layer.shot}" as`,
      );
    if (
      seconds >= entry.start &&
      AutoMovieEnginePlayback.playbackEntryAt(entries, seconds).entry === layer.entry
    )
      return scene.seek(seconds);
    if (scene.seekShot !== undefined)
      return scene.seekShot(
        layer.shot,
        AutoMovieEnginePlayback.playbackEntryTime(entry, seconds),
        seconds,
      );

    // The live span ends where the next entry starts; the last entry's never.
    const next: number =
      entries[layer.entry + 1]?.start ?? Number.POSITIVE_INFINITY;
    return scene.seek(
      seconds < entry.start ? entry.start : Math.max(entry.start, below(next)),
    );
  }

  /**
   * Choose the subject a draw page creates from the names its module offers:
   * the named one, or with no name the only one.
   *
   * It throws, listing every offered name: for a name the module does not
   * offer, for no name when the module offers several, and for a module that
   * offers none.
   */
  export function selectAutoMovieDrawSubject(
    offered: readonly string[],
    name: string | null,
  ): string {
    const listed: string = offered.join(", ") || "none";
    if (offered.length === 0)
      throw new Error("The draw page's subject module offers no subject");
    if (name === null) {
      if (offered.length !== 1)
        throw new Error(
          `The draw page offers several subjects, so one must be named: ${listed}`,
        );
      return offered[0]!;
    }
    if (!offered.includes(name))
      throw new Error(
        `The draw page offers no subject "${name}"; it offers ${listed}`,
      );
    return name;
  }
}

interface IPlanDrawCallPlan {
  subject: Pick<IAutoMovieCaptureSubject, "width" | "height">;
  times: readonly Pick<IAutoMovieCaptureTime, "seconds">[];
  layout: Pick<IAutoMovieCaptureLayout, "cell">;
}

interface IPlanDrawPictureResult {
  /*
   * The layers a film picture composites, outgoing first, or null.
   */
  layers: IAutoMoviePlaybackLayer[] | null;

  /*
   * One of `layers`, the shot the picture shows most of, or null.
   */
  shown: IAutoMoviePlaybackLayer | null;

  /*
   * The entry and shot the picture is placed as, or null without a `cut`.
   */
  placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null;
}

/*
 * The created subject and the page's renderer.
 */
interface ILoaded {
  /*
   * The subject's name.
   */
  name: string;

  /*
   * The created subject.
   */
  scene: IAutoMovieRenderDrawScene;

  /*
   * The renderer, on a canvas never attached to the document.
   */
  renderer: THREE.WebGLRenderer;

  /*
   * The subject's placement, inspection and dialogue mouths.
   */
  placement: AutoMovieRenderDrawPlacement;

  /*
   * The beauty pass's stages and a transition's held layers; they allocate
   * nothing for a subject that never asks for them.
   */
  beauty: AutoMovieDrawBeauty;

  /* The shown picture, including its picks and camera record. */
  resolveView: typeof AutoMovieRenderInspectionCamera.resolveView;

  /* Preparation draws a held transition layer or shutter samples. */
  resolvePreparedView: typeof AutoMovieRenderInspectionCamera.resolveView;
}

/*
 * Draw one call on the loaded page, as `installDraw` states.
 */
async function drawCall(
  loaded: ILoaded,
  call: IAutoMovieDrawCall,
): Promise<IAutoMovieDrawResult> {
  const { scene, renderer, placement, beauty }: ILoaded = loaded;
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
  function configureRaster(): void {
    renderer.setClearAlpha(transparent ? 0 : 1);
    renderer.setSize(width, height, false);
  }

  // 2. A fitted view's framing over the call's seconds.
  const view: IAutoMovieInspectionView = AutoMovieRenderInspectionRequest.parseView(call.view);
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
      (delivery || AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest({ ...call.request, shade: "beauty" })),
    camera: cameraAt,
    configureRaster,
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
    (): void => {
      if (call.omitInspectionDiagnostics !== true)
        diagnostics = AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
          scene,
          call.seconds,
          delivery ? "delivery" : "capture",
          { renderer, factor: SUPERSAMPLE },
          picture.byShot,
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
  );

  // 5. Draw through the resolved camera at the drawn raster. Only the beauty
  // shade and the graphics plate have a camera response; the other structural
  // passes never ask for optics. A composited transition takes the witness
  // cubes over its composite, at full strength.
  const resolved: ReturnType<typeof resolveAt> = resolveAt(call.seconds);
  configureRaster();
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
  return readDrawResult({
    ...{ renderer, call, width, height, factor, handle, diagnosticLegend },
    scene: scene.scene,
    resolved,
    shade,
    diagnostics,
    picks,
    motionTrails,
    mouths: placement.mouths(),
  });
}

/** Set the delivery projection and make the placed transforms current. */
function updateInspectionTransforms(subject: IAutoMovieRenderDrawScene): void {
  const { scene, camera, width, height } = subject;
  const aspect: number = width / height;
  if (camera.aspect !== aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  scene.updateMatrixWorld();
  camera.updateWorldMatrix(true, false);
}

/*
 * The largest double below a positive finite `value`, the last second before
 * it; `value` itself for zero. The last entry's infinite next start, which no
 * second reaches, reads the largest finite second.
 */
function below(value: number): number {
  if (value <= 0) return value;
  if (value === Infinity) return Number.MAX_VALUE;
  return AutoMovieEngineMath.adjacentFloat64(value, false);
}
