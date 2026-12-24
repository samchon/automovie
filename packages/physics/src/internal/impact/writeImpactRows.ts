import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactShare } from "./IImpactShare";
import type { IImpactTouch } from "./IImpactTouch";
import { solveSymmetric } from "./solveSymmetric";
import { writeImpactShares } from "./writeImpactShares";

/**
 * Write all rows: three for each touch, one for each freedom at a bound, then those that
 * the joins hold.
 *
 * @param unread Body whose speeds are not known, or -1. It counts as at rest against all
 *   that it touches, and as moving as its joins hold it.
 * @param asked The touch of that body whose rows keep the speed of the other side, or
 *   `null`.
 * @returns The rows, and the number of those that no join holds.
 */
export function writeImpactRows(
  { bodies, joins }: AutoMoviePhysicsImpact.IProps,
  prepared: readonly (IImpactBody | null)[],
  touches: readonly IImpactTouch[],
  origin: Vector,
  unread: number,
  asked: IImpactTouch | null,
): readonly [rows: IImpactShare[][], free: number] {
  function settle(sides: IImpactShare[], total: number): IImpactShare[] {
    const at: number = sides.findIndex(({ body }) => body === unread);
    if (at < 0) return sides;
    const others: number = sides.reduce(
      (sum, { body, speed }) => sum + (body === unread ? 0 : speed),
      0,
    );
    return sides.map((side, index) => (side.body === unread
      ? { ...side, speed: index === at ? total - others : 0 }
      : side));
  }

  const rows: IImpactShare[][] = touches.flatMap((touch) => {
    const { source: { a, b, point, response }, axes } = touch;
    const arm: Vector = V.subtract(point, origin);
    const [from, to]: readonly AutoMoviePhysicsImpact.ISide[] = response
      ? [a, b]
      : [
          { ...a, answers: false },
          { ...b, answers: false },
        ];
    return axes.map((axis) => {
      const sides: IImpactShare[] = writeImpactShares(
        bodies,
        prepared,
        [
          [from, -1],
          [to, 1],
        ],
        V.cross(arm, axis),
        axis,
        origin,
      );
      return touch === asked
        ? sides.map((side) => (side.body === unread
            ? { ...side, speed: 0 }
            : side))
        : settle(sides, 0);
    });
  });
  for (const [body, one] of prepared.entries())
    for (const [at, { freedom }] of (one?.movements ?? []).entries()) {
      if (!one || freedom < 0 || one.source.freedoms[freedom].state === "free")
        continue;
      const sign: number = one.source.freedoms[freedom].state === "least"
        ? 1
        : -1;
      const read: Float64Array = Float64Array.from(
        one.movements,
        (_, index) => (index === at ? sign : 0),
      );
      rows.push(
        settle(
          [
            {
              body,
              speed: sign * one.rates[freedom],
              read,
              moved: solveSymmetric(one.mass, read),
            },
          ],
          0,
        ),
      );
    }
  const free: number = rows.length;
  for (const { a, b, point, rows: held, speeds } of joins)
    for (const [index, speed] of speeds.entries()) {
      const [rx, ry, rz, x, y, z] = held.subarray(6 * index, 6 * index + 6);
      const way: Vector = V.create(x, y, z);
      const turn: Vector = V.add(
        V.create(rx, ry, rz),
        V.cross(V.subtract(point, origin), way),
      );
      rows.push(
        settle(
          writeImpactShares(
            bodies,
            prepared,
            [
              [a, -1],
              [b, 1],
            ],
            turn,
            way,
            origin,
          ),
          speed,
        ),
      );
    }
  return [rows, free];
}
