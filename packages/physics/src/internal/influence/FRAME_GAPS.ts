import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameCalculus } from "./IFrameCalculus";
import type { IFrameGap } from "./IFrameGap";
import { boundMove } from "./boundMove";
import { sizeTimes } from "./sizeTimes";

/** What a frame that no state moves differs by. */
const SAME = { place: 0, turn: 0, drift: 0, sway: 0, slip: 0, spin: 0 } as const satisfies Partial<IFrameGap>;

/** Bounds how far frames differ between two states of a root at the same second, which may be any one of a time. */
export const FRAME_GAPS: IFrameCalculus<IFrameGap> = {
  move: (move, from, to) => {
    const { reach, speed, turning }: IFrameBound = boundMove(move, from, to);
    return { ...SAME, reach, speed, turning };
  },
  stay: ({ x, y, z }) => ({ ...SAME, reach: upperHypot3(x, y, z), speed: 0, turning: 0 }),
  carry: carryGap,
  // The way between both origins differs as both do, and the frame that sees it turns against it.
  relate: (own, seen) => {
    const way: IFrameGap = carryGap(
      { ...seen, reach: 0, speed: 0, place: 0, drift: 0, slip: 0 },
      {
        reach: (own.reach + seen.reach) * (1 + SPARE),
        speed: (own.speed + seen.speed) * (1 + SPARE),
        turning: own.turning,
        place: (own.place + seen.place) * (1 + SPARE),
        turn: own.turn,
        drift: (own.drift + seen.drift) * (1 + SPARE),
        sway: own.sway,
        slip: (own.slip + seen.slip) * (1 + SPARE),
        spin: own.spin,
      },
    );
    return { ...way, sway: (way.sway + sizeTimes(seen.turn, seen.turning)) * (1 + SPARE) };
  },
  align: (place, attitude) => ({
    ...place,
    turning: attitude?.turning ?? Infinity,
    turn: attitude?.turn ?? 2,
    sway: attitude?.sway ?? Infinity,
    spin: attitude?.spin ?? Infinity,
  }),
  mean: (members, shares) => {
    const mean = (key: "reach" | "speed" | "place" | "drift" | "slip"): number =>
      members.reduce((sum, own, member) => (sum + sizeTimes(shares[member]!, own[key])) * (1 + SPARE), 0);
    return {
      ...SAME,
      reach: mean("reach"),
      speed: mean("speed"),
      turning: 0,
      place: mean("place"),
      drift: mean("drift"),
      slip: mean("slip"),
    };
  },
};

/**
 * Bound a frame that moves inside another one.
 *
 * Its origin is `c + R p` and has the speed `v + w x R p + R u`. The change of each product is that of one factor times the
 * greatest size of the other one.
 */
function carryGap(carrier: IFrameGap, own: IFrameGap): IFrameGap {
  /** How far the lever in the carrier differs, in world axes. */
  const lever: number = (sizeTimes(carrier.turn, own.reach) + own.place) * (1 + SPARE);
  return {
    reach: (carrier.reach + own.reach) * (1 + SPARE),
    speed: (carrier.speed + sizeTimes(carrier.turning, own.reach) + own.speed) * (1 + SPARE),
    turning: (carrier.turning + own.turning) * (1 + SPARE),
    place: (carrier.place + lever) * (1 + SPARE),
    turn: Math.min(2, (carrier.turn + own.turn) * (1 + SPARE)),
    drift: (
      carrier.drift +
      sizeTimes(carrier.turning, lever) +
      sizeTimes(carrier.sway, own.reach) +
      sizeTimes(carrier.turn, own.speed) +
      own.drift
    ) * (1 + SPARE),
    sway: (carrier.sway + sizeTimes(carrier.turn, own.turning) + own.sway) * (1 + SPARE),
    slip: (carrier.slip + sizeTimes(carrier.spin, own.reach) + own.slip) * (1 + SPARE),
    spin: (carrier.spin + own.spin) * (1 + SPARE),
  };
}
