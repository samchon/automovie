import type { IWindFinding } from "./IWindFinding";

/**
 * Tell a beam that the wind can bend beyond the slope up to which its law holds.
 *
 * The law takes the moments of the straight beam and gives `atan(s)` for the slope `s` that they
 * find at the tip. Below a slope of 1 its error, with `T` the true turn of the tip in radians, is at most
 *
 * - `s³ / 2` for a load that keeps its size and its way. Bending shortens each lever by the
 *   cosine of the turn at most, so `T` lies between `s cos(s)` and `s`.
 * - `3 s³ / 2` where the wind blows square to the beam at rest and presses on each piece of it square
 *   to that piece, by the square of the share of its speed that meets the piece so. The press then
 *   falls by `cos²(T)` at most, so `T` lies between `s cos³(s)` and `s`.
 *
 * No part of the beam turns further than the tip, so the moment at every place keeps these shares too.
 * Where the straight beam has the slope `r`, the turn there errs by at most `r s² / 2` or `3 r s² / 2`.
 *
 * At a slope of 1 the first bound passes a half of the turn itself, so from there on nothing useful
 * bounds it. The second passes it at about 0.6. For a wind that blows aslant to the beam at rest a
 * turn can also raise the press, and only the first bound holds.
 *
 * @param slope Upper bound of the slope at the tip, or `Infinity` for wind without a bound.
 */
export function tellSteepBend(told: IWindFinding[], slope: number): void {
  if (slope < 1) return;
  told.push({
    domain: "constraint",
    kind: "range",
    severity: "warning",
    cause: "beam",
    axis: "beam.stiffness",
    path: "$input.beam.stiffness",
    value: slope,
    feasible: { kind: "range", minimum: 0, maximum: 1, unit: "1" },
    expected: "a beam that the wind bends to a slope below 1",
    reason: `The wind can bend the tip to ${slope === Infinity ? "any slope" : `a slope of ${slope}`}, and the law of the beam holds for slopes well below 1. Its turn there is a rough one.`,
    fix: "State a stiffer, thicker or shorter beam, or a weaker wind.",
  });
}
