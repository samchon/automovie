import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSwing } from "./ILooseSwing";
import type { ILooseSystem } from "./ILooseSystem";
import { readMade } from "./readMade";
import { spotEnd } from "./spotEnd";
import { turnEnd } from "./turnEnd";
import { turnEndSite } from "./turnEndSite";

/**
 * Tell how a place that goes with an end of a hold moves with the nodes of the system.
 *
 * Where the points of an end have axes, the place goes with these, so it moves with every point that tells them.
 * Of an end that is made of others each one moves the place by its weight. Beyond that it turns it, as far as the
 * nearest attitude follows its own by more or less than that weight.
 *
 * @param sign 1 for the first end, -1 for the second one, and for a part of an end that times its weight.
 * @param place The place, metres in the world.
 * @returns The grips, and how the place turns with the root of the body when the points do not tell all of it. Of an
 *   end that is made of others `loadEnd` tells what such roots receive.
 */
export function gripEnd(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  system: Pick<ILooseSystem, "points" | "rigids">,
  end: ILooseEnd,
  sign: number,
  place: readonly number[],
  places: Float64Array,
  states: Float64Array,
  second: number,
): { readonly grips: readonly ILooseGrip[]; readonly root: ILooseSwing | null } {
  const { points, weights, rigid, own: at, site, made } = spotEnd(end, second);
  function armFrom(
    centre: ArrayLike<number>,
  ): readonly [number, number, number] {
    return [place[0] - centre[0], place[1] - centre[1], place[2] - centre[2]];
  }
  if (made) {
    const { reading, beside, places: seats, more } = readMade(
      one,
      { made, own: at },
      places,
      states,
      second,
    );
    /** From the end to the place, which goes with it. */
    const ahead: readonly [number, number, number] = armFrom(reading.place);
    const arm: readonly [number, number, number] = [
      beside[0] + ahead[0],
      beside[1] + ahead[1],
      beside[2] + ahead[2],
    ];
    return {
      root: null,
      grips: made.members.flatMap((
        { end, weight },
        member,
      ): readonly ILooseGrip[] => {
        const share: readonly number[] | null = more[member];
        const own: readonly ILooseGrip[] = gripEnd(one, system, end, sign * weight, seats[member].map((
          value,
          axis,
        ) => value + ahead[axis]), places, states, second).grips;
        if (!share) return own;
        return [...own, ...turnEnd(one, system, end, places, states, second).map((
          { node, point, turn },
        ): ILooseGrip => ({
          node, point, share: 0, arm: null,
          swing: {
            arm,
            turn: turn.map((_, entry) => {
              const [row, column]: [number, number] = [3 * Math.floor(entry / 3), entry % 3];
              return sign * (share[row] * turn[column] + share[row + 1] * turn[3 + column] + share[row + 2] * turn[6 + column]);
            }),
          },
        }))];
      }),
    };
  }
  if (rigid >= 0)
    return { grips: [{ node: system.rigids[rigid], point: -1, share: sign, arm: armFrom(states.subarray(STATE * rigid, STATE * rigid + 3)) }], root: null };
  const own: readonly ILooseGrip[] = points.map((point, k) => ({
    node: system.points[point],
    point,
    share: sign * weights[k],
    arm: null,
  }));
  if (!site) return { grips: own, root: null };
  const arm: readonly [number, number, number] = armFrom(
    [0, 1, 2].map((axis) =>
      points.reduce(
        (sum, point, k) => sum + weights[k] * places[3 * point + axis],
        0,
      ),
    ),
  );
  const turns: ReturnType<typeof turnEndSite> = turnEndSite(
    one,
    site,
    places,
    states,
    second,
  );
  function swing(turn: readonly number[]): ILooseSwing {
    return { turn: turn.map((value) => sign * value), arm };
  }
  const root: ILooseSwing | null = site.site.tangent ? swing(turns.root) : null;
  const grips: ILooseGrip[] = [
    ...own,
    ...site.points.map((point, k) => ({ node: system.points[point], point, share: 0, arm: null, swing: swing(turns.points[k]) })),
  ];
  if (root && site.root.rigid >= 0)
    grips.push({ node: system.rigids[site.root.rigid], point: -1, share: 0, arm: null, swing: root });
  return { grips, root };
}
