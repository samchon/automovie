import type {
  AutoMovieGuidePass,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureTime,
  IAutoMovieDrawCall,
  IAutoMovieInspectionRequest,
  IAutoMoviePlaybackLayer,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "./IAutoMovieRenderDrawScene";
import type { IPlanDrawCallPlan } from "../internal/draw-session/IPlanDrawCallPlan";
import type { IPlanDrawPictureResult } from "../internal/draw-session/IPlanDrawPictureResult";
import { prepareDrawInspectionMarks } from "../internal/draw-session/prepareDrawInspectionMarks";
import { admitDrawControlPasses } from "../internal/draw-session/admitDrawControlPasses";
import { planDrawCall } from "../internal/draw-session/planDrawCall";
import { planDrawLayers } from "../internal/draw-session/planDrawLayers";
import { planDrawPicture } from "../internal/draw-session/planDrawPicture";
import { composeDrawLayers } from "../internal/draw-session/composeDrawLayers";
import { samplePlayedTrails as samplePlayedTrailsInternal } from "../internal/draw-session/samplePlayedTrails";
import { bindAutoMovieDrawSceneSoftProps as bindAutoMovieDrawSceneSoftPropsInternal } from "../internal/draw-session/bindAutoMovieDrawSceneSoftProps";
import { installAutoMovieDraw as installAutoMovieDrawInternal } from "../internal/draw-session/installAutoMovieDraw";
import { isAutoMoviePlainBeautyRequest as isAutoMoviePlainBeautyRequestInternal } from "../internal/draw-session/isAutoMoviePlainBeautyRequest";
import { observeAutoMoviePlacedInspection as observeAutoMoviePlacedInspectionInternal } from "../internal/draw-session/observeAutoMoviePlacedInspection";
import { placeAutoMovieDrawLayer as placeAutoMovieDrawLayerInternal } from "../internal/draw-session/placeAutoMovieDrawLayer";
import { selectAutoMovieDrawSubject as selectAutoMovieDrawSubjectInternal } from "../internal/draw-session/selectAutoMovieDrawSubject";

/** Public capture and picture planning operations owned by Render's draw topic. */
export namespace AutoMovieRenderDraw {
  /**
   * Bind a subject's marks to the request before sampling.
   *
   * Read supplied marks only when marks or colour assignments require them.
   */
  export function prepareInspectionMarks(
    subject: IAutoMovieRenderDrawScene,
    request: IAutoMovieInspectionRequest,
  ): IAutoMovieRenderDrawScene["marks"] {
    return prepareDrawInspectionMarks(subject, request);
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

  /** Admit control passes in requested order. */
  export function admitControlPasses(
    passes: readonly string[],
  ): Exclude<AutoMovieGuidePass, "beauty">[] {
    return admitDrawControlPasses(passes);
  }

  /**
   * Build the host draw call for one capture cell.
   *
   * A fitted view uses the full framing span. With `@follow`, fit only to the
   * cell's second.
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
   * Return null for live-only placement. Refuse a transition that needs an
   * outgoing placement if the subject has no `seekShot`.
   */
  export function planLayers(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "sequence" | "cut" | "seekShot">,
    seconds: number,
  ): IAutoMoviePlaybackLayer[] | null {
    return planDrawLayers(name, scene, seconds);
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
   * Choose the displayed layer and placement entry for a picture.
   *
   * Use the greater transition weight, preferring the live layer on ties.
   * Outside a transition, place the live entry and leave the shown layer null.
   */
  export function planPicture(
    name: string,
    scene: Pick<IAutoMovieRenderDrawScene, "sequence" | "cut" | "seekShot">,
    seconds: number,
  ): IPlanDrawPictureResult {
    return planDrawPicture(name, scene, seconds);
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
   * Compose positive-weight transition layers in plan order.
   *
   * Use slot 0 for the outgoing layer and 1 for live. Place the shown layer last.
   * Return null outside a transition.
   */
  export function composeLayers(
    layers: readonly IAutoMoviePlaybackLayer[] | null,
    shown: IAutoMoviePlaybackLayer | null,
  ): AutoMovieRenderDraw.ILayerComposition | null {
    return composeDrawLayers(layers, shown);
  }

  /**
   * Sample world-origin trails on the shown entry's clock.
   *
   * Start a segment on entry changes, playback breaks, missing samples or
   * changed identities that the producer cannot verify as the same origin.
   * Read all paths after one placement per sample. Restore the drawn second
   * before observing or painting it.
   *
   * Refuse invalid times, over 16 patterns or over 64 selected paths. An
   * obsolete request stops between placements and discards its results.
   */
  export const samplePlayedTrails: typeof samplePlayedTrailsInternal = samplePlayedTrailsInternal;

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
    return bindAutoMovieDrawSceneSoftPropsInternal(subject, read);
  }

  /**
   * Install the subject's offscreen `describe` and `draw` entry point.
   *
   * Call once with the module's subjects. A transparent background is valid for
   * beauty, and graphics always outputs its alpha coverage.
   *
   * Use each transition layer's own entry clock for placement and sub-frame
   * sampling. Refuse transitions requiring an unavailable `seekShot`. Draw and
   * read back in the same task. Report diagnostics and mouth readings for the
   * shown shot.
   */
  export const installAutoMovieDraw: typeof installAutoMovieDrawInternal = installAutoMovieDrawInternal;

  /**
   * Recognize beauty requests without inspection changes.
   *
   * Plain beauty uses the delivery frame's draw path.
   */
  export function isAutoMoviePlainBeautyRequest(
    request: IAutoMovieInspectionRequest,
  ): boolean {
    return isAutoMoviePlainBeautyRequestInternal(request);
  }

  /**
   * Observe diagnostics on the original settled scene and delivery camera.
   *
   * Call after seek and before inspection. Capture and delivery may supply a
   * raster audit context. Outgoing `seekShot` samples have no film-clock `place`.
   * Refuse diagnostics whose time or frame does not match the sample.
   */
  export const observeAutoMoviePlacedInspection: typeof observeAutoMoviePlacedInspectionInternal = observeAutoMoviePlacedInspectionInternal;

  /**
   * Place a layer on its own sequence entry clock.
   *
   * Use `seek` in the live span and `seekShot` for handles and outgoing tails.
   * Outside the live span, a subject without `seekShot` holds its nearest live
   * second.
   */
  export const placeAutoMovieDrawLayer: typeof placeAutoMovieDrawLayerInternal = placeAutoMovieDrawLayerInternal;

  /**
   * Select the named subject, or the only subject when no name is supplied.
   *
   * Refuse an empty set, an unknown name or an omitted ambiguous name.
   */
  export function selectAutoMovieDrawSubject(
    offered: readonly string[],
    name: string | null,
  ): string {
    return selectAutoMovieDrawSubjectInternal(offered, name);
  }
}
