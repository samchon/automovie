import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsBallSweep } from "../../services/AutoMoviePhysicsBallSweep";
import { lowerSum } from "./lowerSum";
import { prepareLooseSweepObstacles } from "./prepareLooseSweepObstacles";
import { upperSum } from "./upperSum";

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
  if (slack <= 0) throw new RangeError("Sweeping a ball requires positive slack.");
  // Keep a request-scoped copy so probe writes never mutate the caller's pose buffer.
  const places: Float64Array = new Float64Array(props.places);
  const prepared: NonNullable<Parameters<typeof prepareLooseSweepObstacles>[2]> = new Map();
  // Reusable request-local scratch buffers so sweeps allocate zero per-step arrays/vectors.
  const near: number[] = [];
  const activeSolids = solids.length > 0 ? new Int32Array(solids.length) : null;
  const activeSolidUntil = solids.length > 0 ? new Float64Array(solids.length) : null;
  const dueSolids: number[] = [];
  const dueSolidSlots: number[] = [];
  const activeLoose: Int32Array | null =
    loose.length > 0 ? new Int32Array(loose.length) : null;
  const activeLooseUntil: Float64Array | null =
    loose.length > 0 ? new Float64Array(loose.length) : null;
  const atPoint: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  const endTouchLimit: number = -2 * slack;

  return (line: AutoMoviePhysicsBallSweep.ILine): AutoMoviePhysicsBallSweep.ISweep => {
    const { from, to, probe, excluded, allowed, ignoreEndTouch } = line;
    const { link, pairOffset, radius } = probe;
    const base: number = 7 * link;
    const minX: number = Math.min(from.x, to.x);
    const maxX: number = Math.max(from.x, to.x);
    const minY: number = Math.min(from.y, to.y);
    const maxY: number = Math.max(from.y, to.y);
    const minZ: number = Math.min(from.z, to.z);
    const maxZ: number = Math.max(from.z, to.z);

    near.length = 0;
    for (let solidIndex: number = 0; solidIndex < solids.length; ++solidIndex) {
      const solid: AutoMoviePhysicsBallSweep.ISolidObstacle = solids[solidIndex]!;
      if (allowed?.has(solid.id)) continue;
      if (solid.body !== undefined) {
        if (solid.active === false || excluded?.has(solid.body)) continue;
      } else if (solid.bounds !== undefined) {
        const { min, max } = solid.bounds;
        if (
          lowerSum(min.x, -radius) > maxX ||
          upperSum(max.x, radius) < minX ||
          lowerSum(min.y, -radius) > maxY ||
          upperSum(max.y, radius) < minY ||
          lowerSum(min.z, -radius) > maxZ ||
          upperSum(max.z, radius) < minZ
        )
          continue;
      }
      near.push(pairOffset + solidIndex);
    }

    if (near.length === 0 && loose.length === 0) return { type: "clear" };

    let activeSolidCount: number = near.length;
    if (ignoreEndTouch && activeSolidCount > 0) {
      places[base] = to.x;
      places[base + 1] = to.y;
      places[base + 2] = to.z;
      const endReadings = distances(places, slack, near).value;
      let write: number = 0;
      for (let i: number = 0; i < activeSolidCount; ++i) {
        const d: number = endReadings[i]?.distance ?? Infinity;
        if (!(d < 0 && d > endTouchLimit)) {
          activeSolids![write] = near[i]!;
          activeSolidUntil![write] = 0;
          ++write;
        }
      }
      activeSolidCount = write;
      if (activeSolidCount === 0 && loose.length === 0) return { type: "clear" };
    } else {
      for (let i: number = 0; i < activeSolidCount; ++i) {
        activeSolids![i] = near[i]!;
        activeSolidUntil![i] = 0;
      }
    }

    const wayX: number = to.x - from.x;
    const wayY: number = to.y - from.y;
    const wayZ: number = to.z - from.z;
    const length: number = AutoMovieGeometryMath.hypot(wayX, wayY, wayZ);

    let free: number = 0;
    let soft: ReturnType<typeof prepareLooseSweepObstacles> | undefined;
    let activeLooseCount: number = 0;
    for (let metres: number = 0; ;) {
      let stepBound: number = Infinity;
      const fraction: number = length === 0 ? 0 : metres / length;
      const ax: number = from.x + wayX * fraction;
      const ay: number = from.y + wayY * fraction;
      const az: number = from.z + wayZ * fraction;
      const queryCutoff: number = upperSum(metres, slack);
      if (activeSolidCount > 0) {
        dueSolids.length = 0;
        dueSolidSlots.length = 0;
        for (let i: number = 0; i < activeSolidCount; ++i) {
          const until: number = activeSolidUntil![i]!;
          if (until <= queryCutoff) {
            dueSolids.push(activeSolids![i]!);
            dueSolidSlots.push(i);
          } else {
            const margin: number = lowerSum(until, -metres);
            if (margin < stepBound) stepBound = margin;
          }
        }
        if (dueSolids.length > 0) {
          places[base] = ax;
          places[base + 1] = ay;
          places[base + 2] = az;
          const readings = distances(places, slack, dueSolids).value;
          let hitDistance: number = Infinity;
          let hitObstacle: string = "";
          let clearedAny: boolean = false;
          for (let k: number = 0; k < readings.length; ++k) {
            const one: number = readings[k]?.distance ?? Infinity;
            const slot: number = dueSolidSlots[k]!;
            if (one < hitDistance) {
              hitDistance = one;
              hitObstacle = solids[activeSolids![slot]! - pairOffset]!.id;
            }
            if (one >= 0) {
              const until: number = lowerSum(metres, one);
              if (until > length) {
                activeSolidUntil![slot] = Infinity;
                clearedAny = true;
              } else {
                activeSolidUntil![slot] = until;
                if (one < stepBound) stepBound = one;
              }
            }
          }
          if (hitDistance < 0)
            return metres === 0
              ? { type: "initial-overlap", obstacle: hitObstacle }
              : {
                  type: "hit",
                  obstacle: hitObstacle,
                  safeFraction: length === 0 ? 0 : free / length,
                  unsafeFraction: fraction,
                };
          if (clearedAny) {
            let write: number = 0;
            for (let i: number = 0; i < activeSolidCount; ++i) {
              const until: number = activeSolidUntil![i]!;
              if (until === Infinity) continue;
              if (write !== i) {
                activeSolids![write] = activeSolids![i]!;
                activeSolidUntil![write] = until;
              }
              ++write;
            }
            activeSolidCount = write;
          }
        }
      }
      // The rigid result has priority. Do not index or even visit a loose
      // obstacle until the first rigid check leaves the line undecided.
      if (soft === undefined) {
        if (loose.length === 0) {
          soft = EMPTY_LOOSE;
        } else {
          soft = prepareLooseSweepObstacles(loose, { from, to, ball: radius }, prepared, line);
          for (let i: number = 0; i < soft.length; ++i) {
            if (ignoreEndTouch) {
              const d: number = soft[i]!.distance(to);
              if (d < 0 && d > endTouchLimit) continue;
            }
            activeLoose![activeLooseCount] = i;
            activeLooseUntil![activeLooseCount++] = 0;
          }
        }
        if (activeSolidCount === 0 && activeLooseCount === 0)
          return { type: "clear" };
      }
      if (activeLooseCount > 0) {
        atPoint.x = ax;
        atPoint.y = ay;
        atPoint.z = az;
        let hitDistance: number = Infinity;
        let hitObstacle: string = "";
        let clearedAny: boolean = false;
        for (let i: number = 0; i < activeLooseCount; ++i) {
          const until: number = activeLooseUntil![i]!;
          if (until > queryCutoff) {
            const margin: number = lowerSum(until, -metres);
            if (margin < stepBound) stepBound = margin;
            continue;
          }
          const part = soft[activeLoose![i]!]!;
          const one: number = part.distance(atPoint);
          if (one < hitDistance) {
            hitDistance = one;
            hitObstacle = part.id;
          }
          if (one >= 0) {
            const nextUntil: number = lowerSum(metres, one);
            if (nextUntil > length) {
              activeLooseUntil![i] = Infinity;
              clearedAny = true;
            } else {
              activeLooseUntil![i] = nextUntil;
              if (one < stepBound) stepBound = one;
            }
          }
        }
        if (hitDistance < 0)
          return metres === 0
            ? { type: "initial-overlap", obstacle: hitObstacle }
            : {
                type: "hit",
                obstacle: hitObstacle,
                safeFraction: length === 0 ? 0 : free / length,
                unsafeFraction: fraction,
              };
        if (clearedAny) {
          let write: number = 0;
          for (let i: number = 0; i < activeLooseCount; ++i) {
            const until: number = activeLooseUntil![i]!;
            if (until === Infinity) continue;
            if (write !== i) {
              activeLoose![write] = activeLoose![i]!;
              activeLooseUntil![write] = until;
            }
            ++write;
          }
          activeLooseCount = write;
        }
      }
      if (metres >= length || (activeSolidCount === 0 && activeLooseCount === 0))
        return { type: "clear" };
      const next: number = Math.min(length, lowerSum(metres, Math.max(stepBound, slack)));
      if (next <= metres)
        throw new RangeError("The sweep cannot advance at this distance with the stated slack.");
      // Keep the last `slack` free of the certified prefix claim in case endpoint
      // rounding moves the step end into an obstacle.
      free = Math.max(metres, lowerSum(next, -slack));
      metres = next;
    }
  };
}

const EMPTY_LOOSE: ReturnType<typeof prepareLooseSweepObstacles> = [];
