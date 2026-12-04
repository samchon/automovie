import { AutoMovieEnginePlayback } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";
import { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { prepareSettledCollisionPartsReader } from "../collision-inspection/prepareSettledCollisionPartsReader";
import { observePlacedSceneCollisionMotion } from "../inspection-identity/observePlacedSceneCollisionMotion";
import { observePlacedSceneCollisions } from "../inspection-identity/observePlacedSceneCollisions";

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
 * A capture or delivery sample also carries the film's human performance
 * verdicts when the mount supplies its reader: every finding and coverage row
 * of the whole-performance report, the same in each packet of the run. The
 * interactive viewer never calls the reader.
 *
 * @param props Film identity, production inspection sources, prepared geometry
 *   queries, the run's verdict reader and the one settled draw sample.
 * @returns One serializable packet carrying the scene, collision and authored
 *   camera observations.
 */
export function inspectFilmProduction(props: {
  name: string;
  production: IAutoMovieRenderFilmProduction<unknown>;
  geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
  /**
   * Output frame rate, which locates the preceding output instant; motion
   * between frames is not examined without it.
   */
  fps?: number;
  /** The run's verdict reader; asked only in a capture or delivery sample. */
  verdicts?: () => IAutoMovieRenderFilmProduction.IVerdicts;
  sample: IAutoMovieRenderDrawScene.IPlacedSample;
}): IAutoMovieInspectionDiagnostics {
  const { name, production, geometry, sample } = props;
  function layersAt(
    seconds: number,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] {
    return (
      production.inspectionLayers?.({
        ...sample,
        time: { filmTime: seconds },
      }) ?? [{ id: name, root: sample.scene, localSeconds: seconds }]
    ).map((layer) =>
      sample.place === undefined ||
      props.fps === undefined ||
      layer.sweeps !== undefined
        ? layer
        : { ...layer, sweeps: [] },
    );
  }
  const authored: IAutoMovieInspectionDiagnostics | undefined =
    production.inspectPlaced?.(sample);
  const layers: AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] =
    layersAt(sample.time.filmTime);
  const native: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> =
    AutoMovieRenderInspection.observePlacedScene({
      scene: sample.scene,
      camera: sample.camera,
      time: sample.time,
      physicalFrame: production.performance?.frame(),
      checks: production.inspectionChecks?.(sample),
    });
  const sweep: AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps | undefined =
    prepareMotion(props, layersAt);
  const collectSettled =
    production.inspectionLayers === undefined &&
    sweep?.continuous === true &&
    sweep.fromSeconds < sample.time.filmTime
      ? prepareSettledCollisionPartsReader()
      : undefined;
  const collision: Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  > = observePlacedSceneCollisions(
    {
      time: sample.time,
      layers,
      geometry,
      // Region bounds gave the same findings and coverage as group bounds and
      // were faster on sparse and 2,048 and 8,192 member formation scenes.
      refinement: "region",
      limits: COLLISION_LIMITS[sample.mode],
    },
    collectSettled,
  );
  const motion: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> =
    sweep === undefined
      ? { findings: [], coverage: [] }
      : observePlacedSceneCollisionMotion(sweep, collectSettled);
  const required: IAutoMovieRenderFilmProduction.IInspectionCamera | undefined =
    production.inspectionCamera?.(sample);
  const camera: Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> =
    AutoMovieRenderInspectionCamera.observePlaced({
      sample,
      targets: required?.targets ?? [],
      ...(required?.nearSurface === undefined
        ? {}
        : { nearSurface: required.nearSurface }),
    });
  const human: IAutoMovieRenderFilmProduction.IVerdicts =
    sample.mode === "viewer" || props.verdicts === undefined
      ? { findings: [], coverage: [] }
      : props.verdicts();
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
      ...(authored?.findings ?? []),
    ],
    coverage: [
      ...native.coverage,
      ...collision.coverage,
      ...motion.coverage,
      ...camera.coverage,
      ...human.coverage,
      ...(authored?.coverage ?? []),
    ],
  };
}

/** Work a capture or delivery may spend: never a reason to defer a check. */
const SETTLED: AutoMovieRenderInspection.IPlacedSceneCollisionLimits = {
  comparisons: Number.MAX_SAFE_INTEGER,
  posedVertices: Number.MAX_SAFE_INTEGER,
  surfaceTriangles: Number.MAX_SAFE_INTEGER,
  sweptCells: Number.MAX_SAFE_INTEGER,
};

/**
 * Collision work per placed sample. Interactive playback may defer a pair it
 * cannot finish within a frame; a capture or delivery settles the same scene
 * without a work limit.
 *
 * The viewer limits give collision at most about 7.5 ms of a 60 Hz frame,
 * leaving room for motion checks and the render: 2.5 ms collecting parts, 2 ms
 * of comparisons at 2.4 µs each, and 1.5 ms each of surface triangles at 0.24
 * µs and posed vertices at up to 0.49 µs, measured with unlimited work on a
 * 1,024-member formation crossed by a growing barrier and on overlapping closed
 * meshes of growing density. A real formation, wall, bed and rope film peaks at
 * 384 comparisons, 221 posed vertices and no surface triangles. No measured
 * scene spends swept cells.
 */
const COLLISION_LIMITS: Record<
  IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  AutoMovieRenderInspection.IPlacedSceneCollisionLimits
> = {
  viewer: {
    comparisons: 850,
    posedVertices: 3_000,
    surfaceTriangles: 6_300,
    sweptCells: 256,
    // Collecting a part costs about 6.4 µs (6.4 ms per 1,024 formation members),
    // which no other limit bounds; 400 parts keep collection near 2.5 ms.
    parts: 400,
  },
  capture: SETTLED,
  delivery: SETTLED,
};

/**
 * Motion work per placed sample. Interactive playback places a few extra
 * instants and defers a crossing it cannot settle. A capture or delivery
 * subdivides each frame interval at most twice, into quarters, and reports a
 * pair still moving past its half-thickness in a quarter as deferred coverage
 * (`motion-subdivision-limit`), which states that interval unproven without
 * blocking delivery: a thin part (a goal net's twine) no longer holds every
 * nearby pair to a billion steps, and no unproven interval reads as clear.
 */
const MOTION_LIMITS: Record<
  IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits
> = {
  viewer: {
    // Each extra instant costs a placement plus a collection; the work limits
    // follow the collision measurements above, at about a third of its share.
    placements: 4,
    depth: 6,
    comparisons: 300,
    posedVertices: 1_000,
    surfaceTriangles: 2_000,
    parts: 400,
  },
  capture: { ...SETTLED, placements: Number.MAX_SAFE_INTEGER, depth: 2 },
  delivery: { ...SETTLED, placements: Number.MAX_SAFE_INTEGER, depth: 2 },
};

/**
 * Prepares collision observation between consecutive output instants.
 *
 * Cuts and declared breaks end continuity. The subject must place synchronously.
 */
function prepareMotion(
  props: Parameters<typeof inspectFilmProduction>[0],
  layersAt: (
    seconds: number,
  ) => AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"],
): AutoMovieRenderInspection.IPlacedSceneCollisionMotionProps | undefined {
  const { production, geometry, sample, fps } = props;
  if (sample.place === undefined || fps === undefined || fps <= 0)
    return undefined;
  const seconds: number = sample.time.filmTime;
  // The output index at or after this second, from the delivery schedule when
  // known; otherwise rounded up past binary rounding of seconds * fps.
  const index: number =
    sample.time.outputFrame ?? Math.ceil(seconds * fps - 2 ** -20);
  const from: number = (index - 1) / fps;
  const playback: IAutoMovieRenderFilmProduction["playback"] =
    production.playback;
  const classified: ReturnType<
    typeof AutoMovieEnginePlayback.classifyAutoMoviePlaybackBoundary
  > | null =
    playback === undefined || from < 0
      ? null
      : AutoMovieEnginePlayback.classifyAutoMoviePlaybackBoundary({
          sequence: playback.sequence,
          timeline: playback.timeline,
          before: from,
          after: seconds,
          ...(playback.discontinuities === undefined
            ? {}
            : { discontinuities: playback.discontinuities }),
        });
  const relation: string =
    classified === null
      ? "continuous"
      : classified.success
        ? classified.boundary
        : "unavailable";
  return {
    time: sample.time,
    fromSeconds: Math.max(0, from),
    continuous: relation !== "cut" && relation !== "discontinuity",
    place: sample.place,
    layers: layersAt,
    geometry,
    limits: MOTION_LIMITS[sample.mode],
  };
}
