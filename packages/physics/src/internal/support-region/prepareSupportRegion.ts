import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { ILoadOutcome } from "./ILoadOutcome";
import type { IRegionReach } from "./IRegionReach";
import type { ISupportLimit } from "./ISupportLimit";
import type { ISupportRegion } from "./ISupportRegion";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { prepareBearing } from "./prepareBearing";
import { prepareLoadSearch } from "./prepareLoadSearch";
import { traceSupportRegion } from "./traceSupportRegion";

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Prepare where the line of a force may run so that contacts give it.
 *
 * The contacts push within round friction cones, which are not replaced by
 * pyramids. A body of mass `m` with a constant spin asks them for one force
 * `R = m (acceleration - gravity)` along a line through its mass centre, so its
 * balance depends on that line alone. Along a vertical force the region is one
 * level area for every height. Otherwise it leans with `R`, and for contacts that
 * are not in one plane it also changes its shape with the direction.
 *
 * The y axis is any one along which the force has a part above 0. The caller turns
 * its world until that holds, so no direction is up here.
 *
 * A body whose spin changes asks for a moment too. Its part square to the force only
 * moves the line of the force, so the caller asks about the moved line. What is left is
 * a twist about that line.
 *
 * @returns A reader of the force that the contacts give together, newtons, whose part along y
 *   is above 0, and of the twist that they give about its line, newton metres.
 */
export function prepareSupportRegion(
  { contacts, tolerance }: ISupportRegionProps,
) {
  const middle: Vector = V.scale(
    contacts.reduce((sum, { point }) => V.add(sum, point), ZERO),
    1 / Math.max(1, contacts.length),
  );
  const bearings: readonly IBearing[] = contacts.map((contact) =>
    prepareBearing(contact, middle),
  );
  // Contacts at one place have no extent of their own, and any length measures them.
  const extent: number = bearings.reduce((most, { arm }) => Math.max(most, V.length(arm)), 0) ||
    1;
  /** Moment of a unit pull of each contact about the mean of all. */
  const turns: readonly Vector[] = bearings.map(({ arm, normal }) =>
    V.cross(arm, normal),
  );

  /** Move a plane from the mean of the contacts to the world. */
  function limit({ moment, force }: ILoadOutcome): ISupportLimit {
    return {
      force: V.scale(V.add(force, V.cross(moment, middle)), -1),
      moment,
      bound: bearings.reduce((sum, { arm, normal, pull }) =>
        sum - pull * V.dot(normal, V.subtract(V.cross(moment, arm), force)), 0),
    };
  }

  return (
    force: Vector,
    twist: number = 0,
  ): ISupportRegion | IUnbalancedSupport => {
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
    // A pull moves the friction cone, so the cone itself carries the pull as well.
    const pulled: Vector = bearings.reduce(
      (sum, { normal, pull }) => V.addScaled(sum, normal, pull / weight),
      ZERO,
    );
    const turned: Vector = bearings.reduce(
      (sum, { pull }, i) => V.addScaled(sum, turns[i]!, pull / weight),
      ZERO,
    );
    const search: ReturnType<typeof prepareLoadSearch> = prepareLoadSearch(
      bearings,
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

    // Half the tolerance is for the sides, the other half for the excess of the searches.
    const { sides, corners, open } = traceSupportRegion(
      (x, z): IRegionReach => {
        const outcome: ILoadOutcome = search.reach(x, z);
        if (outcome.open) {
          const length: number = AutoMovieGeometryMath.hypot(outcome.x, outcome.z);
          return {
            ...outcome,
            x: outcome.x / length,
            z: outcome.z / length,
            loads: search.loads(),
          };
        }
        return {
          ...outcome,
          x: outcome.x - turned.z - lift * push.z,
          z: outcome.z + turned.x + lift * push.x,
          loads: search.loads(),
        };
      },
      extent,
      tolerance / 2,
    );

    return {
      success: true,
      edges: sides.map(({ x, z, offset, proof }) => {
        const normal: Vector = { x, y: -(x * push.x + z * push.z), z };
        return {
          normal,
          offset: offset + V.dot(normal, middle),
          limit: limit(proof),
        };
      }),
      corners: corners.map(({ x, z, loads }) => ({
        point: { x: middle.x + x, y: middle.y, z: middle.z + z },
        forces: () =>
          bearings.map(({ normal, pull }, i) =>
            V.addScaled(
              {
                x: loads[3 * i]! * weight,
                y: loads[3 * i + 1]! * weight,
                z: loads[3 * i + 2]! * weight,
              },
              normal,
              -pull,
            ),
          ),
      })),
      open: open.map(({ x, z }) => ({ x, y: 0, z })),
      load: sides.reduce(
        (least, { proof }) =>
          proof.excess > 0
            ? Math.min(least, (tolerance / 2 / proof.excess) * weight)
            : least,
        Infinity,
      ),
    };
  };
}
