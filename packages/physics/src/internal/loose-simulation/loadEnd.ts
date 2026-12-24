import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseLoad } from "./ILooseLoad";
import { readMade } from "./readMade";
import { turnEndSite } from "./turnEndSite";
import { turnSwing } from "./turnSwing";

/**
 * Hand a push on an end of a hold to what carries it.
 *
 * Points bear their part by themselves, so only what leads and what is rigid stands in the answer, and the root
 * of a body as far as it takes part in the turn of a place on points. What carries an end that is made of
 * others gets its share of the push at its own place. The shares add up to the push, their moments too.
 */
export function loadEnd(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  { points, weights, mover, rigid, own, site, made }: ILooseEnd,
  push: IPush,
  places: Float64Array,
  states: Float64Array,
  second: number,
): readonly ILooseLoad[] {
  const { statement, force, moment, point } = push;
  if (made) {
    const { reading, shares, seats } = readMade(
      one,
      { made, own },
      places,
      states,
      second,
    );
    /** From the end to the place of the push, which goes with it. */
    const ahead: readonly number[] = point.map(
      (value, axis) => value - reading.place[axis],
    );
    return made.members.flatMap(({ end }, member) => {
      const share: number = shares[member];
      if (share === 0) return [];
      const [a, b, c]: readonly number[] = seats[member].map((value, axis) => value + ahead[axis]);
      return loadEnd(one, end, { statement, force: [share * force[0], share * force[1], share * force[2]], moment: [share * moment[0], share * moment[1], share * moment[2]], point: [a, b, c] }, places, states, second);
    });
  }
  if (rigid >= 0) return [{ ...push, mover: -1, rigid }];
  if (mover >= 0) return [{ ...push, mover, rigid: -1 }];
  if (!site?.site.tangent) return [];
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => point[axis] - points.reduce((sum, number, k) => sum + weights[k] * places[3 * number + axis], 0),
  );
  return [
    {
      statement,
      mover: site.root.rigid >= 0 ? -1 : site.root.mover,
      rigid: site.root.rigid,
      point,
      force: [0, 0, 0],
      moment: turnSwing(
        {
          turn: turnEndSite(one, site, places, states, second).root,
          arm: [x, y, z],
        },
        [...force, ...moment],
      ),
    },
  ];
}

/** What an end receives. */
type IPush = Pick<ILooseLoad, "statement" | "force" | "point"> & { readonly moment: readonly [number, number, number] };
