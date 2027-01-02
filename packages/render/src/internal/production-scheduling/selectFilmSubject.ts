import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieMixFilmSound,
  IAutoMoviePlaybackEvent,
  IAutoMovieProductionReader,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IStatelessCompilerFilm } from "../compiler-services/IStatelessCompilerFilm";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import { bindDrawnSources } from "../drawn-sources/bindDrawnSources";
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
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import type { IPlanarMirrorSurface } from "../surface-views/IPlanarMirrorSurface";
import { hasPlanarMirrorCandidate } from "../surface-views/hasPlanarMirrorCandidate";
import { preparePlanarMirrorSteps } from "../surface-views/preparePlanarMirrorSteps";
import type { IFilmBodies } from "./IFilmBodies";
import type { IFilmTextures } from "./IFilmTextures";
import { clampProductionSeconds } from "./clampProductionSeconds";
import { describeFilmEvent } from "./describeFilmEvent";
import { listStagedPlays } from "./listStagedPlays";
import { lowerFilmEventSound } from "./lowerFilmEventSound";
import { playedCue } from "./playedCue";
import { prepareFilmBodies } from "./prepareFilmBodies";
import { prepareFilmEnvironmentDrawGroups } from "./prepareFilmEnvironmentDrawGroups";
import { prepareFilmPopulations } from "./prepareFilmPopulations";
import { prepareFilmSurfaceGraphics } from "./prepareFilmSurfaceGraphics";
import { prepareFilmTextures } from "./prepareFilmTextures";
import { prepareNestedPlay } from "./prepareNestedPlay";
import { productionTimeline } from "./productionTimeline";
import { readFilmRaster } from "./readFilmRaster";
import { refuseFilmMount } from "./refuseFilmMount";

/**
 * Wrap a named film for playback, capture and delivery through the same draw
 * subject. Each mount owns a fresh scene. Placement and film readers share
 * the film's closed time interval, and shot placement keeps the original
 * shot-local second. The drawn sources of the film are updated after every
 * placement, the bodies of a staged play are written onto their models, the
 * crowds of its scene are drawn beside them, and declared event sound is lowered
 * onto the film's frames.
 */
export function selectFilmSubject(
  name: string,
  film: IAutoMovieRenderFilm,
  readEvents: (film: IStatelessCompilerFilm, reader: IAutoMovieProductionReader) =>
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
      const releases: (() => void)[] = [() => production.dispose()];
      let disposed = false;
      const dispose = restoreSceneRenderModeOnce(() => {
        disposed = true;
        restoreRenderModeState(releases.reverse());
      });
      let projectingCues = true;
      try {
        return await mount();
      } catch (error) {
        refuseFilmMount({ dispose }, error, projectingCues
          ? "Played cue projection and film disposal both failed"
          : "Film preparation and disposal both failed");
      }

      async function mount(): Promise<IAutoMovieRenderDrawScene> {
        const playback: IAutoMovieRenderFilmProduction["playback"] = production.playback;
        const reader: IAutoMovieProductionReader | undefined = playback?.production;
        projectingCues = false;
        const textures: IFilmTextures | undefined = reader && await prepareFilmTextures(reader);
        if (textures) releases.push(textures.dispose);
        const eventSound = production.eventSound;
        // The film is drawn without what these lack, and its scene says so.
        if (eventSound !== undefined && reader === undefined)
          setDrawFault(production.scene, {
            code: "event-sound-missing",
            message: "The film has no sound of its events, because it supplies no playback, which says when they happen.",
          });

        let playedCues: IAutoMoviePlaybackEvent[] | undefined;
        let events: readonly IAutoMovieRenderDrawScene.IEvent[] | undefined =
          production.events;
        let playbackDiagnostics: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> | undefined;
        let layout: IAutoMovieProductionReader["layout"] | undefined;
        let timeline: ReturnType<typeof productionTimeline> | undefined;
        let playAt: ReturnType<typeof preparePlacedPlay> | undefined;
        let bodies: IFilmBodies | undefined;
        let environmentDrawGroups:
          | ReturnType<typeof prepareFilmEnvironmentDrawGroups>
          | undefined;
        let populations: ReturnType<typeof prepareFilmPopulations> | undefined;
        let sharedReadLayer:
          | ((
              entryId: string,
              seconds: number,
            ) => ReturnType<IAutoMovieProductionReader["layer"]>)
          | undefined;
        let clearLayer: (() => void) | undefined;
        let currentDiagnostics: ReturnType<typeof projectInspectionResult> | undefined;
        let hasLayer: ((entryId: string, seconds: number) => boolean) | undefined;
        let staged: ReturnType<typeof listStagedPlays> | undefined;
        if (reader !== undefined) {
          layout = reader.layout;
          timeline = productionTimeline(layout);
          playAt = preparePlacedPlay(reader, layout);
          if (typeof reader.layer === "function") {
            let lastEntryId: string | null = null;
            let lastSeconds: number = NaN;
            let lastResult:
              | ReturnType<IAutoMovieProductionReader["layer"]>
              | undefined;
            clearLayer = () => {
              lastResult = undefined;
              currentDiagnostics = undefined;
            };
            releases.push(clearLayer);
            hasLayer = (entryId, seconds) =>
              lastResult !== undefined && lastEntryId === entryId && Object.is(lastSeconds, seconds);
            const alreadyRead = hasLayer;
            sharedReadLayer = (entryId: string, seconds: number) => {
              if (alreadyRead(entryId, seconds)) return lastResult!;
              const next = reader!.layer(entryId, seconds);
              lastEntryId = entryId;
              lastSeconds = seconds;
              lastResult = next;
              return next;
            };
          }
          staged = listStagedPlays(reader, layout);
          const cachedBodiesByEntry: Map<
            string,
            Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>>
          > = new Map();
          const resolveBodies =
            playback?.bodies === undefined
              ? undefined
              : (
                  entryId: string,
                ): Readonly<
                  Record<string, IAutoMovieRenderFilmProduction.IStagedBody>
                > => {
                  let cached = cachedBodiesByEntry.get(entryId);
                  if (cached === undefined) {
                    cached = playback!.bodies!(entryId);
                    cachedBodiesByEntry.set(entryId, cached);
                  }
                  return cached;
                };
          const cachedStagedObjectsByEntry: Map<
            string,
            ReadonlySet<THREE.Object3D>
          > = new Map();
          releases.push(() => {
            cachedBodiesByEntry.clear();
            cachedStagedObjectsByEntry.clear();
          });
          const stagedBodyObjects =
            resolveBodies === undefined
              ? undefined
              : (entryId: string): ReadonlySet<THREE.Object3D> => {
                  let objects = cachedStagedObjectsByEntry.get(entryId);
                  if (objects === undefined) {
                    const collected: Set<THREE.Object3D> = new Set();
                    for (const body of Object.values(resolveBodies(entryId))) {
                      if (body.object !== undefined) collected.add(body.object);
                    }
                    objects = collected;
                    cachedStagedObjectsByEntry.set(entryId, objects);
                  }
                  return objects;
                };
          bodies = prepareFilmBodies(
            reader,
            resolveBodies,
            layout,
            playAt,
            staged,
          );
          environmentDrawGroups = prepareFilmEnvironmentDrawGroups(
            reader,
            production.scene,
            layout,
            playAt,
            sharedReadLayer,
            stagedBodyObjects,
          );
          if (environmentDrawGroups) releases.push(() => environmentDrawGroups!.dispose());
          if (sharedReadLayer !== undefined) {
            // A static environment can skip the read. If crowds or graphics
            // then fetch the layer, their result supersedes cached findings.
            const read = sharedReadLayer;
            sharedReadLayer = (entryId, seconds) => {
              const known: boolean = hasLayer!(entryId, seconds);
              const result = read(entryId, seconds);
              if (!known)
                currentDiagnostics = projectInspectionResult("environment-draw-groups", result);
              return result;
            };
            const crowds: ReturnType<typeof prepareFilmPopulations> =
              prepareFilmPopulations({
                scene: production.scene,
                camera: production.camera,
                height: readFilmRaster(film).height,
                playAt,
                readLayer: sharedReadLayer,
                ...(hasLayer === undefined ? {} : { hasLayer }),
                production: reader,
              });
            populations = crowds;
            releases.push(() => crowds.dispose());
          }
          projectingCues = true;
          const cues: ReturnType<IAutoMovieCompilerFilm["events"]> = readEvents(statelessFilm(), reader);
          if (cues.value) {
            events = [...(events ?? []), ...cues.value.map(describeFilmEvent)];
            playedCues = [];
            for (const event of cues.value) {
              const cue: IAutoMoviePlaybackEvent | null = playedCue(event, reader, staged);
              if (cue !== null) playedCues.push(cue);
            }
          }
          const cueDiagnostics: ReturnType<typeof projectInspectionResult> =
            projectInspectionResult("playback-cue-admission", cues);
          projectingCues = false;
          playbackDiagnostics = textures
            ? {
                findings: [...cueDiagnostics.findings, ...textures.diagnostics.findings],
                coverage: [...cueDiagnostics.coverage, ...textures.diagnostics.coverage],
              }
            : cueDiagnostics;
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
                (held ??= prepareAttentionInspection(attention, reader, diagnosticFrame, staged?.read(attention.entryId)));
        let missed: IReadDiagnostics | undefined;
        const stagingDiagnostics: IReadDiagnostics | undefined =
          reader === undefined
            ? undefined
            : (filmTime, window, exact): ReturnType<IReadDiagnostics> =>
                (missed ??= prepareStagingReports(reader, diagnosticFrame, layout, staged))(filmTime, window, exact);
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
        const hasCustomMirrorStep: boolean =
          production.placedSteps?.some(
            (step): boolean => step.id === "planar-mirrors",
          ) === true;
        const hasCustomSurfaceGraphicsStep: boolean =
          production.placedSteps?.some(
            (step): boolean => step.id === "film-surface-graphics",
          ) === true;
        const planarMirrors: IPlanarMirrorSurface | undefined =
          !hasCustomMirrorStep &&
          (hasPlanarMirrorCandidate(production.scene) ||
            environmentDrawGroups !== undefined)
            ? preparePlanarMirrorSteps({
                scene: production.scene,
                camera: (): THREE.Camera => production.camera,
              })
            : undefined;
        if (planarMirrors) releases.push(() => planarMirrors.dispose());
        function placeAt(seconds: number): void {
          playAt?.reset();
          clearLayer?.();
          production.seek(seconds);
          environmentDrawGroups?.place(seconds);
          populations?.place(seconds);
          planarMirrors?.sync?.();
          bodies?.place(seconds);
        }
        const placeShot:
          | ((
              shot: string,
              time: number,
              seconds: number,
              entryId?: string,
            ) => void)
          | undefined =
          seekShot === undefined
            ? undefined
            : (
                shot: string,
                time: number,
                seconds: number,
                entryId?: string,
              ): void => {
                playAt?.reset();
                clearLayer?.();
                seekShot(shot, time, seconds);
                environmentDrawGroups?.place(seconds, {
                  shot,
                  time,
                  ...(entryId === undefined ? {} : { entryId }),
                });
                populations?.place(seconds, {
                  shot,
                  time,
                  ...(entryId === undefined ? {} : { entryId }),
                });
                planarMirrors?.sync?.();
                bodies?.place(seconds, {
                  shot,
                  time,
                  ...(entryId === undefined ? {} : { entryId }),
                });
              };
        const resolveNestedPlay = reader && playAt
          ? prepareNestedPlay(reader, playAt.first)
          : () => null;
        const placeNestedShot:
          | ((shot: string, time: number, seconds: number) => void)
          | undefined =
          seekShot === undefined
            ? undefined
            : (shot: string, time: number, seconds: number): void => {
                playAt?.reset();
                clearLayer?.();
                seekShot(shot, time, seconds);
                const target = resolveNestedPlay(shot, time);
                if (target !== null) {
                  const nestedPlaced = target.exactClock
                    ? { shot, time, entryId: target.entryId }
                    : undefined;
                  environmentDrawGroups?.place(target.filmSeconds, nestedPlaced);
                  populations?.place(target.filmSeconds, nestedPlaced);
                  planarMirrors?.sync?.();
                  bodies?.place(target.filmSeconds, nestedPlaced);
                } else {
                  planarMirrors?.sync?.();
                }
              };
        const filmSurfaceGraphics:
          | prepareFilmSurfaceGraphics.IHandle
          | undefined =
          reader === undefined || playAt === undefined || hasCustomSurfaceGraphicsStep
            ? undefined
            : prepareFilmSurfaceGraphics({
                reader,
                ...(textures && { loadImage: textures.loadImage }),
                scene: production.scene,
                camera: production.camera,
                playAt,
                placeAt,
                ...(sharedReadLayer === undefined ? {} : { readLayer: sharedReadLayer }),
                ...(hasLayer === undefined ? {} : { hasLayer }),
                ...(placeShot === undefined ? {} : { placeShot }),
                ...(placeNestedShot === undefined ? {} : { placeNestedShot }),
                ...(optics === undefined
                  ? {}
                  : { optics: (seconds: number): IAutoMovieFilmOptics => optics(clamp(seconds)) }),
              });
        if (filmSurfaceGraphics) releases.push(() => filmSurfaceGraphics.dispose());
        // A mount has one mutable scene. Finish attaching a seek's resources
        // before the next seek examines its roots, even after a failed seek.
        let pendingSeek: Promise<void> | undefined;
        let placement = 0;
        async function seek(
          at: number,
          apply: () => void,
          ready: () => Promise<void> | undefined,
        ): Promise<void> {
          const generation = placement;
          function current(): void {
            if (disposed) throw new Error("The film mount is closed.");
            if (generation !== placement) throw new Error("The film placement changed during a seek.");
          }
          async function run(previous: Promise<void> | undefined): Promise<void> {
            if (previous !== undefined) {
              try {
                await previous;
              } catch {
                // The previous caller receives its own failure. This seek can still proceed.
              }
            }
            current();
            await production.ready?.(at);
            current();
            apply();
            await ready();
            current();
          }
          const task: Promise<void> = run(pendingSeek);
          pendingSeek = task;
          try {
            await task;
          } finally {
            if (pendingSeek === task) pendingSeek = undefined;
          }
        }
        const wrappedProductionSteps:
          | readonly IAutoMovieRenderDrawScene.IPlacedStep[]
          | undefined = production.placedSteps?.map(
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
        );
        const automaticSteps: IAutoMovieRenderDrawScene.IPlacedStep[] = [];
        if (filmSurfaceGraphics !== undefined) {
          automaticSteps.push(filmSurfaceGraphics.step);
        }
        if (planarMirrors !== undefined) {
          automaticSteps.push(
            planarMirrors.step as unknown as IAutoMovieRenderDrawScene.IPlacedStep,
          );
        }
        const placedSteps:
          | readonly IAutoMovieRenderDrawScene.IPlacedStep[]
          | undefined =
          automaticSteps.length === 0
            ? wrappedProductionSteps
            : [...automaticSteps, ...(wrappedProductionSteps ?? [])];
        /** What the place and its crowds could not show at the last placement. */
        function placedDiagnostics(): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
          return currentDiagnostics ?? environmentDrawGroups?.diagnostics() ??
            { findings: [], coverage: [] };
        }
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
            ...(environmentDrawGroups === undefined ? {} : { environmentDiagnostics: placedDiagnostics }),
            ...(filmSurfaceGraphics === undefined ? {} : { surfaceGraphicsDiagnostics: filmSurfaceGraphics.diagnostics }),
            ...(bodies === undefined ? {} : { bodyDiagnostics: bodies.diagnostics, bodyAllowances: bodies.allowances }),
            ...(bodies === undefined && environmentDrawGroups === undefined
              ? {}
              : {
                  straying: (way: AutoMovieRenderInspection.IPlacedSceneCollisionWay): number =>
                    Math.min(
                      bodies?.straying(way) ?? Infinity,
                      environmentDrawGroups?.straying(way) ?? Infinity,
                      populations?.straying(way) ?? Infinity,
                    ),
                }),
            sample,
          });
        };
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
          ...(production.labelFont === undefined
            ? {}
            : { labelFont: production.labelFont }),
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
          ...(placedSteps === undefined
            ? {}
            : {
                placedSteps,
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
          seek: (seconds: number): Promise<void> => {
            const at: number = clamp(seconds);
            return seek(at, () => placeAt(at), () => filmSurfaceGraphics?.ready(at));
          },
          place: (seconds: number): void => {
            if (disposed) throw new Error("The film mount is closed.");
            ++placement;
            placeAt(clamp(seconds));
          },
          ...(seekShot === undefined
            ? {}
            : {
                seekShot: (
                  shot: string,
                  time: number,
                  seconds: number,
                  entryId?: string,
                ): Promise<void> => {
                  const at: number = clamp(seconds);
                  return seek(
                    at,
                    () => placeShot!(shot, time, at, entryId),
                    () => filmSurfaceGraphics?.ready(at, {
                      shot,
                      time,
                      ...(entryId === undefined ? {} : { entryId }),
                    }),
                  );

                },
              }),
          dispose,
        };
        return production.drawn === undefined
          ? subject
          : bindDrawnSources(subject, production.drawn, clamp, playAt);
      }
    },
  };
}
