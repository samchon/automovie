import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { readMomenta } from "./readMomenta";

/** Share of the tolerance that a touch sinks in under the weight of everything that is loose. */
const SINKS: number = 1 / 50;

/** Fall of a body on the ground, metres per second squared. It sets a size and no weight. */
const FALL: number = 9.80665;

/** Halvings of a sixtieth of a second with which a movement is begun. In trials most needed no more. */
const LEVEL: number = 2;

/**
 * Create a state in which nothing touches and nothing before counts.
 *
 * @param laid Places and speeds of all points and rigid bodies, and the coordinates of the
 *   loose joints. The friction of these holds them where they are.
 */
export function createState(
  { masses, lengths, holds, joints, rigids, solids, distance }: ILooseCase,
  laid: Pick<ILooseState, "places" | "speeds" | "rigids" | "turns">,
  second: number,
): ILooseState {
  const slots: number = (masses.length + lengths.length) * solids.length;
  const mass: number = masses.reduce((sum, one) => sum + one, 0) + rigids.reduce((sum, one) => sum + one.mass, 0);
  const momenta: Float64Array = readMomenta(rigids, laid.rigids, second);
  return {
    ...laid, before: laid.places, past: laid.speeds, rates: new Float64Array(laid.places.length),
    lengths: lengths.slice(), pulls: new Float64Array(lengths.length + HELD * (holds.length + joints.length)),
    rigidsBefore: laid.rigids, momenta, momentaBefore: momenta, gains: new Float64Array(6 * rigids.length),
    turnsBefore: laid.turns, grips: laid.turns, bonds: new Float64Array(4 * holds.length), spots: [], loosed: new Set(),
    step: 0, calm: 0, level: LEVEL, give: (SINKS * distance) / (mass * FALL),
    marks: new Uint8Array(slots), anchors: new Float64Array(3 * slots), sunk: new Float64Array(slots), parted: new Uint8Array(holds.length),
    rest: laid.places, rigidsRest: laid.rigids, since: second,
  };
}
