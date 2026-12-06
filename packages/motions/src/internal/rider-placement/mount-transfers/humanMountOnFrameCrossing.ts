/**
 * The seconds the pelvis crosses to the seat over: late astride, after the
 * far leg has left the floor, to the contact at 80 % of the climb; from the
 * start onto a seat sat with the legs ahead.
 * Parameter climb: The climb's seconds.
 * Parameter astride: Whether the seat is sat astride.
 * Returns: The crossing's first and last seconds.
 */
export function humanMountOnFrameCrossing(
  climb: number,
  astride: boolean,
): readonly [number, number] {
  return astride ? [0.3 * climb, 0.8 * climb] : [0, 0.7 * climb];
}
