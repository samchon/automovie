import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import { prepareSettledCollisionPartsReader } from "../collision-inspection/prepareSettledCollisionPartsReader";
import { readCollisionInstances } from "../collision-inspection/readCollisionInstances";
import { liveLayer } from "../draw-session/liveLayer";
import type { ICollisionMotionInstant } from "../inspection-identity/ICollisionMotionInstant";
import type { IHeldMotionStart } from "../inspection-identity/IHeldMotionStart";
import type { IObserveLayerSettled } from "../inspection-identity/IObserveLayerSettled";
import { observePlacedScene } from "../inspection-identity/observePlacedScene";
import { observePlacedSceneCollisionMotion } from "../inspection-identity/observePlacedSceneCollisionMotion";
import { observePlacedSceneCollisions } from "../inspection-identity/observePlacedSceneCollisions";
import { readInstant } from "../inspection-identity/readInstant";
import { samePlacedParts } from "../inspection-identity/samePlacedParts";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";
import type { IInspectFilmProductionProps } from "./IInspectFilmProductionProps";
import type { IInspectionClock } from "./IInspectionClock";
import { SETTLED_COLLISION_LIMITS } from "./SETTLED_COLLISION_LIMITS";
import { SETTLED_MOTION_LIMITS } from "./SETTLED_MOTION_LIMITS";
import { VIEWER_INSPECTION_BUDGET } from "./VIEWER_INSPECTION_BUDGET";
import { createInspectionBudget } from "./createInspectionBudget";
import { isSnapshottedInstant } from "./isSnapshottedInstant";
import { observeFilmCamera } from "./observeFilmCamera";
import { prepareFilmCollisionMotion } from "./prepareFilmCollisionMotion";

/**
 * Collect stock review checks from the same world that will be drawn.
 *
 * The film adapter checks the placed scene and camera. Without authored layers the
 * whole scene is one automatic collision layer: every drawn box, closed prop, skin,
 * formation member and cord segment is checked, and its unresolved coverage is
 * reported without blocking delivery. Authored shot layers mark their own
 * collision obligations required. A capture tests every layer at its frame. The
 * viewer and the frames of a delivered film test the required layers alone, so
 * that a picture costs no more than its drawing, and a request may ask for more
 * or less. What was not tested, or at the frames alone, is told as such.
 *
 * When the request asks for the motion and the subject places synchronously, the
 * span since the preceding output instant is subdivided at placed instants to
 * find crossings no drawn frame shows, except across a cut or declared break of
 * the production's playback; the drawn second is placed again before returning.
 * Random seeks and sequential playback examine the same span, so they report
 * the same result.
 *
 * The interactive viewer shares each frame with the picture, so its collision
 * checks stop when their time is used. What they did not reach is reported as
 * not checked, and while the picture stands still the next frames go on with
 * it. A capture or delivery has no such limit.
 *
 * @param props Film identity, production inspection sources, prepared geometry
 *   queries, the mount's collision state and the one settled draw sample.
 * @returns One serializable packet carrying the scene, collision and authored
 *   camera observations.
 */
export function inspectFilmProduction(
  props: IInspectFilmProductionProps,
): IAutoMovieInspectionDiagnostics {
  const { name, production, geometry, sample } = props;
  const authored: IAutoMovieInspectionDiagnostics | undefined =
    production.inspectPlaced?.(sample);
  const checks: readonly IAutoMovieRenderObservePlacedSceneCheck[] | undefined =
    production.inspectionChecks?.(sample);

  function layersAt(
    seconds: number,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] {
    const reader = production.playback?.production;
    const current: boolean = seconds === sample.time.filmTime;
    const entry = current || !reader ? null : liveLayer(reader, seconds);
    const placed: typeof sample = current ? sample : {
      ...sample,
      time: {
        filmTime: seconds,
        ...(entry === null ? {} : { shot: {
          path: entry.view.shotId,
          time: entry.view.shotSecond,
        } }),
      },
    };
    return production.inspectionLayers?.(placed) ??
      [{ id: name, root: sample.scene, localSeconds: seconds }];
  }
  /** Add to layers that are tested what their bodies may touch and how they are swept. */
  function prepareLayers(
    layers: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"],
    seconds: number,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] {
    const { bodyAllowances } = props;
    const resolved: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] =
      bodyAllowances === undefined
        ? layers
        : layers.map((layer) => {
            // A retained end can start the next motion interval. Its upper
            // bound is unknown, as is the future clock of a custom layer.
            // Interior samples of the automatic layer use the film clock.
            const through = asked !== "motion"
              ? layer.localSeconds
              : seconds < sample.time.filmTime && production.inspectionLayers === undefined
                ? sample.time.filmTime
                : Infinity;
            const touches: readonly IAutoMovieSceneCollision.IAllowance[] = bodyAllowances(
              layer.root,
              layer.localSeconds,
              layer.localSeconds - seconds,
              layer.sweeps,
              through,
              !layer.allowances?.length && !layer.filmContactAllowances?.length,
            );
            return touches.length === 0
              ? layer
              : {
                  ...layer,
                  filmContactAllowances: [
                    ...(layer.filmContactAllowances ?? []),
                    ...touches,
                  ],
                };
          });
    return sample.place === undefined || props.fps === undefined
      ? resolved
      : resolved.map((layer) =>
          layer.sweeps === undefined ? { ...layer, sweeps: [] } : layer,
        );
  }
  const asked: NonNullable<IInspectFilmProductionProps["sample"]["collisions"]> =
    sample.collisions ?? (sample.mode === "capture" ? "frame" : "required");
  const stated: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] =
    layersAt(sample.time.filmTime);
  const chosen: (typeof stated)[number][] = [];
  const untested: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  for (const layer of stated) {
    const tested: boolean = asked !== "none" &&
      (asked !== "required" || layer.required === true);
    if (tested) chosen.push(layer);
    if (tested && asked === "motion") continue;
    untested.push({
      check: "collision",
      key: JSON.stringify([layer.id, tested ? "motion" : "layer"]),
      required: !tested && layer.required === true,
      success: false,
      type: "excluded",
      code: tested ? "sampled" : "not-asked",
      reason: tested
        ? "The parts were tested at the drawn frame, not between two frames."
        : "The request did not ask to test the parts of this layer against each other.",
    });
  }
  const layers: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] =
    prepareLayers(chosen, sample.time.filmTime);
  const native: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> =
    observePlacedScene({
      scene: sample.scene,
      camera: sample.camera,
      time: sample.time,
      checks,
    });
  const cache: IFilmProductionCollisionCache = props.collisions;
  cache.readings.begin?.();
  const sweep: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps | undefined =
    asked !== "motion"
      ? undefined
      : prepareFilmCollisionMotion(props, (seconds: number) =>
          seconds === sample.time.filmTime
            ? layers
            : prepareLayers(layersAt(seconds), seconds),
        );
  const still: boolean = cache.seconds === sample.time.filmTime;
  const clock: IInspectionClock | undefined =
    sample.mode === "viewer"
      ? createInspectionBudget({
          budget:
            props.inspectionBudget ??
            sample.inspectionBudget ??
            VIEWER_INSPECTION_BUDGET,
          still,
          costs: cache.costs,
        })
      : undefined;
  cache.seconds = sample.time.filmTime;
  const collectSettled =
    sweep?.continuous === true &&
    sweep.fromSeconds < sample.time.filmTime
      ? prepareSettledCollisionPartsReader(cache.readings)
      : (
          layer: Parameters<typeof collectCollisionParts>[0],
          budget: Parameters<typeof collectCollisionParts>[1],
        ) =>
          collectCollisionParts(
            layer,
            budget,
            readCollisionInstances,
            cache.readings,
          );
  const settledEnd: Map<string, IObserveLayerSettled> = new Map();

  const collisionProps: AutoMovieRenderInspection.IPlacedSceneCollisionProps = {
    time: sample.time,
    layers,
    geometry,
    // Region bounds gave the same findings and coverage as group bounds and
    // were faster on sparse and 2,048 and 8,192 member formation scenes.
    refinement: "region",
    limits: SETTLED_COLLISION_LIMITS,
    ...(clock === undefined ? {} : { expired: clock.expired }),
  };

  const skipped: boolean = clock?.skipped === true;
  const collision: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
    skipped
      ? {
          findings: [],
          coverage: layers.map(({ id, required = false }) => ({
            check: "collision",
            key: JSON.stringify([id, "layer"]),
            required,
            success: false,
            type: "deferred",
            code: "time-limit",
            reason: "time-limit",
          })),
        }
      : observePlacedSceneCollisions(
          collisionProps,
          collectSettled,
          (settled: IObserveLayerSettled): void => {
            settledEnd.set(settled.layerId, settled);
          },
          cache,
        );

  const drawn: Map<string, readonly IAutoMovieSceneCollision.IPart[]> = new Map(
    Array.from(settledEnd, ([id, { collected }]) => [id, collected.parts]),
  );
  // Nothing moved since the preceding frame of the same instant.
  const stands: boolean =
    still &&
    layers.length !== 0 &&
    drawn.size === layers.length &&
    [...drawn].every(([id, parts]) => samePlacedParts(cache.drawn?.get(id), parts));
  cache.drawn = drawn;
  const required: IAutoMovieRenderFilmProduction.IInspectionCamera | undefined =
    production.inspectionCamera?.(sample);
  const camera: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> =
    observeFilmCamera(
      {
        sample,
        targets: required?.targets ?? [],
        ...(required?.nearSurface === undefined
          ? {}
          : { nearSurface: required.nearSurface }),
      },
      cache,
      clock,
      stands,
    );

  const previous: IFilmProductionCollisionCache["previous"] = cache.previous;
  const previousInstant: ICollisionMotionInstant | undefined =
    sweep !== undefined &&
    sweep.continuous &&
    sweep.fromSeconds < sample.time.filmTime &&
    previous !== undefined &&
    previous.name === name &&
    previous.seconds === sweep.fromSeconds &&
    previous.mode === sample.mode &&
    previous.fps === props.fps &&
    previous.root === sample.scene &&
    previous.geometry === geometry
      ? previous.instant
      : undefined;
  let endInstant: ICollisionMotionInstant | undefined;
  const motion: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> =
    sweep === undefined || skipped
      ? { findings: [], coverage: [] }
      : observePlacedSceneCollisionMotion(
          { ...sweep, ...(clock === undefined ? {} : { expired: clock.expired }) },
          collectSettled,
          {
            readings: cache.readings,
            settledEnd,
            ...(previousInstant === undefined ? {} : { previousInstant }),
            ...(cache.poses === undefined ? {} : { poses: cache.poses }),
            onEndInstant: (instant: ICollisionMotionInstant): void => {
              endInstant = instant;
            },
            ...(clock === undefined
              ? {}
              : {
                  still,
                  ...(cache.start?.root === sample.scene ? { heldStart: cache.start.held } : {}),
                  onStart: (held: IHeldMotionStart): void => {
                    cache.start = { root: sample.scene, held };
                  },
                }),
          },
        );
  clock?.finish();
  // A separately placed transition shot cannot seed the main timeline.
  if (
    sample.mode !== "viewer" &&
    sweep !== undefined &&
    endInstant === undefined &&
    settledEnd.size === layers.length
  )
    endInstant = readInstant(
      sample.time.filmTime,
      layers,
      { ...SETTLED_MOTION_LIMITS },
      geometry,
      true,
      collectSettled,
      settledEnd,
      undefined,
      previousInstant,
    );
  cache.poses = endInstant;
  cache.previous =
    sweep !== undefined &&
    props.fps !== undefined &&
    endInstant !== undefined &&
    isSnapshottedInstant(endInstant)
      ? {
          name,
          seconds: sample.time.filmTime,
          mode: sample.mode,
          fps: props.fps,
          root: sample.scene,
          geometry,
          instant: endInstant,
        }
      : undefined;
  const attention: ReturnType<NonNullable<IInspectFilmProductionProps["attentionDiagnostics"]>> | undefined =
    sample.mode === "viewer"
      ? undefined
      : props.attentionDiagnostics?.(
          sample.time.filmTime,
          sample.witnessWindow,
          sample.mode === "capture" && sample.time.outputFrame === undefined,
        );
  const missed: ReturnType<NonNullable<IInspectFilmProductionProps["stagingDiagnostics"]>> | undefined =
    props.stagingDiagnostics?.(
      sample.time.filmTime,
      sample.witnessWindow,
      sample.mode === "capture" && sample.time.outputFrame === undefined,
    );
  // The motion checks placed the drawn second again, so these are of the picture.
  const bodies: ReturnType<NonNullable<IInspectFilmProductionProps["bodyDiagnostics"]>> | undefined =
    props.bodyDiagnostics?.();
  const environmentDrawFindings: ReturnType<NonNullable<IInspectFilmProductionProps["environmentDiagnostics"]>> | undefined =
    props.environmentDiagnostics?.();
  const surfaceGraphicsFindings: ReturnType<NonNullable<IInspectFilmProductionProps["surfaceGraphicsDiagnostics"]>> | undefined =
    props.surfaceGraphicsDiagnostics?.();
  const shot: IAutoMovieInspectionDiagnostics.IShotTime | undefined =
    stated.length === 1 && stated[0]!.shotPath !== undefined
      ? { path: stated[0]!.shotPath, time: stated[0]!.localSeconds }
      : undefined;
  // The inspection packet can outlive a seek. Its consumer must not change
  // the retained cue findings used for subsequent placements.
  const playback = props.playbackDiagnostics && structuredClone(props.playbackDiagnostics);
  return {
    scope:
      authored?.scope ??
      JSON.stringify([
        name,
        ...stated.map((layer: (typeof stated)[number]): string => layer.id),
      ]),
    time: authored?.time ?? {
      ...sample.time,
      ...(shot === undefined ? {} : { shot }),
    },
    findings: [
      ...native.findings,
      ...collision.findings,
      ...motion.findings,
      ...camera.findings,
      ...(playback?.findings ?? []),
      ...(environmentDrawFindings?.findings ?? []),
      ...(surfaceGraphicsFindings?.findings ?? []),
      ...(bodies?.findings ?? []),
      ...(missed?.findings ?? []),
      ...(attention?.findings ?? []),
      ...(authored?.findings ?? []),
    ],
    coverage: [
      ...native.coverage,
      ...collision.coverage,
      ...untested,
      ...motion.coverage,
      ...camera.coverage,
      ...(playback?.coverage ?? []),
      ...(environmentDrawFindings?.coverage ?? []),
      ...(surfaceGraphicsFindings?.coverage ?? []),
      ...(bodies?.coverage ?? []),
      ...(missed?.coverage ?? []),
      ...(attention?.coverage ?? []),
      ...(authored?.coverage ?? []),
    ],
  };
}
