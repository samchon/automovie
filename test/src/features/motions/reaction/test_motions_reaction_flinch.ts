import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlinch,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { flinch } from "../../../../../packages/motions/src/reaction/internal/flinch";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The flinch law's reflex rise keeps its time while the manner's pace stretches
 * the return, its plan is the same for the same seed, and an intensity outside
 * (0, 1] is refused.
 *
 * Scenarios, on a standing performer:
 *
 * 1. A neutral flinch starts its stroke at 0, peaks near 0.2 s (Brown et al.
 *    1991) and ends near 0.4 s after the peak, within the drawn scatter.
 * 2. Another seed gives another valid flinch.
 * 3. At half pace the reflex peak stays where it was and the return, drawn
 *    alike on one seed, lasts twice as long.
 * 4. Two plans of one seed give the same posture at the peak.
 * 5. Intensities 0 and 1.5 are refused on `intensity` on every seed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reflex rise, the return, the seeds and the refused intensities.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the flinch law through its public plan and reads the events, the duration, the posture and the refusals.
 * @evidence contracts/development/testing.md#independent-expectations The 0.2 s rise is the cited startle peak and the 0.4 s return the law's nominal, each within three spreads of its scatter.
 */
export async function test_motions_reaction_flinch(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(
    params: IAutoMovieMotionHumanFlinch.IParams,
    seed: string = "flinch",
  ): IAutoMovieMotionHumanActionPlan {
    return flinch.plan(motionActionContext(body, params, { seed }));
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  const neutral: IAutoMovieMotionHumanActionPlan = plan({});
  const slow: IAutoMovieMotionHumanActionPlan = plan({ manner: { pace: 0.5 } });
  // The rise scatters 10 % and the return up to 15 % about their nominal
  // 0.2 s and 0.4 s; a truncated draw stays within three spreads.
  TestValidator.predicate(
    "the reflex rise and the return",
    nclose(seconds(neutral, "strokeStart"), 0) &&
      Math.abs(seconds(neutral, "stroke") - 0.2) <= 0.2 * 0.3 &&
      Math.abs(neutral.duration - seconds(neutral, "stroke") - 0.4) <=
        0.4 * 0.45,
  );
  TestValidator.predicate(
    "two seeds give two valid flinches",
    plan({}, "other").posture(0.15).root.x !== neutral.posture(0.15).root.x ||
      plan({}, "other").duration !== neutral.duration,
  );
  TestValidator.predicate(
    "half pace keeps the reflex rise and doubles the return",
    nclose(seconds(slow, "stroke"), seconds(neutral, "stroke")) &&
      nclose(
        slow.duration - seconds(slow, "stroke"),
        2 * (neutral.duration - seconds(neutral, "stroke")),
      ),
  );
  TestValidator.equals(
    "the same seed gives the same peak posture",
    plan({}).posture(0.2),
    neutral.posture(0.2),
  );
  function refusal(make: () => unknown): AutoMovieMotionHumanRefusal | undefined {
    try {
      make();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
    }
    return undefined;
  }
  for (const seed of ["flinch", "other"]) {
    TestValidator.equals(
      `intensity 0 (${seed})`,
      refusal(() => plan({ intensity: 0 }, seed))?.axis,
      "intensity",
    );
    TestValidator.equals(
      `intensity 1.5 (${seed})`,
      refusal(() => plan({ intensity: 1.5 }, seed))?.axis,
      "intensity",
    );
  }
}
