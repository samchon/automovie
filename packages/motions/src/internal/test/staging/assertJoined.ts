import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";

/** Parts of a body do not leap where one beat of an act hands over to the next. The root has the name `null`. */
export function assertJoined(
  { frame, second }: Pick<Required<IPlayedActs>, "frame" | "second">,
  body: string,
  parts: readonly (string | null)[],
  moments: readonly string[],
): void {
  for (const moment of moments)
    for (const part of parts) {
      const at: number = second(moment);
      const [before, after] = [frame(body, part, at, "left"), frame(body, part, at, "right")];
      assertNear(distanceOf(before.position, after.position), 0, `${part ?? "the root"} goes on at ${moment}`);
    }
}
