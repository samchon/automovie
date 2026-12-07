import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { strict as assert } from "node:assert";

/** Read an action cue in seconds. */
export function standingTransitionCueSeconds(
  plan: IAutoMovieMotionHumanPrepared,
  name: string,
): number {
  const event = plan.events.find((item) => item.name === name);
  assert.ok(event, name);
  return event.time;
}
