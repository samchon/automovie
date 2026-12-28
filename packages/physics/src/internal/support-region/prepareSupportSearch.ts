import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ILoadOutcome } from "./ILoadOutcome";
import type { IRegionReach } from "./IRegionReach";
import type { ISupportLimit } from "./ISupportLimit";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { prepareBearing } from "./prepareBearing";
import { prepareLoadSearch } from "./prepareLoadSearch";

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Prepare fixed contacts for searches of the farthest place that a load may take.
 *
 * What a force and its twist change is worked out for each load, and what the contacts are only once.
 */
export function prepareSupportSearch(
  { contacts }: Pick<ISupportRegionProps, "contacts">,
): ISupportSearch {
  const middle: Vector = V.scale(
    contacts.reduce((sum, { point }) => V.add(sum, point), ZERO),
    1 / Math.max(1, contacts.length),
  );
  const bearings = contacts.map(({ point, normal, pull }) => ({
    arm: V.subtract(point, middle),
    normal,
    pull: pull < Infinity ? pull : 0,
  }));
  // Contacts at one place have no extent of their own, and any length measures them.
  const extent: number = bearings.reduce((most, { arm }) => Math.max(most, V.length(arm)), 0) ||
    1;
  // The direct projection needs neither tangent frames nor moments of pulls.
  let cones: readonly IBearing[] | undefined;
  let turns: readonly Vector[] | undefined;

  /** Move a plane from the mean of the contacts to the world. */
  function limit({ moment, force }: ILoadOutcome): ISupportLimit {
    return {
      force: V.scale(V.add(force, V.cross(moment, middle)), -1),
      moment,
      bound: bearings.reduce((sum, { arm, normal, pull }) =>
        sum - pull * V.dot(normal, V.subtract(V.cross(moment, arm), force)), 0),
    };
  }

  function carry(
    force: Vector,
    twist: number,
    witnesses: boolean,
  ): ICarried | IUnbalancedSupport {
    const weight: number = force.y;
    const push: Vector = {
      x: force.x / weight,
      y: 1,
      z: force.z / weight,
    };
    // A turn about the line of the force adds to the moments, and moves the place that they
    // tell by the parts of it along x and z.
    const slant: number = V.length(push);
    const lift: number = twist / (weight * slant);
    cones ??= contacts.map((contact, i) => prepareBearing(contact, middle, bearings[i]!.arm));
    turns ??= bearings.map(({ arm, normal }) => V.cross(arm, normal));
    const moments = turns;
    // A pull moves the friction cone, so the cone itself carries the pull as well.
    const pulled: Vector = bearings.reduce(
      (sum, { normal, pull }) => V.addScaled(sum, normal, pull / weight),
      ZERO,
    );
    const turned: Vector = bearings.reduce(
      (sum, { pull }, i) => V.addScaled(sum, moments[i]!, pull / weight),
      ZERO,
    );
    const search: ReturnType<typeof prepareLoadSearch> = prepareLoadSearch(
      cones,
      push,
      Float64Array.of(
        push.x + pulled.x,
        1 + pulled.y,
        push.z + pulled.z,
        (V.dot(turned, push) + lift * slant * slant) / extent,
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
    return {
      success: true,
      push,
      reach: (x, z): IRegionReach => {
        const outcome: ILoadOutcome = search.reach(x, z);
        if (outcome.open) {
          const length: number = AutoMovieGeometryMath.hypot(
            outcome.x,
            outcome.z,
          );
          return {
            ...outcome,
            x: outcome.x / length,
            z: outcome.z / length,
            loads: witnesses ? search.loads() : null,
          };
        }
        return {
          ...outcome,
          x: outcome.x - turned.z - lift * push.z,
          z: outcome.z + turned.x + lift * push.x,
          loads: witnesses ? search.loads() : null,
        };
      },
    };
  }
  return { middle, bearings, extent, limit, carry };
}

/** Contacts that are ready for any load. */
interface ISupportSearch {
  /** The mean of the contacts, from which places are counted. */
  readonly middle: Vector;
  readonly bearings: readonly Pick<IBearing, "normal" | "arm" | "pull">[];

  /** Farthest contact from the mean of all, metres. */
  readonly extent: number;

  /** Move a plane from the mean of the contacts to the world. */
  readonly limit: (outcome: ILoadOutcome) => ISupportLimit;

  /**
   * Find contact forces that give a force with a positive part along y and a twist about its line.
   *
   * @param witnesses Whether each place comes with the contact forces that reach it.
   */
  readonly carry: (
    force: Vector,
    twist: number,
    witnesses: boolean,
  ) => ICarried | IUnbalancedSupport;
}

/** A load that the contacts give somewhere. */
interface ICarried {
  readonly success: true;

  /** The force over its part along y. */
  readonly push: Vector;

  /** The farthest place along a level unit direction, counted from the mean of the contacts at its height. */
  readonly reach: (x: number, z: number) => IRegionReach;
}
