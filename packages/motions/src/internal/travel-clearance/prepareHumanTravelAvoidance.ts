import { AutoMovieEngineMotionCrowd } from "@automovie/engine";
import type {
  IAutoMovieCrowdAgent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanTravelAvoidance,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { half as shoulderRadius } from "../gait-admission/human-crowd/half";
import type { IWalkPath } from "../walk-footprints/IWalkPath";
import { prepareWalkPath } from "../walk-footprints/prepareWalkPath";
import type { IHumanTravelClearance } from "./IHumanTravelClearance";
import type { IHumanTravelObstacle } from "./IHumanTravelObstacle";
import type { IPreparedHumanTravelAvoidance } from "./IPreparedHumanTravelAvoidance";
import { measureHumanTravelClearance } from "./measureHumanTravelClearance";
import { prepareHumanTravelDisc } from "./prepareHumanTravelDisc";
import { prepareHumanTravelSolid } from "./prepareHumanTravelSolid";

/**
 * Keep authored marks when their planned way is clear. Where it approaches
 * a moving peer or an obstacle, submit both passing sides to the engine's
 * single-agent ORCA steering with those trajectories as prescribed obstacles.
 * The gait places its ordinary footfalls on the better-clearance route.
 */
export function prepareHumanTravelAvoidance<P extends Omit<IAutoMovieMotionHumanWalkParams, "pace">>(
  context: IAutoMovieMotionHumanActionContext<P>,
  speed: number,
): IPreparedHumanTravelAvoidance<P> {
  const { params, offset: start, entry, body }: IAutoMovieMotionHumanActionContext<P> = context;
  const avoid: IAutoMovieMotionHumanTravelAvoidance | undefined = params.avoid;
  if (avoid === undefined || speed <= 0) return { context };
  // Add a provisional passing margin of 12 cm beyond each shoulder.
  const margin: number = 0.12;
  const radius: number = avoid.clearance ?? shoulderRadius({ body }) + margin;
  AutoMovieMotionHumanRefusal.Bound.above("avoid.clearance", radius, 0, "m");
  const obstacles: IHumanTravelObstacle[] = [];
  for (const [i, obstacle] of (avoid.obstacles ?? []).entries()) {
    AutoMovieMotionHumanRefusal.Bound.above(`avoid.obstacles[${i}].radius`, obstacle.radius, 0, "m");
    obstacles.push(prepareHumanTravelDisc(
      `obstacle ${i + 1}`, obstacle.radius, (): IAutoMovieVector3 => obstacle.at,
    ));
  }
  if (avoid.subjects !== undefined)
    for (const peer of context.prepareTravelPeers?.(avoid.subjects) ?? [])
      obstacles.push(prepareHumanTravelDisc(
        peer.subject,
        shoulderRadius(peer) + margin,
        (t: number): IAutoMovieVector3 => peer.root(t).position,
      ));
  for (const obstacle of context.obstacles())
    if (closed(obstacle)) obstacles.push(prepareHumanTravelSolid(obstacle));
  if (obstacles.length === 0) return { context };

  const feet = entry.feet;
  const from: IAutoMovieVector3 = {
    x: (feet.left.ankle.x + feet.right.ankle.x) / 2,
    y: 0,
    z: (feet.left.ankle.z + feet.right.ankle.z) / 2,
  };
  const goals: readonly IAutoMovieVector3[] = [...(params.via ?? []), params.to];
  const path: IWalkPath = prepareWalkPath([from, ...goals]);
  if (path.length === 0) return { context };
  const step: number = 1 / 60;
  const original: IHumanTravelClearance | undefined = clearance(path);
  if (original === undefined || original.gap >= 0) return { context, inspect };
  const obstacle: IHumanTravelObstacle = original.obstacle;
  const center: IAutoMovieVector3 = obstacle.center(original.time);
  const travel: number = path.nearest(original.point);
  const room: number = radius + obstacle.radius;
  const heading: number = path.prepareHeading(room)(travel) * Math.PI / 180;
  const asideX: number = Math.cos(heading) * room;
  const asideZ: number = -Math.sin(heading) * room;
  const after: number = goals.findIndex((point): boolean => path.nearest(point) >= travel);
  const slot: number = after === -1 ? goals.length - 1 : after;
  const finish: number = start + (path.length + 2 * room) / speed + AutoMovieEngineMotionCrowd.HORIZON;
  const steering: readonly IAutoMovieCrowdAgent.IObstacle[] =
    obstacles.map((known): IAutoMovieCrowdAgent.IObstacle => known.obstacle);
  let best: IHumanTravelClearance = original;
  let via: IAutoMovieVector3[] | undefined;
  for (const side of [-1, 1] as const) {
    const guide: IAutoMovieVector3 = {
      x: center.x + side * asideX, y: 0, z: center.z + side * asideZ,
    };
    const agent: IAutoMovieCrowdAgent = {
      at: from,
      goal: [...goals.slice(0, slot), guide, ...goals.slice(slot)],
      radius,
      speed,
      start,
    };
    const [steered] = AutoMovieEngineMotionCrowd.steer({ agents: [agent], obstacles: steering, start, end: finish }).trajectories;
    const marks: IAutoMovieVector3[] = [];
    // Retain at most one key per shoulder radius of advance; the step planner
    // smooths the resulting leg headings and owns the exact destination.
    let kept: IAutoMovieVector3 = from;
    const count: number = Math.ceil((finish - start) / step);
    for (let i: number = 1; i <= count; ++i) {
      const point: IAutoMovieVector3 = steered!.at(Math.min(finish, start + i * step)).position;
      if (Math.hypot(point.x - kept.x, point.z - kept.z) < radius) continue;
      if (Math.hypot(point.x - params.to.x, point.z - params.to.z) < radius) break;
      kept = point;
      marks.push(point);
    }
    const routed: IWalkPath = prepareWalkPath([from, ...marks, params.to]);
    const measured: IHumanTravelClearance | undefined = clearance(routed);
    if (measured !== undefined && measured.gap > best.gap) {
      best = measured;
      via = marks;
    }
  }
  return {
    context: via === undefined ? context : { ...context, params: { ...params, via } },
    inspect,
  };

  function inspect(
    read: (t: number) => Pick<IAutoMovieVector3, "x" | "z">,
    end: number,
  ): void {
    const shown: IHumanTravelClearance | undefined = measureHumanTravelClearance(
      (t: number): IAutoMovieVector3 => ({ ...read(t - start), y: 0 }),
      start, start + end, step, obstacles, radius,
    );
    if (shown === undefined || shown.gap >= 0) return;
    context.notice?.({
      kind: "reach",
      axis: "avoid.clearance",
      value: shown.gap,
      reason: `the displayed route needs ${(-shown.gap).toFixed(2)} m more clearance from ${shown.obstacle.subject} near ${shown.time.toFixed(2)} s`,
      fix: "give the paths more room, stagger their starts, or request a smaller personal radius",
    }, { filmTime: shown.time, point: shown.point });
  }

  function clearance(route: IWalkPath): IHumanTravelClearance | undefined {
    return measureHumanTravelClearance(
      (t: number): IAutoMovieVector3 => route.at((t - start) * speed),
      start, start + route.length / speed, step, obstacles, radius,
    );
  }

  function closed(obstacle: IAutoMovieMotionHumanObstacle): boolean {
    // Existing aperture admission continues to own the passages through
    // authored openings. Use the solid footprint for a closed wall only.
    return obstacle.bottom < body.measure.stature && obstacle.top > 0 &&
      obstacle.footprint.length >= 3 && obstacle.motion === undefined &&
      (obstacle.apertures?.length ?? 0) === 0;
  }
}
