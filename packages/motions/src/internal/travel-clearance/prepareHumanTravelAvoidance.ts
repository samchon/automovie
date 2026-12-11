import {
  AutoMovieEngineBuiltRoute,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionCrowd,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieCrowdAgent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanTravelAvoidance,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { half as shoulderRadius } from "../gait-admission/human-crowd/half";
import { WALK_ROOT_REFERENCE_HIP } from "../locomotion/WALK_ROOT_REFERENCE_HIP";
import { WALK_ROOT_SWAY } from "../locomotion/WALK_ROOT_SWAY";
import type { IWalkPath } from "../walk-footprints/IWalkPath";
import { prepareWalkPath } from "../walk-footprints/prepareWalkPath";
import type { IHumanTravelClearance } from "./IHumanTravelClearance";
import type { IHumanTravelDisplay } from "./IHumanTravelDisplay";
import type { IHumanTravelObstacle } from "./IHumanTravelObstacle";
import type { IPreparedHumanTravelAvoidance } from "./IPreparedHumanTravelAvoidance";
import { measureHumanTravelClearance } from "./measureHumanTravelClearance";
import { prepareHumanTravelDisc } from "./prepareHumanTravelDisc";
import { prepareHumanTravelSolid } from "./prepareHumanTravelSolid";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Keep authored marks when their planned way is clear. Where it approaches
 * a moving peer or an obstacle, submit both passing sides to the engine's
 * single-agent ORCA steering with those trajectories as prescribed obstacles.
 * The gait places its ordinary footfalls on the better-clearance route.
 */
export function prepareHumanTravelAvoidance<P extends Omit<IAutoMovieMotionHumanWalkParams, "pace">>(
  context: IAutoMovieMotionHumanActionContext<P>,
  speed: number,
): IPreparedHumanTravelAvoidance<P> | undefined {
  const { params, offset: start, entry, body }: IAutoMovieMotionHumanActionContext<P> = context;
  const avoid: IAutoMovieMotionHumanTravelAvoidance | undefined = params.avoid;
  if (avoid === undefined || speed <= 0) return undefined;
  // Add a provisional passing margin of 12 cm beyond each shoulder.
  const margin: number = 0.12;
  const radius: number = avoid.clearance ?? shoulderRadius({ body }) + margin;
  HumanMotionBound.above("avoid.clearance", radius, 0, "m");
  // The prepared pelvis oscillates to either side of the footstep centreline.
  // Reserve its maximum sway in a route proposed to clear an obstacle.
  const steeringRadius: number = radius + WALK_ROOT_SWAY * body.measure.hipHeight / WALK_ROOT_REFERENCE_HIP;
  const obstacles: IHumanTravelObstacle[] = [];
  for (const [i, obstacle] of (avoid.obstacles ?? []).entries()) {
    HumanMotionBound.above(`avoid.obstacles[${i}].radius`, obstacle.radius, 0, "m");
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
        peer.knots ?? [],
      ));
  for (const obstacle of context.obstacles())
    if (closed(obstacle)) obstacles.push(prepareHumanTravelSolid(obstacle));
  if (obstacles.length === 0) return undefined;

  const feet = entry.feet;
  const from: IAutoMovieVector3 = {
    x: (feet.left.ankle.x + feet.right.ankle.x) / 2,
    y: 0,
    z: (feet.left.ankle.z + feet.right.ankle.z) / 2,
  };
  const goals: readonly IAutoMovieVector3[] = [...(params.via ?? []), params.to];
  const path: IWalkPath = prepareWalkPath([from, ...goals]);
  if (path.length === 0) return undefined;
  const step: number = 1 / 60;
  return {
    select<Plan>(
      prepare: (route: IAutoMovieMotionHumanActionContext<P>) => Plan,
      read: (plan: Plan) => IHumanTravelDisplay,
    ): Plan {
      let best: IShownTravelPlan<Plan> | undefined;
      let blocked: HumanMotionAbort | undefined;
      let witness: IHumanTravelClearance;
      try {
        const plan: Plan = prepare(context);
        const shown: IHumanTravelClearance | undefined = measure(read(plan));
        if (shown === undefined || shown.gap >= 0) return plan;
        best = { plan, shown };
        witness = shown;
      } catch (error) {
        if (!(isHumanMotionAbort(error)) || error.axis !== "path") throw error;
        const nominal: IHumanTravelClearance | undefined = clearance(path);
        if (nominal === undefined || nominal.gap >= 0) throw error;
        blocked = error;
        witness = nominal;
      }
      for (const via of detours(witness)) {
        const route: IAutoMovieMotionHumanActionContext<P> = {
          ...context, params: { ...params, via },
        };
        try {
          const plan: Plan = prepare(route);
          const shown: IHumanTravelClearance | undefined = measure(read(plan));
          if (shown === undefined || shown.gap >= 0) return plan;
          if (best === undefined || shown.gap > best.shown.gap)
            best = { plan, shown };
        } catch (error) {
          // A speculative route can be unperformable under another law.
          if (!(isHumanMotionAbort(error)) || error.structural)
            throw error;
        }
      }
      if (best === undefined) throw blocked!;
      warn(best.shown);
      return best.plan;
    },
  };

  function detours(witness: IHumanTravelClearance): IAutoMovieVector3[][] {
    const obstacle: IHumanTravelObstacle = witness.obstacle;
    const center: IAutoMovieVector3 = obstacle.center(witness.time);
    const travel: number = path.nearest(witness.point);
    const room: number = steeringRadius + obstacle.radius;
    const heading: number = path.prepareHeading(room)(travel) * Math.PI / 180;
    const asideX: number = Math.cos(heading) * room;
    const asideZ: number = -Math.sin(heading) * room;
    // Use each authored occurrence's arc length. A prior visit to the same
    // coordinates can belong to an earlier section of the route.
    const after: number = path.knots.findIndex((length, index): boolean => index > 0 && length >= travel);
    const slot: number = after === -1 ? goals.length - 1 : after - 1;
    const finish: number = start + (path.length + 2 * room) / speed + AutoMovieEngineMotionCrowd.HORIZON;
    const steering: readonly IAutoMovieCrowdAgent.IObstacle[] =
      obstacles.map((known): IAutoMovieCrowdAgent.IObstacle => known.obstacle);
    const candidates: ITravelDetour[] = [];
    for (const side of [-1, 1] as const) {
      const guide: IAutoMovieVector3 = {
        x: center.x + side * asideX, y: 0, z: center.z + side * asideZ,
      };
      const agent: IAutoMovieCrowdAgent = {
        at: from,
        goal: [...goals.slice(0, slot), guide, ...goals.slice(slot)],
        radius: steeringRadius,
        speed,
        start,
      };
      const [steered] = AutoMovieEngineMotionCrowd.steer({ agents: [agent], obstacles: steering, start, end: finish, step }).trajectories;
      const traced: IAutoMovieVector3[] = [from];
      const count: number = Math.ceil((finish - start) / step);
      for (let i: number = 1; i <= count; ++i) {
        const point: IAutoMovieVector3 = steered!.at(Math.min(finish, start + i * step)).position;
        if (floorDistance(point, traced.at(-1)!) > AutoMovieEngineFilmTolerance.RIGID)
          traced.push(point);
      }
      if (floorDistance(traced.at(-1)!, params.to) <= AutoMovieEngineFilmTolerance.RIGID)
        traced[traced.length - 1] = { ...params.to, y: 0 };
      else traced.push({ ...params.to, y: 0 });
      const marks: IAutoMovieVector3[] = AutoMovieEngineBuiltRoute.simplify(
        traced,
        AutoMovieEngineFilmTolerance.RIGID,
        staticShortcut,
      ).slice(1, -1);
      for (const via of [marks, ...(marks.length < traced.length - 2 ? [traced.slice(1, -1)] : [])]) {
        const routed: IWalkPath = prepareWalkPath([from, ...via, params.to]);
        const measured: IHumanTravelClearance | undefined = clearance(routed);
        if (measured !== undefined) candidates.push({ via, gap: measured.gap });
      }
    }
    return candidates.sort((a, b): number => b.gap - a.gap)
      .map(({ via }): IAutoMovieVector3[] => via);
  }

  function measure({ read, end, knots }: IHumanTravelDisplay): IHumanTravelClearance | undefined {
    return measureHumanTravelClearance(
      (t: number): IAutoMovieVector3 => ({ ...read(t - start), y: 0 }),
      start, start + end, step, obstacles, radius,
      knots.map((time: number): number => time + start),
    );
  }

  function warn(shown: IHumanTravelClearance | undefined): void {
    if (shown === undefined || shown.gap >= 0) return;
    context.notice?.(toHumanMotionError({
      kind: "reach",
      axis: "avoid.clearance",
      value: shown.gap,
      reason: `the displayed route needs ${(-shown.gap).toFixed(2)} m more clearance from ${shown.obstacle.subject} near ${shown.time.toFixed(2)} s`,
      fix: "give the paths more room, stagger their starts, or request a smaller personal radius",
    }, shown.time, shown.point, "warning"));
  }

  function clearance(route: IWalkPath): IHumanTravelClearance | undefined {
    return measureHumanTravelClearance(
      (t: number): IAutoMovieVector3 => route.at((t - start) * speed),
      start, start + route.length / speed, step, obstacles, radius,
      route.knots.map((length: number): number => start + length / speed),
    );
  }

  function staticShortcut(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return obstacles.every((barrier: IHumanTravelObstacle): boolean => {
      if (barrier.knots !== undefined) return true;
      const share: number = barrier.closest(a, b, start, start);
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(a, b)(share);
      return barrier.distance(point, start) >= steeringRadius;
    });
  }

  function closed(obstacle: IAutoMovieMotionHumanObstacle): boolean {
    // Existing aperture admission continues to own the passages through
    // authored openings. Use the solid footprint for a closed wall only.
    return obstacle.bottom < body.measure.stature && obstacle.top > 0 &&
      obstacle.footprint.length >= 3 && obstacle.motion === undefined &&
      (obstacle.apertures?.length ?? 0) === 0;
  }
}

function floorDistance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/** A prepared travel plan with its measured displayed clearance. */
interface IShownTravelPlan<Plan> {
  plan: Plan;
  shown: IHumanTravelClearance;
}

/** A detour's waypoints and measured gap. */
interface ITravelDetour {
  via: IAutoMovieVector3[];
  gap: number;
}
