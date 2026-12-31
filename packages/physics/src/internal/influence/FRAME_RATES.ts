import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { IFrameCalculus } from "./IFrameCalculus";
import type { IFrameRates } from "./IFrameRates";
import type { IRates } from "./IRates";
import { addRates } from "./addRates";
import { boundMoveRates } from "./boundMoveRates";
import { multiplyRates } from "./multiplyRates";
import { scaleRates } from "./scaleRates";
import { stillRates } from "./stillRates";

/** An attitude of which nothing but its size is known. */
const LOOSE: IRates = { terms: [1 + SPARE, Infinity, Infinity, Infinity, Infinity, Infinity], rest: 0 };

/** Bounds frames up to all rates that a law of their movement needs. */
export const FRAME_RATES: IFrameCalculus<IFrameRates> = {
  move: boundMoveRates,
  stay: ({ x, y, z }) => ({ place: stillRates(upperHypot3(x, y, z)), turn: stillRates(1 + SPARE) }),
  carry: (carrier, own) => ({
    place: addRates(carrier.place, multiplyRates(carrier.turn, own.place)),
    turn: multiplyRates(carrier.turn, own.turn),
  }),
  relate: (own, seen) => ({
    place: multiplyRates(seen.turn, addRates(own.place, seen.place)),
    turn: multiplyRates(seen.turn, own.turn),
  }),
  align: ({ place }, attitude) => ({ place, turn: attitude?.turn ?? LOOSE }),
  mean: (members, shares) => ({
    place: members.reduce((sum, { place }, member) => addRates(sum, scaleRates(place, shares[member]!)), stillRates(0)),
    turn: stillRates(1 + SPARE),
  }),
};
