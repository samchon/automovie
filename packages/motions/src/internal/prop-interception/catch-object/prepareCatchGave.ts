/**
 * How much of the give is done at `u` of it: the cubic from the meeting speed
 * to rest (Hermite: s(0) = 0, s'(0) = meeting, s(1) = GIVE, s'(1) = 0), the
 * constant deceleration 2u - u² when the meeting speed is the give's own.
 */
export function prepareCatchGave(lead: number): (u: number) => number {
  const square: number = 3 - 2 * lead;
  const cube: number = lead - 2;
  return (u: number): number => lead * u + square * u * u + cube * u * u * u;
}
