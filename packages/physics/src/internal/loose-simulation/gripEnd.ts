import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndParts } from "./ILooseEndParts";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILoosePass } from "./ILoosePass";
import type { ILooseSwing } from "./ILooseSwing";
import type { ILooseSystem } from "./ILooseSystem";
import { readEnd } from "./readEnd";
import { readMade } from "./readMade";
import { spotEnd } from "./spotEnd";
import { turnEndSite } from "./turnEndSite";

/**
 * Tell how a place that goes with an end of a hold moves with the nodes of the system.
 *
 * Where the points of an end have axes, the place goes with these, so it moves with every point that tells them.
 * Of an end that is made of others each one that carries it moves the place by its share, and turns it as the rule
 * says.
 *
 * @param sign 1 for the first end, -1 for the second one, and for a part of an end that times its share.
 * @param place The place, metres in the world.
 * @param known The end as `readEnd` reads it at the same places, states and second, for a caller that has it already.
 * @returns The grips, and how the place turns with the root of the body when the points do not tell all of it. Of an
 *   end that is made of others `loadEnd` tells what such roots receive.
 */
export function gripEnd(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  system: Pick<ILooseSystem, "points" | "rigids"> | null,
  end: ILooseEnd,
  sign: number,
  place: readonly number[],
  places: Float64Array,
  states: Float64Array,
  second: number,
  known?: ILooseEndReading,
  side: "left" | "right" = "left",
): { readonly grips: readonly ILooseGrip[]; readonly root: ILooseSwing | null } {
  const { points, weights, rigid, own: at, site, made } = spotEnd(end, second, side);
  function armFrom(
    centre: ArrayLike<number>,
  ): readonly [number, number, number] {
    return [place[0] - centre[0], place[1] - centre[1], place[2] - centre[2]];
  }
  if (made) {
    const { place: middle, parts } = known ?? readMade(
      readEnd,
      one,
      { made, own: at },
      places,
      states,
      second,
      side,
    );
    const { inner, shares, seats, passTo }: ILooseEndParts = parts!;
    /** From the end to the place, which goes with it. */
    const ahead: readonly [number, number, number] = armFrom(middle);
    return {
      root: null,
      grips: made.members.flatMap(({ end }, member): readonly ILooseGrip[] => {
        if (shares[member] === 0) return [];
        const pass: ILoosePass = passTo(member, ahead);
        const spot: readonly number[] = seats[member].map(
          (value, axis) => value + ahead[axis],
        );
        return gripEnd(one, system, end, sign * shares[member], spot, places, states, second, inner[member], side).grips.map(
          (grip) => ({ ...grip, passes: [pass, ...(grip.passes ?? [])] }),
        );
      }),
    };
  }
  if (rigid >= 0)
    return { grips: [{ node: system ? system.rigids[rigid] : rigid, point: -1, share: sign, arm: armFrom(states.subarray(STATE * rigid, STATE * rigid + 3)) }], root: null };
  const own: readonly ILooseGrip[] = points.map((point, k) => ({
    node: system ? system.points[point] : point,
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
    "all",
    side,
  );
  function swing(turn: readonly number[]): ILooseSwing {
    return { turn: turn.map((value) => sign * value), arm };
  }
  const root: ILooseSwing | null = site.site.tangent ? swing(turns.root) : null;
  const grips: ILooseGrip[] = [
    ...own,
    ...site.points.map((point, k) => ({ node: system ? system.points[point] : point, point, share: 0, arm: null, swing: swing(turns.points[k]) })),
  ];
  if (root && site.root.rigid >= 0)
    grips.push({ node: system ? system.rigids[site.root.rigid] : site.root.rigid, point: -1, share: 0, arm: null, swing: root });
  return { grips, root };
}
