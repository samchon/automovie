import { STATE } from "../free-flight/STATE";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGap } from "./ILooseGap";
import type { ILoosePair } from "./ILoosePair";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readTurn } from "./readTurn";
import { squared } from "./squared";

/**
 * Find the greatest way that something goes against a surface in a step, over its distance
 * from it and what it may sink in. Above 1 it may have gone through unseen.
 *
 * @param near The pairs of cords with their distance at the begin, and those of solids.
 * @param before Places of points and rigid bodies at the begin.
 * @param after The same at the end.
 * @param frames The link of each solid at the begin and at the end.
 */
export function measureWay(
  { solids, rigids, cords, links }: ILooseCase,
  near: { readonly pairs: readonly { readonly pair: ILoosePair; readonly gap: number }[]; readonly meets: readonly Pick<ILooseGap, "meet" | "gap">[] },
  before: { readonly places: Float64Array; readonly rigids: Float64Array },
  after: { readonly places: Float64Array; readonly rigids: Float64Array },
  frames: readonly (readonly [Float64Array, Float64Array])[],
): number {
  /** Way of a place against a solid. */
  function apart(
    solid: number,
    from: readonly number[],
    to: readonly number[],
  ): number {
    const [begin, end] = frames[solid];
    const [a, b] = [
      turnInto(
        begin,
        0,
        from[0] - begin[0],
        from[1] - begin[1],
        from[2] - begin[2],
      ),
      turnInto(end, 0, to[0] - end[0], to[1] - end[1], to[2] - end[2]),
    ];
    return Math.sqrt(
      squared(b[0] - a[0]) + squared(b[1] - a[1]) + squared(b[2] - a[2]),
    );
  }
  let most: number = 0;
  for (const { pair: { points, solid, cord }, gap } of near.pairs) {
    if (gap <= 0) continue;
    const [from, to]: readonly (readonly number[])[] = [before.places, after.places].map(
      (all) =>
        [0, 1, 2].map((axis) =>
          points.reduce(
            (sum, point) => sum + all[3 * point + axis] / points.length,
            0,
          ),
        ),
    );
    most =
      Math.max(most, apart(solid, from, to) / (gap + cords[cord].radius));
  }
  for (const { meet: { a, b }, gap } of near.meets) {
    if (gap <= 0) continue;
    const { shape, reach } = rigids[solids[a].rigid];
    const at: number = STATE * solids[a].rigid;
    const [x0, y0, z0, radius] = links!.balls.subarray(4 * a, 4 * a + 4);
    // Where something moves inside the body its centre of mass is no fixed place of the solid, so the ball around the solid is followed.
    const [from, to]: readonly (readonly number[])[] = shape.firm
      ? [before.rigids, after.rigids].map((all) => [
          ...all.subarray(at, at + 3),
        ])
      : frames[a].map((frame) => readPoint(frame, 0, { x: x0, y: y0, z: z0 }));
    const [first, last]: readonly (readonly [number, number, number, number])[] = [0, 1].map(
      (side) => {
        const [x, y, z, w] = readFrameTurn(frames[b][side]);
        return multiplyTurns([-x, -y, -z, w], readFrameTurn(frames[a][side]));
      },
    );
    const [x, y, z, w] = first;
    const [u, v, s] = readTurn(multiplyTurns(last, [-x, -y, -z, w]));
    const turned: number = (shape.firm ? reach : radius) *
      Math.sqrt(u * u + v * v + s * s);
    most =
      Math.max(most, (apart(b, from, to) + turned) / (gap + solids[a].inner + solids[b].inner));
  }
  return most;
}
