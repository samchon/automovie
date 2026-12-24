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
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { bindDrawSceneSoftProps } from "../draw-session/bindDrawSceneSoftProps";
import { stockDrawInspectors } from "../draw-session/stockDrawInspectors";
import type { IFilmProductionCollisionCache } from "../production-admission/IFilmProductionCollisionCache";
import type { IReadDiagnostics } from "../production-admission/IReadDiagnostics";
import { STAGED_MARKS } from "../production-admission/STAGED_MARKS";
import { createFilmProductionCollisionCache } from "../production-admission/createFilmProductionCollisionCache";
import { inspectFilmProduction } from "../production-admission/inspectFilmProduction";
import { prepareAttentionInspection } from "../production-admission/prepareAttentionInspection";
import { prepareDiagnosticFrame } from "../production-admission/prepareDiagnosticFrame";
import { prepareMarkFilmProduction } from "../production-admission/prepareMarkFilmProduction";
import { prepareStagingReports } from "../production-admission/prepareStagingReports";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import type { IShotEffectPlacement } from "../shot-effects/IShotEffectPlacement";
import type { ISurfaceFrames } from "../surface-detail/ISurfaceFrames";
import { prepareFilmSurfaces } from "../surface-detail/prepareFilmSurfaces";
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
 * shot-local second. Declared shot effects and fluids are drawn after every
 * placement, the bodies of a staged play are written onto their models, and
 * declared event sound is lowered onto the film's frames.
 */
export function selectFilmSubject(
  name: string,
  film: IAutoMovieRenderFilm,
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
      const production: IAutoMovieRenderFilmProduction = await film.create();
      let playback: IAutoMovieRenderFilmProduction["playback"];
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
      const { surfaces } = production;
      if (surfaces !== undefined && reader === undefined)
        setDrawFault(production.scene, {
          code: "surface-undrawn",
          message: "The surfaces of the film that have levels are not drawn, because it supplies no playback, whose camera chooses their levels.",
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

      let projectFrame: ((second: number) => number) | undefined;
      function diagnosticFrame(second: number): number {
        projectFrame ??= prepareDiagnosticFrame(film.fps, film.durationSeconds);
        return projectFrame(second);
      }
      const attention: IAutoMovieRenderFilmProduction["inspectionAttention"] =
        production.inspectionAttention;
      if (attention !== undefined && reader === undefined)
        setDrawFault(production.scene, {
          code: "attention-unread",
          message: `Nothing judges where the bodies of the play "${attention.entryId}" keep still, because the film supplies no playback, which holds its motion.`,
        });
      let held: IReadDiagnostics | undefined;
      const inspectAttention: (() => IReadDiagnostics) | undefined =
        attention === undefined || reader === undefined
          ? undefined
          : (): IReadDiagnostics =>
              (held ??= prepareAttentionInspection(attention, reader, diagnosticFrame));
      let missed: IReadDiagnostics | undefined;
      const stagingDiagnostics: IReadDiagnostics | undefined =
        reader === undefined
          ? undefined
          : (filmTime, window, exact): ReturnType<IReadDiagnostics> =>
              (missed ??= prepareStagingReports(reader, diagnosticFrame))(filmTime, window, exact);
      function clamp(seconds: number): number {
        return clampProductionSeconds(seconds, film.durationSeconds);
      }
      // Each optional member is read once, so a closure calls the member its
      // presence test saw.
      const voices: IAutoMovieRenderDrawScene["voices"] =
        production.sound && bodies?.voices.bind(undefined, production.sound.speakers);
      const optics: IAutoMovieRenderFilmProduction["optics"] =
        production.optics?.bind(production);
      const shading: IAutoMovieRenderFilmProduction["shading"] =
        production.shading?.bind(production);
      const beforeDraw: IAutoMovieRenderFilmProduction["beforeDraw"] =
        production.beforeDraw?.bind(production);
      const seekShot: IAutoMovieRenderFilmProduction["seekShot"] =
        production.seekShot?.bind(production);
      const prepareMarks: ReturnType<typeof prepareMarkFilmProduction> =
        prepareMarkFilmProduction(production, bodies);
      let allMarks: IAutoMovieRenderDrawScene["marks"];
      const collisions: IFilmProductionCollisionCache =
        createFilmProductionCollisionCache();
      const inspectPlaced = (
        sample: IAutoMovieRenderDrawScene.IPlacedSample,
      ): IAutoMovieInspectionDiagnostics => {
        const attentionDiagnostics: IReadDiagnostics | undefined =
          sample.mode === "viewer" ? undefined : inspectAttention?.();
        return inspectFilmProduction({
          name,
          production,
          geometry,
          collisions,
          fps: film.fps,
          ...(attentionDiagnostics === undefined ? {} : { attentionDiagnostics }),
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
        ...(voices === undefined ? {} : { voices }),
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
          ...(bodies === undefined ? [] : STAGED_MARKS),
        ],
        ...(production.views === undefined ? {} : { views: production.views }),
        ...(production.passes === undefined
          ? {}
          : { passes: production.passes }),
        ...(production.costLimits === undefined
          ? {}
          : { costLimits: production.costLimits }),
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
        ...(inspectAttention === undefined ? {} : {
          prepareInspection(mode: "preflight" | "draw"): void {
            if (mode === "draw") inspectAttention();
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
      const softPropsAt: IAutoMovieRenderFilmProduction["softPropsAt"] =
        production.softPropsAt?.bind(production);
      const leveled: ReturnType<typeof prepareFilmSurfaces> | undefined =
        surfaces === undefined || reader === undefined
          ? undefined
          : prepareFilmSurfaces({
              production: reader,
              surfaces,
              crop: readSceneDeliveryCrop(production.camera),
              height: subject.height,
            });
      let surfaceFaults: readonly IDrawFault[] = [];
      function readSurfaces(
        seconds: number,
        placed: IShotEffectPlacement | undefined,
      ): readonly IAutoMovieRenderSoftPropFrame[] {
        if (leveled === undefined) return [];
        const { frames, faults }: ISurfaceFrames = leveled(seconds, placed);
        for (const { code } of surfaceFaults)
          clearDrawFaults(production.scene, code);
        for (const fault of faults) setDrawFault(production.scene, fault);
        surfaceFaults = faults;
        return frames;
      }
      const soft: IAutoMovieRenderDrawScene =
        softPropsAt === undefined && leveled === undefined
          ? subject
          : bindDrawSceneSoftProps(
              subject,
              (seconds, placed): readonly IAutoMovieRenderSoftPropFrame[] => [
                ...(softPropsAt?.(clamp(seconds)) ?? []),
                ...readSurfaces(clamp(seconds), placed),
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
