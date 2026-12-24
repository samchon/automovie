import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { readMomenta } from "./readMomenta";

/** Take all speeds from a state. Nothing before it counts any more. */
export function stopState(
  { rigids: bodies }: ILooseCase,
  state: ILooseState,
  second: number,
): ILooseState {
  const speeds: Float64Array = new Float64Array(state.speeds.length);
  const rigids: Float64Array = state.rigids.map((value, k) => (k % STATE < 7
    ? value
    : 0));
  const momenta: Float64Array = readMomenta(bodies, rigids, second);
  return {
    ...state,
    speeds,
    past: speeds,
    before: state.places,
    attitudesBefore: state.attitudes,
    rates: new Float64Array(speeds.length),
    rigids,
    rigidsBefore: rigids,
    momenta,
    momentaBefore: momenta,
    gains: new Float64Array(6 * bodies.length),
    turnsBefore: state.turns,
    step: 0,
    calm: 0,
  };
}
