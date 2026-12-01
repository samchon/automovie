import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { prepareHumanLastAtOrBelow } from "./humanLastAtOrBelow";

/*
 * The path parameter, its rate and its acceleration at a second of a timed
 * piece (toppra `ConstAccel::evalParams`): s_i + ṡ_i τ + u_i τ² / 2 on the
 * grid interval reached.
 * Parameter timed: The timed piece.
 * Returns: The reader of s, ṡ and s̈ from the second since the piece's start,
 * held within its span.
 */
export function prepareAlongHumanKnotTiming(
  timed: IHumanKnotTimingTimed,
): (t: number) => [number, number, number] {
  const duration: number = timed.duration;
  const at: ReturnType<typeof prepareHumanLastAtOrBelow> =
    prepareHumanLastAtOrBelow(timed.times, timed.accelerations.length - 1);
  const intervals: readonly IInterval[] = timed.accelerations.map(
    (u: number, i: number): IInterval => ({
      start: timed.times[i]!,
      s: timed.gridpoints[i]!,
      end: timed.gridpoints[i + 1]!,
      velocity: timed.velocities[i]!,
      u,
    }),
  );
  return (t: number): [number, number, number] => {
    const held: number = Math.min(duration, Math.max(0, t));
    const { start, s, end, velocity, u }: IInterval = intervals[at(held)]!;
    const dt: number = held - start;
    return [
      Math.min(end, s + velocity * dt + 0.5 * u * dt * dt),
      Math.max(0, velocity + u * dt),
      u,
    ];
  };
}

/*
 * A grid interval: the second it starts at, its path parameters, the velocity
 * there and the acceleration over it.
 */
interface IInterval {
  start: number;
  s: number;
  end: number;
  velocity: number;
  u: number;
}
