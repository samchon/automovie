import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { motionManner } from "../phase-clock/motionManner";
import type { IPreparedSwimPath } from "./IPreparedSwimPath";
import { BUTTERFLY_V50_SPEED } from "./butterfly/BUTTERFLY_V50_SPEED";
import { butterflyPeriod } from "./butterfly/butterflyPeriod";
import { prepareSurfaceStroke } from "./prepareSurfaceStroke";
import { readSurfaceSwimPeriod } from "./readSurfaceSwimPeriod";
import { readSurfaceSwimStrokeLength } from "./readSurfaceSwimStrokeLength";
import { requireSurfaceSwimWater } from "./requireSurfaceSwimWater";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/**
 * Bind authored waypoints to the native straight crawl or butterfly stroke.
 *
 * Tempo scales the cycle clock and divides the speed by the same value. A
 * crawl covers the swimmer's stroke length a cycle, which skill sets and the
 * seed never moves, so its cycle count never depends on the seed.
 * Butterfly is admitted only at the measured V50 pace.
 */
export function prepareBaseSwimPath(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwim,
  path: readonly IAutoMovieVector3[],
): IAutoMovieResult<IPreparedSwimPath, IAutoMovieMotionError, null> {
  const prepared = readHumanValidation(context, () => bind(context, props, path));
  return prepared.success ? prepared.value : prepared;
}

function bind(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwim,
  path: readonly IAutoMovieVector3[],
): IAutoMovieResult<IPreparedSwimPath, IAutoMovieMotionError, null> {
  const { body, entry } = context;
  const { water: declaredWater, stroke } = props;
  const water: number = requireSurfaceSwimWater(declaredWater);
  const surface: boolean = stroke === "frontCrawl" || stroke === "butterfly";
  if (!surface || entry.base.kind !== "immersed")
    throw createHumanMotionAbort({
      kind: "base",
      axis: surface ? "base" : "path",
      value: surface ? entry.base.kind : stroke,
      reason: "the straight path requires an immersed crawl or butterfly stroke",
      fix: "start already immersed and use frontCrawl or butterfly",
    });
  const last: IAutoMovieVector3 | undefined = path.at(-1);
  if (last === undefined) refuse(path, "the path has no destination");
  const bones = preparePoseBones(body, ["hips"]);
  const resolve = prepareResolveHumanPosture(body, ["hips"]);
  const hips: IAutoMovieVector3 =
    bones(entry.pose)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const distance: number = Math.hypot(last.x - hips.x, last.z - hips.z);
  const metresPerCycle: number = stroke === "butterfly"
    ? BUTTERFLY_V50_SPEED * butterflyPeriod(1)
    : readSurfaceSwimStrokeLength(context).value;
  const cycles: number = Math.round(distance / metresPerCycle);
  if (
    cycles < 1 ||
    Math.abs(distance - cycles * metresPerCycle) > AutoMovieEngineFilmTolerance.SITE
  )
    refuse(distance, "the terminal point must finish a whole number of stroke cycles");

  const { tempo } = motionManner(context, undefined);
  // The crawl's speed is its stroke length over this swimmer's cycle.
  const secondsPerMetre: number = stroke === "butterfly"
    ? tempo / BUTTERFLY_V50_SPEED
    : (readSurfaceSwimPeriod(context, true).value * tempo) / metresPerCycle;
  const planned = prepareSurfaceStroke({
    ...context,
    // The path starts at the displayed hips. Without a previous stroke, the
    // surface producer takes its horizontal origin from the entry posture.
    entry: {
      ...entry,
      posture: {
        ...entry.posture,
        root: { ...entry.posture.root, x: hips.x, z: hips.z },
      },
    },
    params: { kind: stroke, water, count: cycles },
  });
  if (!planned.success) return { ...planned, value: null };
  const motion = planned.value;
  if (AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(at(0), hips),
  ) > AutoMovieEngineFilmTolerance.SITE)
    refuse(hips, "the displayed hips must enter at the stroke's surface depth");
  let preceding: number = 0;
  for (const [index, point] of path.entries()) {
    const time: number = Math.hypot(point.x - hips.x, point.z - hips.z) * secondsPerMetre;
    if (
      preceding >= time ||
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(at(Math.min(time, motion.end)), point),
      ) > AutoMovieEngineFilmTolerance.SITE
    )
      refuse(point, `waypoint ${index + 1} falls off the straight surface stroke`);
    preceding = time;
  }
  return { ...planned, value: { motion, measure: { cycles, duration: motion.end } } };

  function at(time: number): IAutoMovieVector3 {
    return bones(
      resolve(motion.posture(time)).pose,
    )[AutoMovieEngineBoneIndex.hips]!
      .worldPosition;
  }
  function refuse(value: unknown, reason: string): never {
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "path",
      value,
      reason,
      fix: "give forward waypoints at the surface stroke depth and end on a whole cycle",
    });
  }
}
