import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IDrift } from "./IDrift";
import type { IMiss } from "./IMiss";
import type { IShapeBound } from "./IShapeBound";
import { TRIES } from "./TRIES";
import { WIDER } from "./WIDER";
import { upperTotal } from "./upperTotal";

/**
 * Enclose how far a true flight goes away from a given one over a part of a step.
 *
 * Widths `S` and `Q` of the error of both speeds are assumed. They hold when the error that follows from them is smaller, since an
 * error that grows without a jump would have to pass them first.
 *
 * With `w = e - d`, the error `e` less what the mean pull misses, the rate of `w` is how much the forces differ between both
 * flights. Three bounds of its growth hold, and the least one counts.
 *
 * - Each speed grows by no more than the time times the whole difference.
 * - A part `L` of the force and `N` of the moment is a loss, `L · Δv + N · Δω <= 0` with the speeds of the root. For the centre of mass,
 *   from which the lever `r` leads to the root, that is `L · e_v + N_c · e_ω <= |L| (c' + W |c|) θ` with the moment `N_c` about it, the
 *   turning `W`, the rate `c'` of the centre in the body and the turn `θ` between both. So `w_v² / 2` grows by at most
 *   `|L| ((c' + W |c|) θ + |d_v|) + |N_c| Q` over the mass, and by what the driving part adds.
 * - The energy `u² = m |w_v|² + w_ω · J w_ω` takes the loss of both speeds together. It is driven by the rest, by the inertia of the
 *   true attitude being another one than that of the given flight, and by an inertia that turns or swells:
 *   `u' <= g + κ u / 2 + b / u`, so `u <= (g h + √(u₀² + 2 b h)) / (1 - κ h / 2)`.
 *
 * So the error of a body with one inertia grows no faster than its forces drive it, however stiff a loss is, and one of a body
 * with unequal inertias in addition by how fast it turns.
 *
 * @param length Seconds of the part.
 * @param pace Of the centre of mass.
 * @param astray Radians by which the attitude of the given flight leaves the turning that it states, over the part.
 * @param pulled Greatest size of the force on the given flight.
 * @param moment That of the moment about its centre of mass.
 * @param off What the mean pull misses of the speed.
 * @param spun What the mean change of the turning misses of the turning speed.
 * @param vary Bound how far the forces differ for roots that are so far apart.
 * @param gap What both flights are apart at the begin.
 * @returns What they are apart at the end, and how far the root was in between. `null` where no width holds.
 */
export function encloseDrift({ length, mass, shape, pace, astray, pulled, moment, off, spun, vary }: {
  readonly length: number;
  readonly mass: number;
  readonly shape: IShapeBound;
  readonly pace: AutoMoviePhysicsInfluencePreparing.IPace;
  readonly astray: number;
  readonly pulled: number;
  readonly moment: number;
  readonly off: IMiss;
  readonly spun: IMiss;
  readonly vary: (apart: AutoMoviePhysicsInfluencePreparing.IApart) => AutoMoviePhysicsInfluencePreparing.IVariation;
}, gap: IDrift): { readonly gap: IDrift; readonly place: number; readonly speed: number; readonly turning: number } | null {
  const { least, most, light, tilt, centre: [reach, slide], inertia: [swell] } = shape;
  const [heavy, thin, thick]: readonly [number, number, number] = [rootOf(mass, false), rootOf(least, false), rootOf(most, true)];
  const stored = (speed: number, turning: number): number =>
    upperHypot3(upperProduct(rootOf(mass, true), speed), upperProduct(thick, turning), 0);
  const begun: number = Math.min(gap.energy, stored(gap.speed, gap.turning));
  /** How fast the lever goes at the attitude of one flight. */
  const swing: number = upperSum(slide, upperProduct(pace.turning, reach));
  let speed: number = upperProduct(WIDER, upperSum(gap.speed, off.most));
  let turning: number = upperProduct(WIDER, upperSum(gap.turning, spun.most));
  for (let round: number = 0; round < TRIES; ++round) {
    const turn: number = upperTotal(gap.turn, upperProduct(length, turning), astray);
    const by: AutoMoviePhysicsInfluencePreparing.IVariation = vary({
      place: upperTotal(gap.place, upperProduct(length, speed), upperProduct(reach, turn)),
      turn,
      speed: upperTotal(speed, upperProduct(reach, turning), upperProduct(swing, turn)),
      turning,
    });
    /** Turns the difference of a wrench at the root into that of the moment about the centre of mass. */
    const aside = (one: AutoMoviePhysicsInfluencePreparing.IWrenchSize): number =>
      upperTotal(one.moment, upperProduct(reach, one.force), upperProduct(upperProduct(reach, turn), pulled));
    /** Difference of the change of the turning, for the inertia is turned with each attitude. */
    const tilted: number = upperProduct(upperProduct(tilt, turn), moment);
    const lost: number = upperSum(by.force, by.driving.force);
    const lostMoment: number = upperTotal(by.moment, by.driving.moment, upperProduct(reach, lost));
    const drained: number = upperProduct(lost, upperSum(upperProduct(swing, turn), off.most));
    /** Root of what a loss leaves over the part, from a root at the begin. */
    const keep = (before: number, rate: number): number =>
      rootOf(upperSum(upperProduct(before, before), 2 * upperProduct(length, rate)), true);

    const swells: number = upperDiv(
      upperSum(upperProduct(upperSum(pace.turning, turning), Math.max(0, upperSum(most, -least))), swell),
      least,
    );
    const shrink: number = lowerSum(1, -upperProduct(length, swells) / 2);
    const driven: number = upperHypot3(
      upperDiv(by.driving.force, heavy),
      upperSum(upperDiv(aside(by.driving), thin), upperProduct(thick, tilted)),
      0,
    );
    // A body without an inertia about some axis keeps no energy that would tell its turning.
    const energy: number = shrink > 0 && least > 0
      ? upperDiv(
        upperSum(upperProduct(length, driven), keep(begun, upperSum(drained, upperProduct(lostMoment, spun.most)))),
        shrink,
      )
      : Infinity;

    const grown: number = Math.min(
      upperSum(gap.speed, upperProduct(length, upperDiv(by.force, mass))),
      upperSum(
        upperProduct(length, upperDiv(by.driving.force, mass)),
        keep(gap.speed, upperDiv(upperSum(drained, upperProduct(lostMoment, turning)), mass)),
      ),
      upperDiv(energy, heavy),
    );
    const spin: number = Math.min(
      upperSum(gap.turning, upperProduct(length, upperSum(upperProduct(light, aside(by)), tilted))),
      upperDiv(energy, thin),
    );
    const [found, foundSpin]: readonly [number, number] = [upperSum(grown, off.most), upperSum(spin, spun.most)];
    if (found === Infinity || foundSpin === Infinity) return null;
    const [holds, holdsSpin]: readonly [boolean, boolean] = [found < speed || found === 0, foundSpin < turning || foundSpin === 0];
    if (holds && holdsSpin) {
      const last: number = upperTotal(gap.turn, upperProduct(length, foundSpin), astray);
      return {
        gap: {
          place: upperTotal(gap.place, upperProduct(length, grown), off.sum),
          turn: last,
          speed: upperSum(grown, off.last),
          turning: upperSum(spin, spun.last),
          energy: upperSum(energy, stored(off.last, spun.last)),
        },
        place: upperTotal(gap.place, upperProduct(length, found), upperProduct(reach, last)),
        speed: found,
        turning: foundSpin,
      };
    }
    if (!holds) speed = upperProduct(WIDER, found);
    if (!holdsSpin) turning = upperProduct(WIDER, foundSpin);
  }
  return null;
}

/** Root of a number that is at least 0, rounded up or down. */
function rootOf(one: number, upper: boolean): number {
  if (one === 0 || one === Infinity) return one;
  const root: number = Math.sqrt(one);
  return AutoMovieGeometryMath.adjacentFloat64(root, upper);
}
