import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieRandom,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { MOTION_MANNER_PRESETS } from "./MOTION_MANNER_PRESETS";
import { motionClock } from "./motionClock";
import { motionManner } from "./motionManner";
import { motionMannerTime } from "./motionMannerTime";
import { resolve as humanSkillResolve } from "../striking-timing/human-skill/resolve";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_motions_compose_manner_pace(): void {
  const clock: IAutoMovieMotionClock = motionClock(3, [
    { name: "lift", time: 1 },
    { name: "plant", time: 2 },
  ]);
  function names(c: IAutoMovieMotionClock): string[] {
    return c.instants.map((i: IAutoMovieMotionClockInstant): string => i.name);
  }

  const random: IAutoMovieRandom =
    AutoMovieEngineRandom.createRandom("manner-axes");
  const context: Parameters<typeof motionManner>[0] = {
    skill: humanSkillResolve(
      { type: "level", level: "trained", axes: { timing: 1, path: 0 } },
      "manner-axes",
    ),
    random: (): IAutoMovieRandom => random,
  };

  // 1. The tempo of a pace.
  const fast: ReturnType<typeof motionManner> = motionManner(context, {
    pace: 2,
  });
  const usual: ReturnType<typeof motionManner> = motionManner(context, {
    pace: 1,
  });
  assert.ok(
    nclose(fast.tempo, 0.5, ROUNDING) &&
    nclose(fast.hold, 0.5, ROUNDING) &&
    nclose(usual.tempo, 1, ROUNDING),
    "a pace's tempo",
  );

  // 2. The scaled clock.
  const played: IAutoMovieMotionClock = motionMannerTime(clock, fast, {
    holds: [],
  });
  assert.ok(
    nclose(played.end, 1.5, ROUNDING) &&
    nclose(played.time("lift"), 0.5, ROUNDING) &&
    nclose(played.time("plant"), 1, ROUNDING) &&
    names(played).join() === names(clock).join(),
    "the instants at half their seconds, in order",
  );

  // 3. Equal phase, doubled rate.
  function progress(c: IAutoMovieMotionClock, t: number): number {
    return c.ratio("lift", "plant")(t);
  }
  function rate(c: IAutoMovieMotionClock, t: number): number {
    return (progress(c, t + H) - progress(c, t - H)) / (2 * H);
  }
  assert.ok(
    [1.25, 1.5, 1.75].every((t: number): boolean => nclose(progress(played, t / 2), progress(clock, t), ROUNDING) &&
    nclose(rate(played, t / 2), 2 * rate(clock, t), DIFFERENCE)),
    "equal phase and the chain rule",
  );

  // 4. The weary preset.
  const weary: ReturnType<typeof motionManner> = motionManner(
    context,
    MOTION_MANNER_PRESETS.weary,
  );
  assert.ok(
    nclose(weary.tempo, 1.21 / 0.8, ROUNDING) &&
    nclose(weary.hold, (1.21 / 0.8) * 1.09, ROUNDING) &&
    names(motionMannerTime(clock, weary)).join() === names(clock).join(),
    "weary's tempo and hold, its instants kept",
  );

  const varied: ReturnType<typeof motionManner> = motionManner(context, {
    variation: 1,
  });
  const consistent: ReturnType<typeof motionManner> = motionManner(context, {
    variation: 1,
    consistency: 1,
  });
  const tempo: number = 1 + 0.05 * (2 * random.float(0) - 1);
  const extent: number = 2 * random.float(1) - 1;
  assert.ok(
    nclose(varied.tempo, tempo, ROUNDING) &&
    nclose(varied.extent, 1 + 0.2 * extent, ROUNDING) &&
    nclose(consistent.tempo, tempo, ROUNDING) &&
    nclose(consistent.extent, 1 + 0.08 * extent, ROUNDING),
    "timing controls tempo and path controls extent until explicitly overridden",
  );
}

/** Rounding of a few products and sums of seconds. */
const ROUNDING: number = 1e-12;

/** The step of the central difference a rate is read by, seconds. */
const H: number = 1e-6;

/**
 * Agreement of two central differences of the clock's smooth progress: the
 * truncation, h² over six of its third derivative, and the rounding, ε over h,
 * are both far below it.
 */
const DIFFERENCE: number = 1e-6;
