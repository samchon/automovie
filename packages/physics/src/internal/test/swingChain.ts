/** A chain of points in a plane, by its links. */
export interface ISwungChain {
  /** Radians by which each link leaves the line straight down, from the held one outwards, and behind them radians per second. */
  readonly links: readonly number[];

  /** x, y, z of the held point and of each point behind it, metres, from the held one. */
  readonly places: readonly number[];

  /** The same of their speeds, metres per second, beside that of the held one. */
  readonly speeds: readonly number[];
}

/**
 * Let a chain without weight come back to the line straight down below a held point that gains speed.
 *
 * Each point has the law of a critically damped spring toward its place below the held one, and what holds its distance pulls along
 * its link alone. Taken across that link the pull is gone, which leaves one equation for each angle. They are solved from the held
 * point outwards by the method of Runge and Kutta of order four, in steps so short that its error counts nowhere here. So nothing of
 * the closed forms or of the projection of the followed parts is used.
 *
 * @param rates Radians per second at which each point comes back.
 * @param wide Metres of each link.
 * @param gain x and y of the acceleration of the held point at a second.
 * @param links Angles and their rates at the begin.
 */
export function swingChain(
  rates: readonly number[],
  wide: number,
  gain: (second: number) => readonly [number, number],
  links: readonly number[],
  start: number,
  end: number,
  steps: number = 4000,
): ISwungChain {
  const count: number = rates.length;
  const slope = (second: number, from: readonly number[]): number[] => {
    const out: number[] = [];
    let [x, y, u, v]: [number, number, number, number] = [0, 0, 0, 0];
    let [a, b]: readonly [number, number] = gain(second);
    for (const [k, rate] of rates.entries()) {
      const [sine, cosine, turn]: readonly [number, number, number] = [Math.sin(from[k]!), Math.cos(from[k]!), from[count + k]!];
      x += wide * sine;
      y -= wide * cosine;
      u += wide * turn * cosine;
      v += wide * turn * sine;
      const across: number = -2 * rate * (u * cosine + v * sine) -
        rate * rate * (x * cosine + (y + (k + 1) * wide) * sine) - a * cosine - b * sine;
      const turns: number = across / wide;
      out[k] = turn;
      out[count + k] = turns;
      a += wide * (turns * cosine - turn * turn * sine);
      b += wide * (turns * sine + turn * turn * cosine);
    }
    return out;
  };
  const step: number = (end - start) / steps;
  let state: readonly number[] = links;
  for (let n: number = 0; n < steps; ++n) {
    const second: number = start + n * step;
    const go = (rate: readonly number[], share: number): number[] => state.map((value, k) => value + share * step * rate[k]!);
    const first: readonly number[] = slope(second, state);
    const early: readonly number[] = slope(second + step / 2, go(first, 1 / 2));
    const late: readonly number[] = slope(second + step / 2, go(early, 1 / 2));
    const last: readonly number[] = slope(second + step, go(late, 1));
    state = state.map((value, k) => value + (step / 6) * (first[k]! + 2 * early[k]! + 2 * late[k]! + last[k]!));
  }
  const [places, speeds]: [number[], number[]] = [[0, 0, 0], [0, 0, 0]];
  for (let k: number = 0; k < count; ++k) {
    const [angle, turn]: readonly [number, number] = [state[k]!, state[count + k]!];
    const [sine, cosine]: readonly [number, number] = [Math.sin(angle), Math.cos(angle)];
    places.push(places[3 * k]! + wide * sine, places[3 * k + 1]! - wide * cosine, 0);
    speeds.push(speeds[3 * k]! + wide * turn * cosine, speeds[3 * k + 1]! + wide * turn * sine, 0);
  }
  return { links: state, places, speeds };
}
