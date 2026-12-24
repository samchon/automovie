import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSwing } from "./ILooseSwing";
import type { ILooseSystem } from "./ILooseSystem";
import { turnEndSite } from "./turnEndSite";

/**
 * Tell how a place that goes with an end of a hold moves with the nodes of the system.
 *
 * Where the points of an end have axes, the place goes with these, so it moves with every point that tells them.
 *
 * @param sign 1 for the first end, -1 for the second one.
 * @param place The place, metres in the world.
 * @returns The grips, and how the place turns with the root of the body when the points do not tell all of it.
 */
export function gripEnd(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts">,
  system: Pick<ILooseSystem, "points" | "rigids">,
  { points, weights, rigid, site }: ILooseEnd,
  sign: 1 | -1,
  place: readonly number[],
  places: Float64Array,
  states: Float64Array,
  second: number,
): { readonly grips: readonly ILooseGrip[]; readonly root: ILooseSwing | null } {
  function armFrom(centre: ArrayLike<number>): readonly [number, number, number] {
    return [place[0] - centre[0], place[1] - centre[1], place[2] - centre[2]];
  }
  if (rigid >= 0) return { grips: [{ node: system.rigids[rigid], point: -1, share: sign, arm: armFrom(states.subarray(STATE * rigid, STATE * rigid + 3)) }], root: null };
  const own: readonly ILooseGrip[] = points.map((point, k) => ({ node: system.points[point], point, share: sign * weights[k], arm: null }));
  if (!site) return { grips: own, root: null };
  const arm: readonly [number, number, number] = armFrom([0, 1, 2].map((axis) => points.reduce((sum, point, k) => sum + weights[k] * places[3 * point + axis], 0)));
  const turns: ReturnType<typeof turnEndSite> = turnEndSite(one, site, places, states, second);
  function swing(turn: readonly number[]): ILooseSwing {
    return { turn: turn.map((value) => sign * value), arm };
  }
  const root: ILooseSwing | null = site.site.tangent ? swing(turns.root) : null;
  const grips: ILooseGrip[] = [...own, ...site.points.map((point, k) => ({ node: system.points[point], point, share: 0, arm: null, swing: swing(turns.points[k]) }))];
  if (root && site.root.rigid >= 0) grips.push({ node: system.rigids[site.root.rigid], point: -1, share: 0, arm: null, swing: root });
  return { grips, root };
}
