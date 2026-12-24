import type { ILooseCase } from "./ILooseCase";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseState } from "./ILooseState";
import { readEnd } from "./readEnd";
import { readOpen } from "./readOpen";

/**
 * Read how far the ends of a hold may still stand apart at the end of a step, metres in the world.
 *
 * It is the gap at the begin of the step, shortened as the time to close asks. So a gap needs no memory, what
 * hinders the closing never makes it jump, and a request that goes on in the middle closes as one long request does.
 *
 * @param from The state at the begin of the step.
 * @param start Its second.
 * @param end The second at the end of the step.
 */
export function readOpening(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  hold: ILooseHold,
  { places, rigids }: Pick<ILooseState, "places" | "rigids">,
  start: number,
  end: number,
): readonly [number, number, number] {
  const before: number = readOpen(hold, start);
  if (before === 0) return [0, 0, 0];
  const share: number = readOpen(hold, end) / before;
  const [near, far]: readonly (readonly number[])[] = [hold.a, hold.b].map(
    (own) => readEnd(one, own, places, rigids, start).place,
  );
  return [
    share * (near[0] - far[0]),
    share * (near[1] - far[1]),
    share * (near[2] - far[2]),
  ];
}
