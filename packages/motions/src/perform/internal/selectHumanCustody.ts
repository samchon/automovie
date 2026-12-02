import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";

/*
 * Select a prop's displayed grip, second hand, rest and flight cutoff at a film
 * second once from its sorted grip spans (`HumanPerformanceHold`): the latest
 * grip still holding carries it, a performer's other hand on a prop that
 * performer already holds steadies it, and with none holding, the one released
 * last left it.
 * Parameter grips: The prop's grip spans, sorted.
 * Returns: Of a film second, and whether a socket grip closing exactly at it
 * takes the prop, as a supplied pose used for aiming may, and whether a hand
 * closing exactly at it does, as one that ends a flight does, the carriers and
 * the last closure before the second.
 */
export function prepareSelectHumanCustody(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): (t: number, takeSocket: boolean, takeHand?: boolean) => IHumanCustody {
  return (
    t: number,
    takeSocket: boolean,
    takeHand: boolean = false,
  ): IHumanCustody => selected(grips, t, takeSocket, takeHand);
}

/*
 * The carriers of a film second.
 */
function selected(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  t: number,
  takeSocket: boolean,
  takeHand: boolean,
): IHumanCustody {
  // The latest grip still holding carries it; with none holding, the one released last left it.
  let active: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
  let steady: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
  let released: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;
  let since: number = -Infinity;
  const places: IHumanCustody["places"] = {
    active: -1,
    steady: -1,
    released: -1,
  };
  for (const [i, g] of grips.entries()) {
    // At closure the world frame comes from the previous carrier. A supplied
    // pose used for aiming can take the authored socket chain at that instant.
    const start: number = g.start;
    if (
      start > t ||
      (start === t &&
        g.bone === undefined &&
        (g.mount === undefined ? !takeHand : !takeSocket))
    )
      continue;
    if (start < t) since = Math.max(since, start);
    // A grip still holds at the second it ends: `HumanPerformanceHold.prepareFrame`
    // reads the pair of hands that release together at that second, and
    // `prepareHumanPropFrame` the same pair in its release stages.
    if (t <= g.end) {
      // A performer's other hand on a prop that performer already holds
      // steadies it and does not take it over: a camera's far end held
      // with the right hand on the grip.
      const steadies: boolean =
        active !== undefined &&
        active.bone === undefined &&
        active.mount === undefined &&
        g.bone === undefined &&
        g.mount === undefined &&
        active.subject === g.subject &&
        active.side !== g.side;
      if (!steadies) {
        active = g;
        steady = undefined;
        places.active = i;
        places.steady = -1;
      } else {
        steady = g;
        places.steady = i;
      }
    } else if (released === undefined || g.end >= released.end) {
      released = g;
      places.released = i;
    }
  }
  return { active, steady, released, since, places };
}
