import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IShapeBound } from "./IShapeBound";
import { joinTerms } from "./joinTerms";
import { upperTotal } from "./upperTotal";

/**
 * Bound how the rate of the turning of a body changes along an arc, seen from the axes that go with its sway.
 *
 * The moment about the centre of mass is that about the root less the lever, which turns with the body and slides
 * where its shape changes, across the force. The inverse of the inertia is its mean, which no turning changes, and a rest
 * of half of the `tilt`, which turns with the body on both sides. Where the inertia changes by `A s + B s²`, its inverse is no
 * greater than the series of `1 / (j - A s - B s²)` with the least inertia `j`. Each factor is bounded by its Taylor coefficients.
 *
 * @param rotation The Taylor coefficients of the rotation, from the order 0 on.
 * @param lever Those of the lever in the world, from the order 0 on.
 * @param outer Turning of the sway, radians per second.
 * @returns The change of the rate, and the greatest size of the moment about the centre of mass.
 */
export function boundSpinChange(
  { force, moment }: AutoMoviePhysicsInfluencePreparing.IWrenchChange,
  { light, tilt, inertia: [slope, bend] }: IShapeBound,
  rotation: readonly number[],
  lever: readonly number[],
  outer: number,
): { readonly change: AutoMoviePhysicsInfluencePreparing.IChange; readonly moment: number } {
  const three = (terms: readonly number[]): readonly number[] => [0, 1, 2].map((order) => terms[order] ?? Infinity);
  const crossed: readonly number[] = joinTerms(lever, three(force.terms));
  const about: readonly number[] = three(moment.terms).map((one, order) => upperSum(one, crossed[order]!));
  const rest: number = upperSum(moment.rest, upperProduct(lever[0]!, force.rest));

  const square: number = upperProduct(light, light);
  const swelling: number = upperProduct(slope, square);
  const turned: readonly number[] = joinTerms(joinTerms(rotation, rotation.slice(0, 3)), [
    tilt / 2,
    swelling,
    upperSum(upperProduct(upperProduct(slope, swelling), light), upperProduct(bend, square)),
  ]);
  // The mean and half of the difference are the greatest inverse together.
  const inverse: readonly number[] = [light, turned[1]!, turned[2]!];
  return {
    change: {
      terms: joinTerms([1, outer, upperProduct(outer, outer) / 2], joinTerms(inverse, about)),
      rest: upperProduct(light, rest),
    },
    moment: upperTotal(about[0]!, rest),
  };
}
