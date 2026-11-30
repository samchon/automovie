import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanVariation,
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
 * their turn (`settled`), and an unstated duration holds the performer's draw
 * of the look's hold past `settled`. A target off the attended field needs a
 * cue, whatever the seed.
 *
 * Scenarios, on a standing performer facing +Z with a target 90 degrees to
 * the left at eye height:
 *
 * 1. Cued by sight, the plan's `gazeOn` falls after the start and `settled`
 *    after `gazeOn`.
 * 2. The look holds past `settled` for exactly the `look.hold` draw the plan
 *    reports, a positive time.
 * 3. Cued by sight, the look writes the head.
 * 4. The same seed gives the same duration twice; another seed draws another
 *    reaction and hold, so the duration differs.
 * 5. The same target uncued is refused on `cue` under both seeds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reaction, the event order, the hold after settling, the seeds and the cue refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the look law for a cued and an uncued target to the side and reads the plan's events, variations, channels and refusal.
 * @evidence contracts/development/testing.md#independent-expectations The eyes are recruited first, so their arrival precedes the slowest part's; the hold is read back from the plan's own variation report; 90 degrees lies past the 60 degree attended half-field.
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
  function cuedPlan(seed: string): IAutoMovieMotionHumanActionPlan {
    return look.plan(motionActionContext(body, { target, cue: "seen" }, { seed }));
  }
  const cued: IAutoMovieMotionHumanActionPlan = cuedPlan("look");
  const gazeOn: number = seconds(cued, "gazeOn");
  const settled: number = seconds(cued, "settled");
  TestValidator.predicate(
    "the eyes arrive after the reaction and the head and trunk settle after them",
    gazeOn > 0 && settled > gazeOn,
  );
  const hold: IAutoMovieMotionHumanVariation.IUse | undefined = (
    cued.variations ?? []
  ).find((use: IAutoMovieMotionHumanVariation.IUse): boolean => use.key === "look.hold");
  TestValidator.predicate(
    "the look holds its reported draw past settled",
    hold !== undefined &&
      hold.value > 0 &&
      nclose(cued.duration - settled, hold.value),
  );
  TestValidator.predicate(
    "the look writes the head",
    (cued.channels ?? []).includes("head"),
  );
  TestValidator.predicate(
    "the same seed plans the same look",
    cuedPlan("look").duration === cued.duration,
  );
  TestValidator.predicate(
    "another seed plans another look",
    cuedPlan("look-2").duration !== cued.duration,
  );
  for (const seed of ["look", "look-2"]) {
    let axis: string | undefined;
    try {
      look.plan(motionActionContext(body, { target }, { seed }));
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) axis = error.axis;
    }
    TestValidator.equals(`an uncued look to the side, seed ${seed}`, axis, "cue");
  }
}
