import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { resolve as humanSkillResolve } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/resolve";

/**
 * A phase pinned to end at an action second ends there whatever the phases
 * before it drew under the manner, and is refused when it would open after
 * that second.
 *
 * Scenarios, a catch whose contact is pinned to an intercept at 1.0 s:
 *
 * 1. After a moving 0.5 s `track`, the `close` phase pinned at 1.0 s ends
 *    exactly at 1.0 s, at a novice's and an elite's manner alike, and the
 *    0.3 s `absorb` after it starts there.
 * 2. Two pinned phases in a row (0.8 s, then 1.0 s) end at their seconds.
 * 3. A fixed 1.2 s `track` before a phase pinned at 1.0 s is refused on
 *    `phases[1].length`, accepting a second from 1.2 s on.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the pin under the manner, chained pins and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds phases from performers' contexts and reads their instants and the refusal.
 * @evidence contracts/development/testing.md#independent-expectations The pinned seconds are the inputs; the refusal's lower bound is the fixed track's 1.2 s.
 */
export async function test_motions_authoring_phases_at(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  for (const level of ["novice", "elite"] as const) {
    const context = {
      ...motionActionContext(body, {}),
      skill: humanSkillResolve({ type: "level", level }, "unit"),
    };
    const caught: IAutoMovieMotionHumanPhases<
      "track" | "close" | "absorb" | "start" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "track", length: 0.5 },
        { name: "close", length: { type: "at", time: 1.0 } },
        { name: "absorb", length: 0.3, fixed: true },
      ],
    });
    TestValidator.predicate(
      `${level}: the pinned phase ends at its second`,
      nclose(caught.time("absorb"), 1.0) &&
        caught.time("close") < 1.0 &&
        nclose(caught.end, 1.3),
    );
    const chained: IAutoMovieMotionHumanPhases<
      "track" | "first" | "second" | "start" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "track", length: 0.4 },
        { name: "first", length: { type: "at", time: 0.8 } },
        { name: "second", length: { type: "at", time: 1.0 } },
      ],
    });
    TestValidator.predicate(
      `${level}: chained pins end at their seconds`,
      nclose(chained.time("second"), 0.8) && nclose(chained.end, 1.0),
    );
  }

  let found: IAutoMovieMotionHumanRefusal | null = null;
  try {
    AutoMovieMotionHumanPhases.sequence(motionActionContext(body, {}), {
      phases: [
        { name: "track", length: 1.2, fixed: true },
        { name: "close", length: { type: "at", time: 1.0 } },
      ],
    });
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    found = error;
  }
  TestValidator.predicate(
    "a pin before its phase opens is refused",
    found !== null &&
      found.kind === "parameter" &&
      found.axis === "phases[1].length" &&
      found.feasible?.kind === "range" &&
      nclose(found.feasible.minimum ?? 0, 1.2),
  );
}
