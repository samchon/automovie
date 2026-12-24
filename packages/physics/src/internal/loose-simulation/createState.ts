import { HELD } from "./HELD";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { createSwept } from "./createSwept";
import { layAttitudes } from "./layAttitudes";
import { measurePieces } from "./measurePieces";
import { readBase } from "./readBase";
import { readClamps } from "./readClamps";
import { readMomenta } from "./readMomenta";

/** Share of the tolerance that a touch sinks in under the weight of everything that is loose. */
const SINKS: number = 1 / 50;

/**
 * Create a state in which nothing touches and nothing before counts.
 *
 * @param laid Places and speeds of all points and rigid bodies, and the coordinates of the
 *   loose joints. The friction of these holds them where they are.
 * @param bases Rest place of each point, as {@link ILooseState.bases}.
 */
export function createState(
  one: ILooseCase,
  laid: Pick<ILooseState, "places" | "speeds" | "rigids" | "turns">,
  second: number,
  bases: Float64Array,
): ILooseState {
  const { masses, pieces, holds, joints, relations, rigids, solids, distance } = one;
  const base: Float64Array = readBase(one, bases, second);
  const lengths: Float64Array = measurePieces(pieces, base);
  const attitudes: Float64Array = layAttitudes(
    one,
    base,
    laid.places,
    readClamps(one, laid.rigids, second, "right"),
  );
  const slots: number = (masses.length + lengths.length) * solids.length;
  const mass: number = masses.reduce((sum, one) => sum + one, 0) +
    rigids.reduce((
    sum,
    one,
  ) => sum + one.mass, 0);
  const momenta: Float64Array = readMomenta(rigids, laid.rigids, second);
  return {
    ...laid,
    before: laid.places,
    past: laid.speeds,
    rates: new Float64Array(laid.places.length),
    lengths,
    bases,
    attitudes,
    attitudesBefore: attitudes,
    swept: createSwept(one),
    pulls: new Float64Array(
      lengths.length + HELD * (holds.length + joints.length) + relations.length,
    ),
    rigidsBefore: laid.rigids,
    momenta,
    momentaBefore: momenta,
    gains: new Float64Array(6 * rigids.length),
    turnsBefore: laid.turns,
    grips: laid.turns,
    sides: new Float64Array(laid.turns.length),
    bonds: new Float64Array(4 * holds.length),
    spots: [],
    loosed: new Set(),
    step: 0,
    calm: 0,
    level: one.meshes ? FINE : LEVEL,
    give: (SINKS * distance) / (mass * FALL),
    marks: new Uint8Array(slots),
    anchors: new Float64Array(3 * slots),
    sunk: new Float64Array(slots),
    laps: [],
    parted: new Uint8Array(holds.length),
    gone: [],
    rest: laid.places,
    rigidsRest: laid.rigids,
    since: second,
  };
}

/** Fall of a body on the ground, metres per second squared. It sets a size and no weight. */
const FALL: number = 9.80665;

/** Halvings of a sixtieth of a second with which a movement is begun. In trials most needed no more. */
const LEVEL: number = 2;

/** The same with sheets or volumes: steps of a 960th of a second, in which each condition is met once. */
const FINE: number = 4;
