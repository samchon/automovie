import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { look } from "../../../../../packages/motions/src/everyday/internal/look";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A look turns the gaze onto its target after the cue's reaction time and
 * holds it there: the eyes arrive (`gazeOn`) before the head and trunk end
 * their turn (`settled`), and an unstated duration holds 0.6 s past
 * `settled`. A target off the attended field needs a cue.
 *
 * Scenarios, on a standing performer facing +Z with a target 90 degrees to
 * the left at eye height:
 *
 * 1. Cued by sight, the plan's `gazeOn` falls after the start, `settled` after
 *    `gazeOn`, and the duration is `settled` plus 0.6 s.
 * 2. Cued by sight, the look writes the head.
 * 3. The same target uncued is refused on `cue`.
 * 4. The same seed gives the same plan duration twice.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reaction, the event order, the hold after settling and the cue refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the look law for a cued and an uncued target to the side and reads the plan's events, channels and refusal.
 * @evidence contracts/development/testing.md#independent-expectations The eyes are recruited first, so their arrival precedes the slowest part's; the unstated hold is the law's 0.6 s; 90 degrees lies past the 60 degree attended half-field.
 */
export async function test_motions_everyday_look_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const target: IAutoMovieMotionHumanLook.IParams["target"] = {
    kind: "point",
    at: { x: 2, y: 1.6, z: 0 },
    frame: "world",
  };
  function seconds(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = plan.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * plan.duration;
  }
  const cued: IAutoMovieMotionHumanActionPlan = look.plan(
    motionActionContext(body, { target, cue: "seen" }, { seed: "look" }),
  );
  const gazeOn: number = seconds(cued, "gazeOn");
  const settled: number = seconds(cued, "settled");
  TestValidator.predicate(
    "the eyes arrive after the reaction, the head and trunk settle after them, and the look holds 0.6 s",
    gazeOn > 0 &&
      settled > gazeOn &&
      nclose(cued.duration, settled + 0.6),
  );
  TestValidator.predicate(
    "the look writes the head",
    (cued.channels ?? []).includes("head"),
  );
  let axis: string | undefined;
  try {
    look.plan(motionActionContext(body, { target }, { seed: "look" }));
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) axis = error.axis;
  }
  TestValidator.equals("an uncued look to the side", axis, "cue");
  TestValidator.predicate(
    "the same seed plans the same look",
    nclose(
      look.plan(motionActionContext(body, { target, cue: "seen" }, { seed: "look" }))
        .duration,
      cued.duration,
    ),
  );
}
