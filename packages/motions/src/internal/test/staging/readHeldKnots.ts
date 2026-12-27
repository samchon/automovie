import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";

/** A contact may change the rate of a link, but it cannot move at once. */
export function readHeldKnots(
  played: IPlayedActs,
  body: string,
  part: string | null,
  names: readonly string[],
): void {
  for (const name of names) {
    const second = played.second(name);
    const left = played.frame(body, part, second, "left");
    const right = played.frame(body, part, second, "right");
    assertNear(distanceOf(left.position, right.position), 0, `${body} at ${name}`);
  }
}
