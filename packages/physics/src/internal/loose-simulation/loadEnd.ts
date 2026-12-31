import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndParts } from "./ILooseEndParts";
import type { ILooseEndReading } from "./ILooseEndReading";
import type { ILooseLoad } from "./ILooseLoad";
import { passPush } from "./passPush";
import { readEnd } from "./readEnd";
import { readMade } from "./readMade";
import { spotEnd } from "./spotEnd";
import { turnEndSite } from "./turnEndSite";
import { turnSwing } from "./turnSwing";

/**
 * Hand a push on an end of a hold to what carries it.
 *
 * Points bear their part by themselves, so only what leads and what is rigid stands in the answer, and the root
 * of a body as far as it takes part in the turn of a place on points. What carries an end that is made of
 * others gets its share of the push at its own place, as `readMade` tells.
 *
 * @param known The end as `readEnd` reads it at the same places, states and second, for a caller that has it already.
 */
export function loadEnd(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  given: ILooseEnd,
  push: IPush,
  places: Float64Array,
  states: Float64Array,
  second: number,
  known?: ILooseEndReading,
  side: "left" | "right" = "left",
): readonly ILooseLoad[] {
  const { points, weights, mover, rigid, own, site, made }: ILooseEnd = spotEnd(
    given,
    second,
    side,
  );
  const { statement, force, moment, point } = push;
  if (made) {
    const { place, parts } = known ?? readMade(
      readEnd,
      one,
      { made, own },
      places,
      states,
      second,
      side,
    );
    const { inner, shares, seats, passTo }: ILooseEndParts = parts!;
    /** From the end to the place of the push, which goes with it. */
    const ahead: readonly [number, number, number] = [
      point[0] - place[0],
      point[1] - place[1],
      point[2] - place[2],
    ];
    return made.members.flatMap(({ end }, member) => {
      const share: number = shares[member];
      if (share === 0) return [];
      const [a, b, c]: readonly number[] = seats[member].map(
        (value, axis) => value + ahead[axis],
      );
      const [x, y, z, u, v, w] = passPush(passTo(member, ahead), [
        ...force,
        ...moment,
      ]);
      return loadEnd(
        one,
        end,
        {
          statement,
          force: [share * x, share * y, share * z],
          moment: [share * u, share * v, share * w],
          point: [a, b, c],
        },
        places,
        states,
        second,
        inner[member],
        side,
      );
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
      cord: site.points,
      force: [0, 0, 0],
      moment: turnSwing(
        {
          turn: turnEndSite(one, site, places, states, second, "root", side).root,
          arm: [x, y, z],
        },
        [...force, ...moment],
      ),
    },
  ];
}

/** What an end receives. */
type IPush = Pick<ILooseLoad, "statement" | "force" | "point"> & { readonly moment: readonly [number, number, number] };
