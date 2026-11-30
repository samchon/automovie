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
 * 1. A neutral flinch starts its stroke at 0, peaks at 0.2 s (Brown et al.
 *    1991) and ends 0.4 s after the peak.
 * 2. At half pace the peak stays at 0.2 s and the return lasts twice as long.
 * 3. Two plans of one seed give the same posture at the peak.
 * 4. Intensities 0 and 1.5 are refused on `intensity`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reflex rise, the paced return, the determinism and the refused intensities.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the flinch law through its public plan and reads the events, the duration, the posture and the refusals.
 * @evidence contracts/development/testing.md#independent-expectations The 0.2 s rise is the cited startle peak and the doubled return is the pace's definition (a duration divided by the pace).
 */
export async function test_motions_reaction_flinch(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(params: IAutoMovieMotionHumanFlinch.IParams): IAutoMovieMotionHumanActionPlan {
    return flinch.plan(motionActionContext(body, params, { seed: "flinch" }));
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  const neutral: IAutoMovieMotionHumanActionPlan = plan({});
  const slow: IAutoMovieMotionHumanActionPlan = plan({ manner: { pace: 0.5 } });
  TestValidator.predicate(
    "the reflex rise and the return",
    nclose(seconds(neutral, "strokeStart"), 0) &&
      nclose(seconds(neutral, "stroke"), 0.2) &&
      nclose(neutral.duration - seconds(neutral, "stroke"), 0.4),
  );
  TestValidator.predicate(
    "half pace keeps the rise and doubles the return",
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
  TestValidator.equals("intensity 0", refusal(() => plan({ intensity: 0 }))?.axis, "intensity");
  TestValidator.equals("intensity 1.5", refusal(() => plan({ intensity: 1.5 }))?.axis, "intensity");
}
