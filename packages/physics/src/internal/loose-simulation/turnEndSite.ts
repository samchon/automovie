import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseEndSite } from "./ILooseEndSite";
import { placeEndSite } from "./placeEndSite";

/** A turn that follows nothing. */
const NONE: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];

/**
 * Tell how the axes of a place on points turn with each point and with the root of the body.
 *
 * The turning speed is linear in the speeds of the points and in that of the root, so asking for one unit of each
 * gives it exactly.
 *
 * @returns Nine numbers for each point of the site, radians for each metre, and nine for the turn of the root.
 */
export function turnEndSite(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts">,
  end: ILooseEndSite,
  places: Float64Array,
  states: Float64Array,
  second: number,
): { readonly points: readonly (readonly number[])[]; readonly root: readonly number[] } {
  const { site: { tangent }, points } = end;
  const { place } = placeEndSite(one, end, places, states, second);
  const still = { x: 0, y: 0, z: 0 };
  const rest: Float64Array = new Float64Array(3 * points.length);
  function turn(
    columns: readonly ReturnType<typeof place>[],
    unit: number,
  ): readonly number[] {
    const [a, b, c] = columns.map(
      (column) => column?.velocity.angular ?? still,
    );
    return [a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z].map(
      (value) => unit * value,
    );
  }
  function move(point: number): readonly number[] {
    return turn(
      [0, 1, 2].map((axis) => {
        const speeds: Float64Array = rest.slice();
        speeds[3 * point + axis] = 1;
        return place(speeds, still);
      }),
      Math3.radians(1),
    );
  }
  if (!tangent)
    return { points: points.map((_, point) => move(point)), root: NONE };
  // Each point of a cord turns it by its share in the direction of the cord.
  const most: number = tangent.reduce(
    (best, share, point) => (Math.abs(share) > Math.abs(tangent[best])
      ? point
      : best),
    0,
  );
  if (tangent[most] === 0)
    return { points: points.map(() => NONE), root: NONE };
  const whole: readonly number[] = move(most);
  return {
    points: Array.from(tangent, (share) =>
      whole.map((value) => (value * share) / tangent[most]),
    ),
    root: turn(
      [
        place(rest, { ...still, x: 1 }),
        place(rest, { ...still, y: 1 }),
        place(rest, { ...still, z: 1 }),
      ],
      1,
    ),
  };
}
