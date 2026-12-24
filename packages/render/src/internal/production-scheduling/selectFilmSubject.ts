import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieMixFilmSound,
  IAutoMoviePlaybackEvent,
  IAutoMovieProductionReader,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { readSceneDeliveryCrop } from "../camera-inspection/readSceneDeliveryCrop";
import { prepareFilmCloth } from "../cloth-detail/prepareFilmCloth";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { bindDrawSceneSoftProps } from "../draw-session/bindDrawSceneSoftProps";
import { stockDrawInspectors } from "../draw-session/stockDrawInspectors";
import type { IFilmProductionCollisionCache } from "../production-admission/IFilmProductionCollisionCache";
import { createFilmProductionCollisionCache } from "../production-admission/createFilmProductionCollisionCache";
import { inspectFilmProduction } from "../production-admission/inspectFilmProduction";
import { listPerformanceMarks } from "../production-admission/listPerformanceMarks";
import { prepareDiagnosticFrame } from "../production-admission/prepareDiagnosticFrame";
import { prepareMarkFilmProduction } from "../production-admission/prepareMarkFilmProduction";
import { preparePerformanceInspection } from "../production-admission/preparePerformanceInspection";
import { prepareStagingReports } from "../production-admission/prepareStagingReports";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import { projectMotionDiagnostics } from "../production-admission/projectMotionDiagnostics";
import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";
import type { IClothFrames } from "../soft-surface/IClothFrames";
import type { IFilmBodies } from "./IFilmBodies";
import { bindFilmShotEffects } from "./bindFilmShotEffects";
import { clampProductionSeconds } from "./clampProductionSeconds";
import { describeFilmEvent } from "./describeFilmEvent";
import { lowerFilmEventSound } from "./lowerFilmEventSound";
import { playedCue } from "./playedCue";
import { prepareFilmBodies } from "./prepareFilmBodies";
import { productionTimeline } from "./productionTimeline";
import { readFilmRaster } from "./readFilmRaster";
import { refuseFilmMount } from "./refuseFilmMount";

/**
 * Wrap a named film for playback, capture and delivery through the same draw
 * subject. Each mount owns a fresh scene. Placement and film readers share
 * the film's closed time interval, and shot placement keeps the original
 * shot-local second. Declared shot effects and water are drawn after every
 * placement, the bodies of a staged play are written onto their models, and
 * declared event sound is lowered onto the film's frames. When
 * supplied, `readVerdicts` reads a mounted human performance once across
 * capture and delivery samples.
 */
export function selectFilmSubject<VerdictSource>(
  name: string,
  film: IAutoMovieRenderFilm<VerdictSource>,
  readVerdicts?: (
    source: VerdictSource,
  ) => IAutoMovieRenderFilmProduction.IVerdicts,
  readPreparedMotion?: (
    source: VerdictSource,
  ) => IAutoMovieRenderFilmProduction.IVerdicts["motionDiagnostics"],
  readEvents: (film: IAutoMovieCompilerFilm, reader: IAutoMovieProductionReader) =>
    ReturnType<IAutoMovieCompilerFilm["events"]> = (film, reader) => film.events(
      reader,
    ),
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const geometry: Awaited<
        ReturnType<typeof AutoMoviePhysicsPhysicalGeometry.prepare>
      > = await AutoMoviePhysicsPhysicalGeometry.prepare();
      const production: IAutoMovieRenderFilmProduction<VerdictSource> =
        await film.create();
      let playback: IAutoMovieRenderFilmProduction<VerdictSource>["playback"];
      let reader: IAutoMovieProductionReader | undefined;
      try {
        playback = production.playback;
        reader = playback?.production;
      } catch (error) {
        refuseFilmMount(production, error, "Played cue projection and film disposal both failed");
      }
      const eventSound = production.eventSound;
      // The film is drawn without what these lack, and its scene says so.
      if (eventSound !== undefined && reader === undefined)
        setDrawFault(production.scene, {
          code: "event-sound-missing",
          message: "The film has no sound of its events, because it supplies no playback, which says when they happen.",
        });
      const { garments } = production;
      if (garments !== undefined && reader === undefined)
        setDrawFault(production.scene, {
          code: "garment-undrawn",
          message: "The garments of the film are not drawn, because it supplies no playback, whose camera chooses their levels.",
        });
      let playedCues: IAutoMoviePlaybackEvent[] | undefined;
      let events: readonly IAutoMovieRenderDrawScene.IEvent[] | undefined =
        production.events;
      let playbackDiagnostics: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> | undefined;
      let timeline: ReturnType<typeof productionTimeline> | undefined;
      let bodies: IFilmBodies | undefined;
      if (reader !== undefined) {
        const compiler: AutoMovieCompiler = new AutoMovieCompiler();
        try {
          timeline = productionTimeline(reader.layout);
          bodies = prepareFilmBodies(reader, playback?.bodies);
          const cues: ReturnType<typeof compiler.film.events> = readEvents(compiler.film, reader);
          if (cues.value) {
            events = [...(events ?? []), ...cues.value.map(describeFilmEvent)];
            playedCues = [];
            for (const event of cues.value) {
              const cue: IAutoMoviePlaybackEvent | null = playedCue(event, reader);
              if (cue !== null) playedCues.push(cue);
            }
          }
          playbackDiagnostics = projectInspectionResult("playback-cue-admission", cues);
        } catch (error) {
          refuseFilmMount(
            production,
            error,
            "Played cue projection and film disposal both failed",
          );
        } finally {
          compiler.close();
        }
      }
      const readPerformance: (() => VerdictSource) | undefined =
        production.humanPerformance?.bind(production);
      if (readPerformance !== undefined && readVerdicts === undefined)
        setDrawFault(production.scene, {
          code: "performance-unread",
          message: `The performance of the film "${name}" is drawn and not judged. Pass a reader of its verdicts, such as AutoMovieMotionHumanVerdictInspection.read, to AutoMovieRenderFilm.subject or subjects.`,
        });
      // Retain one source per mount, even if a host reads both review packets.
      let mountedPerformance: { source: VerdictSource } | undefined;
      function source(read: () => VerdictSource): VerdictSource {
        return (mountedPerformance ??= { source: read() }).source;
      }
      let packet: IAutoMovieRenderFilmProduction.IVerdicts | undefined;
      const verdicts:
        | (() => IAutoMovieRenderFilmProduction.IVerdicts)
        | undefined =
        readPerformance === undefined || readVerdicts === undefined
          ? undefined
          : (): IAutoMovieRenderFilmProduction.IVerdicts =>
              (packet ??= readVerdicts(source(readPerformance)));
      let projectFrame: ((second: number) => number) | undefined;
      function diagnosticFrame(second: number): number {
        projectFrame ??= prepareDiagnosticFrame(film.fps, film.durationSeconds);
        return projectFrame(second);
      }
      let previewFindings: ReturnType<typeof projectMotionDiagnostics> | undefined;
      const previewMotion: ReturnType<typeof projectMotionDiagnostics> | undefined =
        readPerformance === undefined || readPreparedMotion === undefined
          ? undefined
          : (
            filmTime: number,
          ): ReturnType<ReturnType<typeof projectMotionDiagnostics>> =>
              (previewFindings ??= projectMotionDiagnostics(
                readPreparedMotion(source(readPerformance)),
                film.fps,
                film.durationSeconds,
                diagnosticFrame,
              ))(filmTime);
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
                diagnosticFrame,
              ))(filmTime, window, exact);
      const inspection = production.inspectionPerformance;
      let prepared: ReturnType<typeof preparePerformanceInspection> | undefined;
      function inspectPerformance(): ReturnType<typeof preparePerformanceInspection> | undefined {
        if (inspection === undefined) return undefined;
        prepared ??= preparePerformanceInspection(inspection, reader, diagnosticFrame);
        return prepared;
      }
      let missed: ReturnType<typeof prepareStagingReports> | undefined;
      const stagingDiagnostics: ReturnType<typeof prepareStagingReports> | undefined =
        reader === undefined
          ? undefined
          : (filmTime, window, exact): ReturnType<ReturnType<typeof prepareStagingReports>> =>
              (missed ??= prepareStagingReports(reader, diagnosticFrame))(filmTime, window, exact);
      function clamp(seconds: number): number {
        return clampProductionSeconds(seconds, film.durationSeconds);
      }
      // Each optional member is read once, so a closure calls the member its
      // presence test saw.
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
      const prepareMarks: ReturnType<typeof prepareMarkFilmProduction> =
        prepareMarkFilmProduction(production);
      let allMarks: IAutoMovieRenderDrawScene["marks"];
      const collisions: IFilmProductionCollisionCache =
        createFilmProductionCollisionCache();
      const inspectPlaced = (
        sample: IAutoMovieRenderDrawScene.IPlacedSample,
      ): IAutoMovieInspectionDiagnostics => {
        const observed = sample.mode === "viewer" ? undefined : inspectPerformance();
        return inspectFilmProduction({
          name,
          production,
          geometry,
          collisions,
          fps: film.fps,
          ...(verdicts === undefined ? {} : { verdicts }),
          ...(previewMotion === undefined ? {} : { previewMotion }),
          ...(motionDiagnostics === undefined ? {} : { motionDiagnostics }),
          ...(observed === undefined ? {} : {
            attentionDiagnostics: observed.diagnostics,
            custody: observed.custody,
          }),
          ...(playbackDiagnostics === undefined ? {} : { playbackDiagnostics }),
          ...(stagingDiagnostics === undefined ? {} : { stagingDiagnostics }),
          ...(bodies === undefined ? {} : { bodyDiagnostics: bodies.diagnostics, bodyAllowances: bodies.allowances }),
          sample,
        });
      };
      function place(seconds: number): void {
        production.seek(clamp(seconds));
        bodies?.place(clamp(seconds));
      }
      const subject: IAutoMovieRenderDrawScene = {
        scene: production.scene,
        camera: production.camera,
        durationSeconds: film.durationSeconds,
        fps: film.fps,
        ...readFilmRaster(film),
        ...(production.delivery === undefined
          ? {}
          : { delivery: production.delivery }),
        ...(production.sound === undefined ? {} : { sound: production.sound }),
        ...(eventSound === undefined || reader === undefined
          ? {}
          : {
              prepareSoundEvents: (): IAutoMovieMixFilmSound.IEventPreparation =>
                lowerFilmEventSound(reader),
            }),
        ...(speak === undefined ? {} : { speak }),
        ...(playback === undefined || timeline === undefined || reader === undefined
          ? {}
          : {
              cut: timeline,
              production: reader,
              ...(playback.discontinuities === undefined
                ? {}
                : { trailDiscontinuities: playback.discontinuities }),
            }),
        ...(playedCues === undefined ? {} : { playedCues }),
        ...(events === undefined ? {} : { events }),
        ...(production.motionTrails === undefined
          ? {}
          : { motionTrails: production.motionTrails }),
        markKinds: [
          ...(production.markKinds ?? []),
          ...listPerformanceMarks(production.performance).map(
            ({ kind }): string => kind,
          ),
        ],
        ...(production.views === undefined ? {} : { views: production.views }),
        ...(production.passes === undefined
          ? {}
          : { passes: production.passes }),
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
        ...(production.placedSteps === undefined
          ? {}
          : {
              placedSteps: production.placedSteps.map(
                (
                  step: IAutoMovieRenderDrawScene.IPlacedStep,
                ): IAutoMovieRenderDrawScene.IPlacedStep =>
                  step.phase === "observe"
                    ? step
                    : {
                        ...step,
                        run: (
                          renderer: THREE.WebGLRenderer,
                          seconds: number,
                        ): void => step.run(renderer, clamp(seconds)),
                      },
              ),
            }),
        ...(readPerformance === undefined && inspection === undefined ? {} : {
          prepareInspection(mode: "preflight" | "draw"): void {
            if (readPerformance !== undefined) source(readPerformance);
            if (mode === "draw") {
              verdicts?.();
              inspectPerformance();
            }
          },
        }),
        inspectPlaced,
        marks: (seconds: number): readonly IAutoMovieMark[] =>
          (allMarks ??= prepareMarks((): boolean => true))(seconds),
        prepareMarks,
        seek: async (seconds: number): Promise<void> => {
          await production.ready?.(clamp(seconds));
          place(seconds);
        },
        place,
        ...(seekShot === undefined
          ? {}
          : {
              seekShot: async (
                shot: string,
                time: number,
                seconds: number,
              ): Promise<void> => {
                await production.ready?.(clamp(seconds));
                seekShot(shot, time, clamp(seconds));
                bodies?.place(clamp(seconds), { shot, time });
              },
            }),
        dispose: (): void => production.dispose(),
      };
      const softPropsAt: IAutoMovieRenderFilmProduction<VerdictSource>["softPropsAt"] =
        production.softPropsAt?.bind(production);
      const cloth: ReturnType<typeof prepareFilmCloth> | undefined =
        garments === undefined || reader === undefined
          ? undefined
          : prepareFilmCloth({
              production: reader,
              garments,
              crop: readSceneDeliveryCrop(production.camera),
              height: subject.height,
            });
      let clothFaults: readonly IDrawFault[] = [];
      function readCloth(
        seconds: number,
        placed: IShotEffectPlacement | undefined,
      ): readonly IAutoMovieRenderSoftPropFrame[] {
        if (cloth === undefined) return [];
        const { frames, faults }: IClothFrames = cloth(seconds, placed);
        for (const { code } of clothFaults)
          clearDrawFaults(production.scene, code);
        for (const fault of faults) setDrawFault(production.scene, fault);
        clothFaults = faults;
        return frames;
      }
      const soft: IAutoMovieRenderDrawScene =
        softPropsAt === undefined && cloth === undefined
          ? subject
          : bindDrawSceneSoftProps(
              subject,
              (seconds, placed): readonly IAutoMovieRenderSoftPropFrame[] => [
                ...(softPropsAt?.(clamp(seconds)) ?? []),
                ...readCloth(clamp(seconds), placed),
              ],
            );
      const mounted: IAutoMovieRenderDrawScene =
        production.shotEffects === undefined
          ? soft
          : bindFilmShotEffects(
              soft,
              production.shotEffects,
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
