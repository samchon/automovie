import type { IAutoMovieMotionClock } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { motionMannerTime } from "./motionMannerTime";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { linearMotionClock } from "../../../../../test/src/features/internal/synthetic/linearMotionClock";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

export function test_motions_compose_motion_manner_time(): void {
  // 1. Named holds and fixed spans.
  const phrase: IAutoMovieMotionClock = linearMotionClock(6, [
    { name: "move", time: 0 },
    { name: "hold", time: 2 },
    { name: "recover", time: 4 },
  ]);
  const timed: IAutoMovieMotionClock = motionMannerTime(
    phrase,
    { tempo: 0.5, hold: 2 },
    { holds: ["hold"], fixed: ["recover"] },
  );
  assert.ok(
    nclose(timed.time("move"), 0, ROUNDING) &&
    nclose(timed.time("hold"), 1, ROUNDING) &&
    nclose(timed.time("recover"), 5, ROUNDING) &&
    nclose(timed.end, 7, ROUNDING),
    "movement, hold and recovery each take their own factor",
  );

  // 2. The default holds.
  const gesture: IAutoMovieMotionClock = linearMotionClock(4, [
    { name: "ready", time: 1 },
    { name: "strokeEnd", time: 3 },
  ]);
  const held: IAutoMovieMotionClock = motionMannerTime(gesture, {
    tempo: 2,
    hold: 3,
  });
  assert.ok(
    nclose(held.time("ready"), 2, ROUNDING) &&
    nclose(held.time("strokeEnd"), 8, ROUNDING) &&
    nclose(held.end, 11, ROUNDING),
    "ready and strokeEnd open the holds by default",
  );

  // 3. No change.
  assert.ok(
    motionMannerTime(phrase, { tempo: 1, hold: 1 }) === phrase,
    "unit factors return the clock itself",
  );

  // 4. An unknown hold.
  assert.ok(
    throwsError(() => motionMannerTime(phrase, { tempo: 0.5, hold: 2 }, { holds: ["pause"] })),
    "a hold the clock lacks is refused",
  );
}

/** Rounding of a few products and sums of seconds. */
const ROUNDING: number = 1e-12;
