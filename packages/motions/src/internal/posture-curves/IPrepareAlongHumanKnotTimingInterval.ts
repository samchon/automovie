/**
 * A grid interval: the time it starts at, its path parameters, the velocity
 * there and the acceleration over it.
 */
export interface IPrepareAlongHumanKnotTimingInterval {
  start: number;
  s: number;
  end: number;
  velocity: number;
  u: number;
}
