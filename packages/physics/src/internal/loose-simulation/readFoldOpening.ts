/**
 * Radians beyond which an opening is read across the closed state, 270 degrees.
 *
 * An angle lies within half a turn to either side. From a flat rest no opening is wider than half a turn, and a closed fold
 * that rounding puts on its other side seems to be opened by a whole one. The limit lies in the middle of these two, a right
 * angle from both. It is an angle, so no rescaling of length, mass or time changes it.
 */
const ACROSS: number = 1.5 * Math.PI;

/**
 * Read by how much a fold is opened against its angle at rest, radians.
 *
 * Two faces that lie on each other are folded by half a turn to either side, and rounding tells
 * which. So a fold that is almost closed to the other side counts as one pressed a little too far.
 * Any other one goes back through flat, since cloth does not pass through itself.
 */
export function readFoldOpening(angle: number, rest: number): number {
  const opening: number = angle - rest;
  if (Math.abs(opening) <= ACROSS) return opening;
  return opening - Math.sign(opening) * 2 * Math.PI;
}
