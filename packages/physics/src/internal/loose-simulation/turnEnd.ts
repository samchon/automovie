import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseSystem } from "./ILooseSystem";
import { readMade } from "./readMade";
import { turnEndSite } from "./turnEndSite";

/** How an attitude follows one node. */
interface ITurned {
  /** Number of the node, or -1 for a point that is led. */
  readonly node: number;

  /** Number of the point, or -1 for a rigid body. */
  readonly point: number;

  /** Radians about each axis of the world for each unit of the node, row by row. */
  readonly turn: readonly number[];
}

/** The unit matrix. */
const WHOLE: readonly number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** Tell how the attitude of an end of a hold turns with the nodes of the system. What leads it has none. */
export function turnEnd(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  system: Pick<ILooseSystem, "points" | "rigids">,
  { rigid, site, made, own }: ILooseEnd,
  places: Float64Array,
  states: Float64Array,
  second: number,
): readonly ITurned[] {
  if (made) {
    const { more } = readMade(one, { made, own }, places, states, second);
    return made.members.flatMap(({ end, weight }, member) => {
      const inner: readonly ITurned[] = turnEnd(
        one,
        system,
        end,
        places,
        states,
        second,
      );
      const share: readonly number[] | null = more[member];
      return inner.map(({ turn, ...node }) => ({
        ...node,
        turn: turn.map((value, entry) => {
          const [row, column]: [number, number] = [
            3 * Math.floor(entry / 3),
            entry % 3,
          ];
          return weight * value + (share ? share[row] * turn[column] + share[row + 1] * turn[3 + column] + share[row + 2] * turn[6 + column] : 0);
        }),
      }));
    });
  }
  if (rigid >= 0)
    return [{ node: system.rigids[rigid], point: -1, turn: WHOLE }];
  if (!site) return [];
  const { points, root } = turnEndSite(one, site, places, states, second);
  return [
    ...site.points.map((point, k) => ({ node: system.points[point], point, turn: points[k] })),
    ...(site.site.tangent && site.root.rigid >= 0 ? [{ node: system.rigids[site.root.rigid], point: -1, turn: root }] : []),
  ];
}
