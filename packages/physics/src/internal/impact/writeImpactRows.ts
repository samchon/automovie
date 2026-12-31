import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactShare } from "./IImpactShare";
import type { IImpactTouch } from "./IImpactTouch";
import { solveHalfSymmetric } from "./solveHalfSymmetric";
import { writeImpactShares } from "./writeImpactShares";

/**
 * Write all rows: three for each touch, one for each freedom at a bound, then those that
 * the joins hold.
 *
 * @returns The rows, and the number of those that no join holds.
 */
export function writeImpactRows(
  { bodies, joins }: AutoMoviePhysicsImpact.IProps,
  prepared: readonly (IImpactBody | null)[],
  touches: readonly IImpactTouch[],
  origin: IAutoMovieVector3,
): readonly [rows: IImpactShare[][], free: number] {
  const rows: IImpactShare[][] = touches.flatMap((
    { source: { a, b, point, response }, axes },
  ) => {
    const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(point, origin);
    const [from, to]: readonly AutoMoviePhysicsImpact.ISide[] = response
      ? [a, b]
      : [
          { ...a, answers: false },
          { ...b, answers: false },
        ];
    return axes.map((axis) =>
      writeImpactShares(
        bodies,
        prepared,
        [
          [from, -1],
          [to, 1],
        ],
        AutoMovieGeometryVector3.cross(arm, axis),
        axis,
        origin,
      ),
    );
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
      rows.push([
        {
          body,
          speed: sign * one.rates[freedom],
          read,
          moved: null,
          half: solveHalfSymmetric(one.mass, read),
          diag: one.mass.diag ?? null,
          answers: true,
        },
      ]);
    }
  const free: number = rows.length;
  for (const { a, b, point, rows: held, speeds } of joins)
    for (let index: number = 0; index < speeds.length; ++index) {
      const [rx, ry, rz, x, y, z] = held.subarray(6 * index, 6 * index + 6);
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.create(x, y, z);
      const turn: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.create(rx, ry, rz),
        AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(point, origin), way),
      );
      rows.push(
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
      );
    }
  return [rows, free];
}
