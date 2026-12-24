import type { ILooseState } from "./ILooseState";

const [NONE, FEW]: readonly [Float64Array, Uint8Array] = [
  new Float64Array(0),
  new Uint8Array(0),
];

/**
 * Keep of the state behind a step only what its events and loads are read from, because there are hundreds of
 * them in a frame of small steps.
 *
 * @param places Whether its places are read too.
 */
export function slimState(state: ILooseState, places: boolean): ILooseState {
  return {
    ...state,
    places: places ? state.places : NONE,
    speeds: NONE,
    before: NONE,
    past: NONE,
    rates: NONE,
    marks: FEW,
    anchors: NONE,
    sunk: NONE,
    bases: NONE,
    rest: NONE,
    pulls: NONE,
    attitudes: NONE,
    attitudesBefore: NONE,
    swept: null,
    laps: [],
    spots: [],
  };
}
