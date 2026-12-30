import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsBallSweep } from "../../services/AutoMoviePhysicsBallSweep";
import { lowerSum } from "./lowerSum";
import { prepareLooseSweepObstacles } from "./prepareLooseSweepObstacles";
import { upperHypot3 } from "./upperHypot3";
import { upperSum } from "./upperSum";

/**
 * Prepare a conservative-advancement straight-line swept-ball clearance reader
 * at one posed instant against rigid link solids, static world-bounded
 * obstacles, and deformable simplicial loose parts.
 *
 * Use an upper bound on line length as the parameter. The true path
 * travels at most one metre per unit. Discount the interpolation error
 * before using a sampled gap to skip further queries.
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
  const activeSolids = solids.length > 0 ? new Uint32Array(solids.length) : null;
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

    let activeSolidCount: number = 0;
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
      activeSolids![activeSolidCount] = pairOffset + solidIndex;
      activeSolidUntil![activeSolidCount++] = 0;
    }

    if (activeSolidCount === 0 && loose.length === 0) return { type: "clear" };

    const wayX: number = to.x - from.x;
    const wayY: number = to.y - from.y;
    const wayZ: number = to.z - from.z;
    const dx: number = upperSum(maxX, -minX);
    const dy: number = upperSum(maxY, -minY);
    const dz: number = upperSum(maxZ, -minZ);
    const axial: boolean = (dx === 0 && dy === 0) || (dz === 0 && (dx === 0 || dy === 0));
    const length: number = axial ? Math.max(dx, dy, dz) : upperHypot3(dx, dy, dz);
    // An overflowing displacement has no representable advancement coordinate.
    if (length === Infinity)
      throw new RangeError("The sweep length exceeds the representable distance.");
    const direct: boolean = axial && length === Math.max(
      lowerSum(maxX, -minX), lowerSum(maxY, -minY), lowerSum(maxZ, -minZ),
    );
    // A difference, division, product and sum per moving coordinate.
    // Bound the vector by three times the greatest component error.
    const scale: number = Math.max(length, dx ? Math.abs(from.x) : 0,
      dy ? Math.abs(from.y) : 0, dz ? Math.abs(from.z) : 0);
    const rounding: number = 24 * (Number.EPSILON * scale + Number.MIN_VALUE);

    let free: number = 0;
    let soft: ReturnType<typeof prepareLooseSweepObstacles> | undefined;
    let activeLooseCount: number = 0;
    for (let metres: number = 0; ;) {
      let stepBound: number = Infinity;
      let unresolved: string | undefined;
      const fraction: number = length === 0 ? 0 : metres / length;
      const last: boolean = metres === length;
      const sx: number = direct ? Math.sign(wayX) * metres : wayX * fraction;
      const sy: number = direct ? Math.sign(wayY) * metres : wayY * fraction;
      const sz: number = direct ? Math.sign(wayZ) * metres : wayZ * fraction;
      // The rounded displacement need not reconstruct the declared endpoint.
      const ax: number = last ? to.x : from.x + sx;
      const ay: number = last ? to.y : from.y + sy;
      const az: number = last ? to.z : from.z + sz;
      const error: number = last || metres === 0 ? 0 : !direct ? rounding
        : dx ? sumError(from.x, sx, ax) : dy ? sumError(from.y, sy, ay) : sumError(from.z, sz, az);
      // The origin counts even when the segment has zero length.
      const atEnd: boolean = ignoreEndTouch === true && last && metres > 0;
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
          for (let k: number = 0; k < dueSolids.length; ++k) {
            const reading = readings[k];
            const slot: number = dueSolidSlots[k]!;
            const index = activeSolids![slot]! - pairOffset;
            if (!reading)
              throw new RangeError(`Missing clearance for sweep obstacle ${solids[index]!.id}.`);
            const { near, far, distance, projection } = reading;
            // A nonrepresentable projection lies strictly between its two
            // directed endpoints. A wider enclosure alone cannot prove that.
            if (atEnd && (near > endTouchLimit ||
              (near === endTouchLimit && far > endTouchLimit && projection !== undefined))) continue;
            const negative: boolean = atEnd
              ? far <= endTouchLimit
              : far < -error || (near < -error && far === -error && projection !== undefined);
            if (near < 0 && !negative) {
              unresolved ??= solids[index]!.id;
              continue;
            }
            const one: number = negative
              ? distance < 0 ? distance : near
              : Math.max(0, near);
            if (one < hitDistance) {
              hitDistance = one;
              hitObstacle = solids[index]!.id;
            }
            if (one >= 0) {
              const margin: number = lowerSum(one, -error);
              const until: number = lowerSum(metres, margin);
              if (until > length) {
                activeSolidUntil![slot] = Infinity;
                clearedAny = true;
              } else {
                activeSolidUntil![slot] = until;
                if (margin < stepBound) stepBound = margin;
              }
            }
          }
          if (hitDistance < 0)
            return metres === 0
              ? { type: "initial-overlap", obstacle: hitObstacle }
              : {
                  type: "hit",
                  obstacle: hitObstacle,
                  safeFraction: safeShare(free, length),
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
          const index = activeLoose![i]!;
          const part = soft[index]!;
          const one: number = part.distance(atPoint, atEnd ? endTouchLimit : undefined);
          // The directed lower endpoint of the exact loose gap decides
          // strict comparison against a representable negative error.
          if (one < 0 && one >= -error) {
            unresolved ??= part.id;
            continue;
          }
          if (one < hitDistance) {
            hitDistance = one;
            hitObstacle = part.id;
          }
          if (one >= 0) {
            const margin: number = lowerSum(one, -error);
            const nextUntil: number = lowerSum(metres, margin);
            if (nextUntil > length) {
              activeLooseUntil![i] = Infinity;
              clearedAny = true;
            } else {
              activeLooseUntil![i] = nextUntil;
              if (margin < stepBound) stepBound = margin;
            }
          }
        }
        if (hitDistance < 0)
          return metres === 0
            ? { type: "initial-overlap", obstacle: hitObstacle }
            : {
                type: "hit",
                obstacle: hitObstacle,
                safeFraction: safeShare(free, length),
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
      // Confirmed overlap at this pose takes priority over uncertainty.
      if (unresolved !== undefined)
        return {
          type: "hit",
          obstacle: unresolved,
          undecided: true,
          safeFraction: safeShare(free, length),
          unsafeFraction: fraction,
        };
      if (metres >= length || (activeSolidCount === 0 && activeLooseCount === 0))
        return { type: "clear" };
      // The probe already includes slack. Its uninflated ball can reach
      // the destination directly if this pose certifies the entire remainder.
      const reach: number = lowerSum(stepBound, slack);
      const step: number = stepBound < 0 ? reach : Math.max(stepBound, slack);
      const next: number = ignoreEndTouch && stepBound < slack && reach >= upperSum(length, -metres)
        ? length : Math.min(length, lowerSum(metres, step));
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

/** Exact addition error for the one moving coordinate of an axial line. */
function sumError(a: number, b: number, sum: number): number {
  return Math.abs(Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a);
}

/** Only round the certified prefix toward its origin. */
function safeShare(free: number, length: number): number {
  if (free === 0) return 0;
  const share: number = free / length;
  return share === 0 ? 0 : AutoMovieGeometryMath.adjacentFloat64(share, false);
}
