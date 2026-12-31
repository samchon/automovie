import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "./SPARE";

/**
 * Bound how fast an arc goes and turns between two seconds after its begin.
 *
 * Its speed and the inner part of its turning are linear in the time, so each is greatest at an end. The eased shift
 * `f` over `d` seconds adds at most `1.5 f / d` and `6 f / d²`.
 *
 * The attitude after `t` seconds turns by the vector `a = t (w + t k / 2)`. Where the turning `w` at the begin and
 * its change `k` point in different directions, the rate of that turn is not quite the `w + t k` that the arc states. The
 * two differ by at most `|a| / 2` times the part of `w + t k` across `a`, which is `t² |w x k| / 4`. Over a time `s`
 * a rate that is off by `e` leads no further astray than a change of the rate by `2 e / s`, which is therefore added.
 *
 * @param from Seconds after the begin.
 * @param to Seconds after the begin, rounded up.
 */
export function boundArc({ speed, pull, turning, twist, sway, shift, duration }: {
  /** Metres per second at the begin. */
  readonly speed: Triple;

  /** Metres per second squared. */
  readonly pull: Triple;

  /** Radians per second at the begin, without the sway. */
  readonly turning: Triple;

  /** Radians per second squared. */
  readonly twist: Triple;

  /** Radians per second by which the turning itself is turned. */
  readonly sway: Triple;

  /** Metres by which the end is moved. */
  readonly shift: Triple;

  /** Seconds of the whole arc. */
  readonly duration: number;
}, from: number, to: number): AutoMoviePhysicsInfluencePreparing.IPace & { readonly rateError: number } {
  const [wx, wy, wz]: Triple = turning;
  const [kx, ky, kz]: Triple = twist;
  const change: number = upperHypot3(kx, ky, kz);
  const outer: number = upperHypot3(sway[0], sway[1], sway[2]);
  const eased: number = upperDiv(upperHypot3(shift[0], shift[1], shift[2]), duration);
  const spin: number = boundRate(turning, twist, from, to);
  const across: number = upperSum(
    upperHypot3(wy * kz - wz * ky, wz * kx - wx * kz, wx * ky - wy * kx),
    upperProduct(SPARE, upperProduct(upperHypot3(wx, wy, wz), change)),
  );
  const astray: number = upperProduct(upperProduct(to, to), across) / 4;
  return {
    rateError: astray,
    speed: upperSum(boundRate(speed, pull, from, to), upperProduct(1.5, eased)),
    turning: upperSum(spin, outer),
    acceleration: upperSum(
      upperHypot3(pull[0], pull[1], pull[2]),
      upperDiv(upperProduct(6, eased), duration),
    ),
    twist: upperSum(
      upperSum(change, upperProduct(outer, spin)),
      upperDiv(upperProduct(2, astray), lowerSum(to, -from)),
    ),
  };
}

/** Bound a rate that changes evenly. */
function boundRate(first: Triple, change: Triple, from: number, to: number): number {
  const at = (seconds: number): number =>
    upperHypot3(
      first[0] + seconds * change[0],
      first[1] + seconds * change[1],
      first[2] + seconds * change[2],
    );
  // Both terms may cancel, so the margin follows their sizes.
  const terms: number = upperSum(
    upperHypot3(first[0], first[1], first[2]),
    upperProduct(to, upperHypot3(change[0], change[1], change[2])),
  );
  return upperSum(Math.max(at(from), at(to)), upperProduct(SPARE, terms));
}

type Triple = readonly [number, number, number];
