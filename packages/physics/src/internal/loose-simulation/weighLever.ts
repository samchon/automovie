import type { ILooseLever } from "./ILooseLever";
import type { ILooseSweep } from "./ILooseSweep";
import { answersPush } from "./answersPush";
import { turnRigid } from "./turnRigid";

/** Read by how much both sides of a touch part along a direction for each newton in a small step, metres. */
export function weighLever(
  { length, lightness, inerts }: ILooseSweep,
  lever: ILooseLever,
  way: readonly number[],
): number {
  const { points, shares, rigid, arm } = lever;
  let sum: number = 0;
  for (let k: number = 0; k < points.length; ++k)
    if (
    answersPush(lever, shares[k])
  )
    sum += shares[k] * shares[k] * lightness[points[k]];
  if (rigid >= 0 && answersPush(lever, -1)) {
    const own: readonly number[] = [
      way[0],
      way[1],
      way[2],
      arm[1] * way[2] - arm[2] * way[1],
      arm[2] * way[0] - arm[0] * way[2],
      arm[0] * way[1] - arm[1] * way[0],
    ];
    sum +=
      turnRigid(inerts, rigid, own).reduce((all, value, k) => all + value * own[k], 0);
  }
  return length * length * sum;
}
