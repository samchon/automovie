import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsBallSweep } from "../../services/AutoMoviePhysicsBallSweep";
import { prepareLooseSweepObstacles } from "./prepareLooseSweepObstacles";

/**
 * Prepare a conservative-advancement straight-line swept-ball clearance reader
 * at one posed instant against rigid link solids, static world-bounded
 * obstacles, and deformable simplicial loose parts.
 *
 * Advances along `[from, to]` by at least `slack` and by the certified nearest
 * signed distance to all active obstacles (Mirtich 1996 / Schwarzer et al.
 * conservative advancement). The last `slack` of each free step is excluded
 * from `safeFraction` so endpoint rounding cannot overstate clearance.
 */
export function prepareBallSweep(
  props: AutoMoviePhysicsBallSweep.IProps,
): AutoMoviePhysicsBallSweep.Reader {
  const { slack, distances, solids, loose } = props;
  // Keep a request-scoped copy so probe writes never mutate the caller's pose buffer.
  const places: Float64Array = new Float64Array(props.places);
  const prepared: NonNullable<Parameters<typeof prepareLooseSweepObstacles>[2]> = new Map();
  return (line: AutoMoviePhysicsBallSweep.ILine): AutoMoviePhysicsBallSweep.ISweep => {
    const { from, to, probe, excluded, allowed, ignoreEndTouch } = line;
    const { link, pairOffset, radius } = probe;
    const minX: number = Math.min(from.x, to.x);
    const maxX: number = Math.max(from.x, to.x);
    const minY: number = Math.min(from.y, to.y);
    const maxY: number = Math.max(from.y, to.y);
    const minZ: number = Math.min(from.z, to.z);
    const maxZ: number = Math.max(from.z, to.z);

    function readDistances(
      { x, y, z }: IAutoMovieVector3,
      pairs: readonly number[],
    ): readonly number[] {
      const base: number = 7 * link;
      places[base] = x;
      places[base + 1] = y;
      places[base + 2] = z;
      return distances(places, slack, pairs).value.map(
        (reading) => reading?.distance ?? Infinity,
      );
    }

    const near: number[] = [];
    for (let solidIndex: number = 0; solidIndex < solids.length; ++solidIndex) {
      const solid: AutoMoviePhysicsBallSweep.ISolidObstacle = solids[solidIndex]!;
      if (allowed?.has(solid.id)) continue;
      if (solid.body !== undefined) {
        if (solid.active === false || excluded?.has(solid.body)) continue;
      } else if (solid.bounds !== undefined) {
        const { min, max } = solid.bounds;
        if (
          min.x - radius > maxX ||
          max.x + radius < minX ||
          min.y - radius > maxY ||
          max.y + radius < minY ||
          min.z - radius > maxZ ||
          max.z + radius < minZ
        )
          continue;
      }
      near.push(pairOffset + solidIndex);
    }

    if (near.length === 0 && loose.length === 0) return { type: "clear" };

    // An obstacle touched only at the sweep endpoint lies within (-2 * slack, 0)
    // of the inflated ball (supporting surface at the endpoint).
    const standsAtEnd = (distance: number): boolean =>
      distance < 0 && distance > -2 * slack;

    let met: readonly number[] = near;
    let soft: ReturnType<typeof prepareLooseSweepObstacles> | undefined;
    if (ignoreEndTouch) {
      if (near.length > 0) {
        const endDistances: readonly number[] = readDistances(to, near);
        met = near.filter((_, i): boolean => !standsAtEnd(endDistances[i]!));
      }
      if (met.length === 0 && loose.length === 0) return { type: "clear" };
    }

    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
    const length: number = AutoMovieGeometryVector3.length(way);
    const share = (metres: number): number =>
      length === 0 ? 0 : metres / length;

    let free: number = 0;
    // 1-Lipschitz per-obstacle distance lower bounds along the straight sweep:
    // at parameter `m`, obstacle `i` cannot reach `< 0` before `safeUntil[i]`.
    // Obstacles with `safeUntil[i] > length` are permanently cleared (`Infinity`).
    const solidSafeUntil: Float64Array = new Float64Array(met.length);
    let looseSafeUntil: Float64Array | undefined;
    const dueSolids: number[] = [];
    const dueSolidIndices: number[] = [];
    for (let metres: number = 0; ;) {
      let stepBound: number = Infinity;
      const at: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        from,
        way,
        share(metres),
      );
      const queryCutoff: number = metres + slack;
      if (met.length > 0) {
        dueSolids.length = 0;
        dueSolidIndices.length = 0;
        for (let i: number = 0; i < met.length; ++i) {
          const until: number = solidSafeUntil[i]!;
          if (until === Infinity) continue;
          if (until <= queryCutoff) {
            dueSolids.push(met[i]!);
            dueSolidIndices.push(i);
          } else {
            const margin: number = until - metres;
            if (margin < stepBound) stepBound = margin;
          }
        }
        if (dueSolids.length > 0) {
          const readings: readonly number[] = readDistances(at, dueSolids);
          let hitDistance: number = Infinity;
          let hitObstacle: string = "";
          for (let k: number = 0; k < readings.length; ++k) {
            const one: number = readings[k]!;
            const idx: number = dueSolidIndices[k]!;
            if (one < hitDistance) {
              hitDistance = one;
              hitObstacle = solids[met[idx]! - pairOffset]!.id;
            }
            if (one >= 0) {
              const until: number = metres + one;
              solidSafeUntil[idx] = until > length ? Infinity : until;
              if (one < stepBound) stepBound = one;
            }
          }
          if (hitDistance < 0)
            return metres === 0
              ? { type: "initial-overlap", obstacle: hitObstacle }
              : {
                  type: "hit",
                  obstacle: hitObstacle,
                  safeFraction: share(free),
                  unsafeFraction: share(metres),
                };
        }
      }
      // The rigid result has priority. Do not index or even visit a loose
      // obstacle until the first rigid check leaves the line undecided.
      if (!soft) {
        const active = loose.filter((part) =>
          !allowed?.has(part.id) && (part.body === undefined || !excluded?.has(part.body)),
        );
        soft = active.length
          ? prepareLooseSweepObstacles(active, { from, to, ball: radius }, prepared)
          : [];
        if (ignoreEndTouch) soft = soft.filter(({ distance }) => !standsAtEnd(distance(to)));
        if (!met.length && !soft.length) return { type: "clear" };
        if (soft.length) looseSafeUntil = new Float64Array(soft.length);
      }
      if (looseSafeUntil) {
        let hitDistance: number = Infinity;
        let hitObstacle: string = "";
        for (let i: number = 0; i < soft.length; ++i) {
          const until: number = looseSafeUntil[i]!;
          if (until === Infinity) continue;
          if (until > queryCutoff) {
            const margin: number = until - metres;
            if (margin < stepBound) stepBound = margin;
            continue;
          }
          const part = soft[i]!;
          const one: number = part.distance(at);
          if (one < hitDistance) {
            hitDistance = one;
            hitObstacle = part.id;
          }
          if (one >= 0) {
            const nextUntil: number = metres + one;
            looseSafeUntil[i] = nextUntil > length ? Infinity : nextUntil;
            if (one < stepBound) stepBound = one;
          }
        }
        if (hitDistance < 0)
          return metres === 0
            ? { type: "initial-overlap", obstacle: hitObstacle }
            : {
                type: "hit",
                obstacle: hitObstacle,
                safeFraction: share(free),
                unsafeFraction: share(metres),
              };
      }
      if (metres >= length) return { type: "clear" };
      const next: number = Math.min(length, metres + Math.max(stepBound, slack));
      // Keep the last `slack` free of the certified prefix claim in case endpoint
      // rounding moves the step end into an obstacle.
      free = Math.max(metres, next - slack);
      metres = next;
    }
  };
}
