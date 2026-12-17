/** Test the monotone Hermite limit with a stop at the opposite end. */
export function joinsGripAngle(
  travel: number,
  span: number,
  rate: number,
): boolean {
  return Math.sign(travel) === Math.sign(rate) &&
    Math.abs(rate) <= 3 * Math.abs(travel / span);
}
