import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import { isDisplayed } from "../camera-inspection/isDisplayed";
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
import { readRenderInspectionEntityPath } from "../inspection-identity/readRenderInspectionEntityPath";
import { samePlacedParts } from "../inspection-identity/samePlacedParts";
import { selectPlacedContactRoles } from "../inspection-identity/selectPlacedContactRoles";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";
import type { IInspectFilmProductionProps } from "./IInspectFilmProductionProps";
import type { IInspectionClock } from "./IInspectionClock";
import { SETTLED_COLLISION_LIMITS } from "./SETTLED_COLLISION_LIMITS";
import { SETTLED_MOTION_LIMITS } from "./SETTLED_MOTION_LIMITS";
import { VIEWER_INSPECTION_MILLISECONDS } from "./VIEWER_INSPECTION_MILLISECONDS";
import { collectCustodyAllowances } from "./collectCustodyAllowances";
import { createInspectionClock } from "./createInspectionClock";
import { isSnapshottedInstant } from "./isSnapshottedInstant";
import { observeFilmCamera } from "./observeFilmCamera";
import { prepareFilmCollisionMotion } from "./prepareFilmCollisionMotion";

/**
 * Collect stock review checks from the same world that will be drawn.
 *
 * The film adapter checks the placed scene and camera and consumes the existing
 * native performance frame when offered. Without authored layers the whole
 * scene is one automatic collision layer: every drawn box, closed prop, skin,
 * formation member and cord segment is checked, and its unresolved coverage is
 * reported without blocking delivery. Authored shot layers mark their own
 * collision obligations required. When the subject places synchronously, the
 * motion since the preceding output instant is subdivided at placed instants to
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
 * A capture or delivery sample also carries the film's human performance
 * verdicts when the mount supplies its reader: every finding and coverage row
 * of the whole-performance report, the same in each packet of the run. The
 * interactive viewer samples only the findings retained during preparation.
 *
 * @param props Film identity, production inspection sources, prepared geometry
 *   queries, the mount's collision state, the run's verdict reader and the one
 *   settled draw sample.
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
  const placedRoles: IAutoMovieRenderObservePlacedSceneCheck.IContactAllowance[] =
    (checks ?? []).flatMap(({ input, contactAllowance, contactAllowances }) =>
      input.kind === "scene-support" || input.kind === "scene-grip"
        ? contactAllowances !== undefined
          ? [...contactAllowances]
          : contactAllowance !== undefined
            ? [contactAllowance]
            : []
        : [],
    );
  const contactRoles: IAutoMovieRenderFilmProduction<unknown>["contactRoles"] =
    production.contactRoles;
  const custody = sample.mode === "viewer" ? undefined : props.custody;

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
    const layers: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] =
      production.inspectionLayers?.(placed) ??
      [{ id: name, root: sample.scene, localSeconds: seconds }];
    const roles: IAutoMovieRenderObservePlacedSceneCheck.IContactAllowance[] =
      current || contactRoles === undefined
        ? placedRoles
        : selectPlacedContactRoles(
            { scene: sample.scene, ...contactRoles },
            seconds,
          );
    const resolved: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] =
      roles.length === 0 && custody === undefined && props.bodyAllowances === undefined ? layers : layers.map((
        layer,
      ) => {
        const frontiers: NonNullable<Parameters<typeof readRenderInspectionEntityPath>[0]["frontiers"]> = new Map();
        const roleWindows: IAutoMovieSceneCollision.IAllowance[] = [];
        for (const { first, second, ...role } of roles)
          if (isDisplayed(layer.root, first) && isDisplayed(layer.root, second))
            roleWindows.push({
              ...role,
              first: readRenderInspectionEntityPath({ root: layer.root, object: first, frontiers }),
              second: readRenderInspectionEntityPath({ root: layer.root, object: second, frontiers }),
            });
        if (custody !== undefined)
          roleWindows.push(...collectCustodyAllowances(layer.root, custody));
        if (props.bodyAllowances !== undefined)
          roleWindows.push(...props.bodyAllowances(layer.root));
        return roleWindows.length === 0
          ? layer
          : { ...layer, filmContactAllowances: [...(layer.filmContactAllowances ?? []), ...roleWindows] };
      });
    return sample.place === undefined || props.fps === undefined
      ? resolved
      : resolved.map((layer) =>
          layer.sweeps === undefined ? { ...layer, sweeps: [] } : layer,
        );
  }
  const layers: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] =
    layersAt(sample.time.filmTime);
  const native: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> =
    observePlacedScene({
      scene: sample.scene,
      camera: sample.camera,
      time: sample.time,
      physicalFrame: production.performance?.frame(),
      checks,
    });
  const cache: IFilmProductionCollisionCache = props.collisions;
  const sweep: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps | undefined =
    prepareFilmCollisionMotion(props, (seconds: number) =>
      seconds === sample.time.filmTime ? layers : layersAt(seconds),
    );
  const still: boolean = cache.seconds === sample.time.filmTime;
  const clock: IInspectionClock | undefined =
    sample.mode === "viewer"
      ? createInspectionClock({
          milliseconds: props.milliseconds ?? VIEWER_INSPECTION_MILLISECONDS,
          still,
          costs: cache.costs,
          now: props.now ?? ((): number => performance.now()),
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
          cache.pairCache,
          cache,
        );

  const drawn: Map<string, readonly IAutoMovieSceneCollision.IPart[]> = new Map(
    Array.from(settledEnd, ([id, { collected }]) => [id, collected.parts]),
  );
  // Nothing moved since the preceding frame of the same instant.
  const stands: boolean =
    still &&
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
  const human: IAutoMovieRenderFilmProduction.IVerdicts =
    sample.mode === "viewer" || props.verdicts === undefined
      ? { findings: [], coverage: [] }
      : props.verdicts();
  const preparedMotion: ReturnType<NonNullable<IInspectFilmProductionProps["motionDiagnostics"]>> | undefined =
    sample.mode === "viewer"
      ? props.previewMotion?.(sample.time.filmTime)
      : props.motionDiagnostics?.(
          sample.time.filmTime,
          sample.witnessWindow,
          sample.mode === "capture" && sample.time.outputFrame === undefined,
        );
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
  const shot: IAutoMovieInspectionDiagnostics.IShotTime | undefined =
    layers.length === 1 && layers[0]!.shotPath !== undefined
      ? { path: layers[0]!.shotPath, time: layers[0]!.localSeconds }
      : undefined;
  return {
    scope:
      authored?.scope ??
      JSON.stringify([
        name,
        ...layers.map((layer: (typeof layers)[number]): string => layer.id),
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
      ...human.findings,
      ...(props.playbackDiagnostics?.findings ?? []),
      ...(bodies?.findings ?? []),
      ...(missed?.findings ?? []),
      ...(preparedMotion?.findings ?? []),
      ...(attention?.findings ?? []),
      ...(authored?.findings ?? []),
    ],
    coverage: [
      ...native.coverage,
      ...collision.coverage,
      ...motion.coverage,
      ...camera.coverage,
      ...human.coverage,
      ...(props.playbackDiagnostics?.coverage ?? []),
      ...(bodies?.coverage ?? []),
      ...(missed?.coverage ?? []),
      ...(preparedMotion?.coverage ?? []),
      ...(attention?.coverage ?? []),
      ...(authored?.coverage ?? []),
    ],
  };
}
