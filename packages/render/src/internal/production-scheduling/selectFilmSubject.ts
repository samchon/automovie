import {
  AutoMovieEngineEditorial,
  AutoMovieEnginePhysicalGeometry,
} from "@automovie/engine";
import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMixFilmSound,
  IAutoMoviePlaybackEvent,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { bindDrawSceneSoftProps } from "../draw-session/bindDrawSceneSoftProps";
import { stockDrawInspectors } from "../draw-session/stockDrawInspectors";
import { inspectFilmProduction } from "../production-admission/inspectFilmProduction";
import { prepareMarkFilmProduction } from "../production-admission/prepareMarkFilmProduction";
import { projectMotionDiagnostics } from "../production-admission/projectMotionDiagnostics";
import { bindFilmShotEffects } from "./bindFilmShotEffects";
import { clampProductionSeconds } from "./clampProductionSeconds";
import { lowerFilmEventSound } from "./lowerFilmEventSound";
import { refuseFilmMount } from "./refuseFilmMount";
import { traceFilmPath } from "./traceFilmPath";

/**
 * Wrap a named film for playback, capture and delivery through the same draw
 * subject. Each mount owns a fresh scene. Placement and film readers share
 * the film's closed time interval, and shot placement keeps the original
 * shot-local second. Declared shot effects and water are drawn after every
 * placement, and declared event sound is lowered onto the film's frames. When
 * supplied, `readVerdicts` reads a mounted human performance once across
 * capture and delivery samples.
 */
export function selectFilmSubject<VerdictSource>(
  name: string,
  film: IAutoMovieRenderFilm<VerdictSource>,
  readVerdicts?: (
    source: VerdictSource,
  ) => IAutoMovieRenderFilmProduction.IVerdicts,
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const geometry: Awaited<
        ReturnType<typeof AutoMovieEnginePhysicalGeometry.prepare>
      > = await AutoMovieEnginePhysicalGeometry.prepare();
      const production: IAutoMovieRenderFilmProduction<VerdictSource> =
        await film.create();
      const playback: IAutoMovieRenderFilmProduction<VerdictSource>["playback"] =
        production.playback;
      let playedCues: IAutoMoviePlaybackEvent[] | undefined;
      if (playback?.shots !== undefined) {
        try {
          playedCues = AutoMovieEngineEditorial.sequenceEventTimeline(
            playback.sequence,
            [...playback.shots],
          );
        } catch (error) {
          refuseFilmMount(
            production,
            error,
            "Played cue projection and film disposal both failed",
          );
        }
      }
      // One reader per mount: a capture or delivery run reads the whole
      // performance once, and the viewer never asks.
      const readPerformance: (() => VerdictSource) | undefined =
        production.humanPerformance?.bind(production);
      let packet: IAutoMovieRenderFilmProduction.IVerdicts | undefined;
      const verdicts:
        | (() => IAutoMovieRenderFilmProduction.IVerdicts)
        | undefined =
        readPerformance === undefined || readVerdicts === undefined
          ? undefined
          : (): IAutoMovieRenderFilmProduction.IVerdicts =>
              (packet ??= readVerdicts(readPerformance()));
      let motionFindings: ReturnType<typeof projectMotionDiagnostics> | undefined;
      const motionDiagnostics: ReturnType<typeof projectMotionDiagnostics> | undefined =
        verdicts === undefined
          ? undefined
          : (
              filmTime: number,
              window?: IAutoMovieInspectionDiagnostics.IInterval,
              exact?: boolean,
            ): ReturnType<ReturnType<typeof projectMotionDiagnostics>> =>
              (motionFindings ??= projectMotionDiagnostics(
                verdicts().motionDiagnostics,
                film.fps,
                film.durationSeconds,
              ))(filmTime, window, exact);
      function clamp(seconds: number): number {
        return clampProductionSeconds(seconds, film.durationSeconds);
      }
      // Each optional member is read once, so a closure calls the member its
      // presence test saw.
      const eventSound: IAutoMovieRenderFilmProduction<VerdictSource>["eventSound"] =
        production.eventSound;
      const speak: IAutoMovieRenderFilmProduction<VerdictSource>["speak"] =
        production.speak?.bind(production);
      const optics: IAutoMovieRenderFilmProduction<VerdictSource>["optics"] =
        production.optics?.bind(production);
      const shading: IAutoMovieRenderFilmProduction<VerdictSource>["shading"] =
        production.shading?.bind(production);
      const beforeDraw: IAutoMovieRenderFilmProduction<VerdictSource>["beforeDraw"] =
        production.beforeDraw?.bind(production);
      const seekShot: IAutoMovieRenderFilmProduction<VerdictSource>["seekShot"] =
        production.seekShot?.bind(production);
      const prepareMarks = prepareMarkFilmProduction(production);
      const inspectPlaced = (
        sample: IAutoMovieRenderDrawScene.IPlacedSample,
      ): IAutoMovieInspectionDiagnostics =>
        inspectFilmProduction({
          name,
          production,
          geometry,
          fps: film.fps,
          ...(verdicts === undefined ? {} : { verdicts }),
          ...(motionDiagnostics === undefined ? {} : { motionDiagnostics }),
          sample,
        });
      const subject: IAutoMovieRenderDrawScene = {
        scene: production.scene,
        camera: production.camera,
        durationSeconds: film.durationSeconds,
        fps: film.fps,
        width: film.width ?? 1280,
        ...(production.delivery === undefined
          ? {}
          : { delivery: production.delivery }),
        ...(production.sound === undefined ? {} : { sound: production.sound }),
        ...(eventSound === undefined
          ? {}
          : {
              soundEvents: (): IAutoMovieMixFilmSound.IEvents =>
                lowerFilmEventSound(
                  name,
                  film,
                  eventSound,
                  playback?.timeline.entries,
                ),
            }),
        ...(speak === undefined ? {} : { speak }),
        ...(playback === undefined
          ? {}
          : {
              cut: playback.timeline,
              sequence: playback.sequence,
              ...(playback.discontinuities === undefined
                ? {}
                : { trailDiscontinuities: playback.discontinuities }),
            }),
        ...(playedCues === undefined ? {} : { playedCues }),
        // Every film reads its trails through the source, so a selected trail
        // keeps its exact clocks and projection for retained comparison even
        // without path walks.
        inspectMotionTrail: traceFilmPath(production.pathWalks ?? []),
        height: film.height ?? 720,
        markKinds: [
          ...(production.markKinds ?? []),
          ...(production.performance === undefined
            ? []
            : ["joint", "bone", "contact"]),
          ...(production.performance?.maximumArrowLength === undefined
            ? []
            : ["contact/clamped"]),
          ...(production.performance?.supports === undefined
            ? []
            : ["support/allocated", "support/shortfall"]),
        ],
        ...(production.views === undefined ? {} : { views: production.views }),
        ...(optics === undefined
          ? {}
          : {
              optics: (seconds: number): IAutoMovieFilmOptics =>
                optics(clamp(seconds)),
            }),
        ...(shading === undefined
          ? {}
          : {
              shading: (seconds: number): IAutoMovieFilmShading =>
                shading(clamp(seconds)),
            }),
        ...(beforeDraw === undefined
          ? {}
          : {
              beforeDraw: (
                renderer: THREE.WebGLRenderer,
                seconds: number,
              ): void => beforeDraw(renderer, clamp(seconds)),
            }),
        inspectPlaced,
        marks: (seconds) => prepareMarks(() => true)(seconds),
        prepareMarks,
        seek: async (seconds: number): Promise<void> =>
          production.seek(clamp(seconds)),
        place: (seconds: number): void => production.seek(clamp(seconds)),
        ...(seekShot === undefined
          ? {}
          : {
              seekShot: async (
                shot: string,
                time: number,
                seconds: number,
              ): Promise<void> => seekShot(shot, time, clamp(seconds)),
            }),
        dispose: (): void => production.dispose(),
      };
      const softPropsAt: IAutoMovieRenderFilmProduction<VerdictSource>["softPropsAt"] =
        production.softPropsAt?.bind(production);
      const soft: IAutoMovieRenderDrawScene =
        softPropsAt === undefined
          ? subject
          : bindDrawSceneSoftProps(
              subject,
              (seconds: number): readonly IAutoMovieRenderSoftPropFrame[] =>
                softPropsAt(clamp(seconds)),
            );
      const mounted: IAutoMovieRenderDrawScene =
        production.shotEffects === undefined
          ? soft
          : bindFilmShotEffects(
              soft,
              production.shotEffects,
              playback?.timeline.entries,
              clamp,
            );
      // Only the stock observer with its automatic layers and checks may
      // serve a second draw from the same settled placement.
      if (
        production.inspectPlaced === undefined &&
        production.inspectionLayers === undefined &&
        production.inspectionChecks === undefined
      )
        stockDrawInspectors.set(mounted, inspectPlaced);
      return mounted;
    },
  };
}
