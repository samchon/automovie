import type { IWalkStepFootReach } from "../IWalkStepFootReach";

/**
 * The push-off pitch at a gap between the feet, degrees toes-down.
 */
export function preparePitch(
  push: number,
  reach: IWalkStepFootReach | undefined,
): (gap: number) => number {
  if (reach === undefined || reach.full === 0) return (): number => push;
  const l: number = reach.leg;
  function lengthening(gap: number): number {
    return Math.sqrt(l * l + (gap * gap) / 4) - l;
  }
  const full: number = lengthening(reach.full);
  if (full === 0) return (): number => push;
  const sine: number = Math.sin((push * Math.PI) / 180);
  return (gap: number): number =>
    (Math.asin(sine * Math.min(1, lengthening(gap) / full)) * 180) / Math.PI;
}
