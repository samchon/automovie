import { STATE } from "../free-flight/STATE";
import { pushBody } from "../free-flight/pushBody";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { readMomenta } from "./readMomenta";

/** Give free roots their outgoing speeds once, before either flight or a contact step. */
export function pushLooseRigids(
  { rigids }: ILooseCase,
  span: ILooseSpan,
  given: ILooseState,
  start: number,
): ILooseState {
  if (start !== span.start || span.pushes.length === 0) return given;
  const states = given.rigids.slice();
  // prepareSpan groups pushes by rigid in declaration order.
  for (let first = 0; first < span.pushes.length;) {
    const { rigid } = span.pushes[first]!;
    const { shape, mass } = rigids[rigid]!;
    const offset = STATE * rigid;
    let last = first + 1;
    while (last < span.pushes.length && span.pushes[last]!.rigid === rigid) ++last;
    states.set(pushBody(
      { body: shape, mass, outside: span.outside[rigid]! },
      given.rigids.subarray(offset, offset + STATE),
      start,
      span.pushes.slice(first, last).map(({ push }) => push),
    ), offset);
    first = last;
  }
  const momenta = readMomenta(rigids, states, start);
  return {
    ...given, rigids: states, rigidsBefore: states, momenta, momentaBefore: momenta, step: 0,
  };
}
