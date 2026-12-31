import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ICoplanarContacts } from "./ICoplanarContacts";
import type { ILoadOutcome } from "./ILoadOutcome";
import type { IRegionReach } from "./IRegionReach";
import type { ISupportLimit } from "./ISupportLimit";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { prepareBearing } from "./prepareBearing";
import { prepareLoadSearch } from "./prepareLoadSearch";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare fixed contacts for searches of the farthest place that a load may take.
 *
 * What a force and its twist change is worked out for each load, and what the contacts are only once.
 */
export function prepareSupportSearch(
  { contacts }: Pick<ISupportRegionProps, "contacts">,
): ISupportSearch {
  const count: number = contacts.length;
  let mx: number = 0;
  let my: number = 0;
  let mz: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const p: IAutoMovieVector3 = contacts[i]!.point;
    mx += p.x;
    my += p.y;
    mz += p.z;
  }
  const invCount: number = 1 / Math.max(1, count);
  const middle: IAutoMovieVector3 = { x: mx * invCount, y: my * invCount, z: mz * invCount };

  const bearings: Pick<IBearing, "normal" | "arm" | "pull">[] = new Array(count);
  let maxArmSq: number = 0;
  let hasPull: boolean = false;
  for (let i: number = 0; i < count; ++i) {
    const c = contacts[i]!;
    const ax: number = c.point.x - middle.x;
    const ay: number = c.point.y - middle.y;
    const az: number = c.point.z - middle.z;
    const pull: number = c.pull < Infinity ? c.pull : 0;
    if (pull !== 0) hasPull = true;
    const armSq: number = ax * ax + ay * ay + az * az;
    if (armSq > maxArmSq) maxArmSq = armSq;
    bearings[i] = { arm: { x: ax, y: ay, z: az }, normal: c.normal, pull };
  }
  // Contacts at one place have no extent of their own, and any length measures them.
  const extent: number = maxArmSq > 0 ? Math.sqrt(maxArmSq) : 1;

  // Check once at preparation time whether all contacts share one plane, one normal, and zero pull.
  let coplanar: ICoplanarContacts | null = null;
  if (count >= 3 && !hasPull && contacts[0]!.pull === 0) {
    const n0: IAutoMovieVector3 = bearings[0]!.normal;
    const nx: number = n0.x;
    const ny: number = n0.y;
    const nz: number = n0.z;
    let level: boolean = true;
    let minFriction: number = contacts[0]!.friction;
    let maxFriction: number = minFriction;
    const planeTol: number = SUPPORT_RESOLUTION * extent;
    let ok: boolean = true;
    for (let i: number = 0; i < count; ++i) {
      const c = contacts[i]!;
      const b = bearings[i]!;
      if (c.pull !== 0) {
        ok = false;
        break;
      }
      if (b.arm.y !== 0 || Object.is(b.arm.x, -0) || Object.is(b.arm.z, -0))
        level = false;
      const bn: IAutoMovieVector3 = b.normal;
      if (1 - (bn.x * nx + bn.y * ny + bn.z * nz) > SUPPORT_RESOLUTION) {
        ok = false;
        break;
      }
      if (Math.abs(b.arm.x * nx + b.arm.y * ny + b.arm.z * nz) > planeTol) {
        ok = false;
        break;
      }
      const f: number = c.friction;
      if (f < minFriction) minFriction = f;
      if (f > maxFriction) maxFriction = f;
    }
    if (ok)
      coplanar = {
        normal: { x: nx, y: ny, z: nz },
        minFriction,
        maxFriction,
        level,
      };
  }

  // The direct projection needs neither tangent frames nor moments of pulls.
  let cones: readonly IBearing[] | undefined;
  let turns: readonly IAutoMovieVector3[] | undefined;

  /** Move a plane from the mean of the contacts to the world. */
  function limit({ moment, force }: ILoadOutcome): ISupportLimit {
    return {
      force: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(force, AutoMovieGeometryVector3.cross(moment, middle)), -1),
      moment,
      bound: bearings.reduce((sum, { arm, normal, pull }) =>
        sum - pull * AutoMovieGeometryVector3.dot(normal, AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.cross(moment, arm), force)), 0),
    };
  }

  function carry(
    force: IAutoMovieVector3,
    twist: number,
    witnesses: boolean,
  ): ICarried | IUnbalancedSupport {
    const weight: number = force.y;
    const push: IAutoMovieVector3 = {
      x: force.x / weight,
      y: 1,
      z: force.z / weight,
    };
    // Exact O(1) Farkas certificate for twisted coplanar contacts when the total force pulls off
    // the contact plane or exceeds the maximum friction cone across all contacts.
    if (coplanar !== null && twist !== 0 && coplanar.maxFriction < Infinity && weight > 0) {
      const cn: IAutoMovieVector3 = coplanar.normal;
      const nDotPush: number = cn.x * push.x + cn.y + cn.z * push.z;
      const pushLenSq: number = push.x * push.x + 1 + push.z * push.z;
      const pushLen: number = Math.sqrt(pushLenSq);
      if (nDotPush < -SUPPORT_RESOLUTION * pushLen)
        return {
          success: false,
          limit: {
            force: { x: -cn.x, y: -cn.y, z: -cn.z },
            moment: ZERO,
            bound: 0,
          },
          load: Infinity,
        };
      if (nDotPush > 0) {
        const px: number = push.x - nDotPush * cn.x;
        const py: number = 1 - nDotPush * cn.y;
        const pz: number = push.z - nDotPush * cn.z;
        const tang: number = Math.sqrt(px * px + py * py + pz * pz);
        if (tang > coplanar.maxFriction * nDotPush * (1 + SUPPORT_RESOLUTION)) {
          const invT: number = 1 / tang;
          return {
            success: false,
            limit: {
              force: {
                x: px * invT - coplanar.maxFriction * cn.x,
                y: py * invT - coplanar.maxFriction * cn.y,
                z: pz * invT - coplanar.maxFriction * cn.z,
              },
              moment: ZERO,
              bound: 0,
            },
            load: Infinity,
          };
        }
      }
    }
    // A turn about the line of the force adds to the moments, and moves the place that they
    // tell by the parts of it along x and z.
    const slant: number = Math.sqrt(push.x * push.x + 1 + push.z * push.z);
    const lift: number = twist / (weight * slant);
    if (cones === undefined) {
      const built: IBearing[] = new Array(count);
      for (let i: number = 0; i < count; ++i)
        built[i] = prepareBearing(contacts[i]!, middle, bearings[i]!.arm);
      cones = built;
    }
    let pulledX: number = 0;
    let pulledY: number = 0;
    let pulledZ: number = 0;
    let turnedX: number = 0;
    let turnedY: number = 0;
    let turnedZ: number = 0;
    if (hasPull) {
      if (turns === undefined) {
        const builtTurns: IAutoMovieVector3[] = new Array(count);
        for (let i: number = 0; i < count; ++i) {
          const { arm, normal } = bearings[i]!;
          builtTurns[i] = {
            x: arm.y * normal.z - arm.z * normal.y,
            y: arm.z * normal.x - arm.x * normal.z,
            z: arm.x * normal.y - arm.y * normal.x,
          };
        }
        turns = builtTurns;
      }
      const invW: number = 1 / weight;
      for (let i: number = 0; i < count; ++i) {
        const { normal, pull } = bearings[i]!;
        if (pull === 0) continue;
        const s: number = pull * invW;
        pulledX += normal.x * s;
        pulledY += normal.y * s;
        pulledZ += normal.z * s;
        const t: IAutoMovieVector3 = turns[i]!;
        turnedX += t.x * s;
        turnedY += t.y * s;
        turnedZ += t.z * s;
      }
    }
    const search: ReturnType<typeof prepareLoadSearch> = prepareLoadSearch(
      cones,
      push,
      Float64Array.of(
        push.x + pulledX,
        1 + pulledY,
        push.z + pulledZ,
        (turnedX * push.x + turnedY + turnedZ * push.z + lift * slant * slant) /
          extent,
      ),
      extent,
    );

    const { success, outcome: carried } = search.carry();
    if (!success)
      return {
        success: false,
        limit: limit(carried),
        // Only a larger sum of forces could still make up what is missing.
        load: carried.excess > 0 ? (-carried.value / carried.excess) * weight : Infinity,
      };
    const shiftX: number = turnedZ + lift * push.z;
    const shiftZ: number = turnedX + lift * push.x;
    return {
      success: true,
      push,
      captureLoads: witnesses ? search.loads : undefined,
      reach: (x, z, excessLimit?): IRegionReach => {
        const outcome: ILoadOutcome = search.reach(x, z, excessLimit);
        if (outcome.open) {
          const length: number = AutoMovieGeometryMath.hypot(
            outcome.x,
            outcome.z,
          );
          return {
            ...outcome,
            x: outcome.x / length,
            z: outcome.z / length,
            loads: null,
          };
        }
        return {
          ...outcome,
          x: outcome.x - shiftX,
          z: outcome.z + shiftZ,
          loads: null,
        };
      },
    };
  }
  return { middle, bearings, extent, coplanar, limit, carry };
}

/** Contacts that are ready for any load. */
interface ISupportSearch {
  /** The mean of the contacts, from which places are counted. */
  readonly middle: IAutoMovieVector3;
  readonly bearings: readonly Pick<IBearing, "normal" | "arm" | "pull">[];

  /** Farthest contact from the mean of all, metres. */
  readonly extent: number;

  /** Non-null when all contacts share one plane, one normal, and zero pull. */
  readonly coplanar: ICoplanarContacts | null;

  /** Move a plane from the mean of the contacts to the world. */
  readonly limit: (outcome: ILoadOutcome) => ISupportLimit;

  /**
   * Find contact forces that give a force with a positive part along y and a twist about its line.
   *
   * @param witnesses Whether each place comes with the contact forces that reach it.
   */
  readonly carry: (
    force: IAutoMovieVector3,
    twist: number,
    witnesses: boolean,
  ) => ICarried | IUnbalancedSupport;
}

/** A load that the contacts give somewhere. */
interface ICarried {
  readonly success: true;

  /** The force over its part along y. */
  readonly push: IAutoMovieVector3;

  /** Capture current basis contact forces when a traced place is kept as a corner. */
  readonly captureLoads: (() => Float64Array) | undefined;

  /** The farthest place along a level unit direction, counted from the mean of the contacts at its height. */
  readonly reach: (x: number, z: number, excessLimit?: number) => IRegionReach;
}
