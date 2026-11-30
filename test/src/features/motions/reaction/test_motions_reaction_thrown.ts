import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanThrown,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFall,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The thrown law's ballistic flight away from a blast, its lying end and its
 * refused sizes.
 *
 * Scenarios, on a standing performer facing +Z with a blast 1 m ahead:
 *
 * 1. A 3 m, 1 m throw follows the two-height ballistic clock and lands 3 m
 *    farther back along -Z, lying. Both
 *    feet keep their entry placements until take-off, then lose support.
 * 2. Another seed draws another windup; the same seed replays.
 * 3. A zero distance, a zero height and a negative hold are refused on their
 *    own axes on every seed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the flight, the landing, the seeds and each refused axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the thrown law through its public plan and reads its events, root, end base and refusals.
 * @evidence contracts/development/testing.md#independent-expectations A projectile rising 1 m spends at least 2 sqrt(2 h / g) aloft, and the travel is the authored 3 m away from the source.
 */
export async function test_motions_reaction_thrown(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const blast: IAutoMovieMotionHumanThrown.IParams = {
    target: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 1 } },
    distance: 3,
    height: 1,
  };
  function plan(
    params: IAutoMovieMotionHumanThrown.IParams,
    seed: string = "thrown",
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanFall.thrown.plan(
      motionActionContext(body, params, { seed }),
    );
  }
  function seconds(planned: IAutoMovieMotionHumanActionPlan, name: string): number {
    const event: IAutoMovieMotionEvent | undefined = planned.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    return event === undefined ? NaN : event.share * planned.duration;
  }
  const entered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrown.IParams> =
    motionActionContext(body, blast, { seed: "thrown" });
  const planned: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanFall.thrown.plan(entered);
  const takeoff: number = seconds(planned, "takeoff");
  const aloft: number = seconds(planned, "land") - takeoff;
  const landed: IAutoMovieVector3 = planned.posture(seconds(planned, "land")).root;
  const origin: IAutoMovieVector3 = planned.posture(takeoff).root;
  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const ascent: number = Math.sqrt((2 * blast.height) / gravity);
  const descent: number = Math.sqrt(
    (2 * (origin.y + blast.height - landed.y)) / gravity,
  );
  TestValidator.predicate(
    "flies a projectile's time between the two root heights and lands 3 m back, lying",
    nclose(aloft, ascent + descent) &&
      nclose(planned.posture(takeoff + ascent).root.y - origin.y, blast.height) &&
      nclose(landed.z - origin.z, -blast.distance) &&
      nclose(landed.x, origin.x) &&
      planned.base?.kind === "lying",
  );
  TestValidator.predicate(
    "keeps the entry's two foot placements during windup only",
    (["left", "right"] as const).every((side): boolean => {
      const goal: IAutoMovieHumanLimbGoal | undefined = planned.posture(
        takeoff / 2,
      ).limbs[`${side}Leg`];
      return (
        goal?.planted === true &&
        vclose(goal.point, entered.entry.feet[side].ankle) &&
        planned.contacts.some(
          (contact) =>
            contact.part === `${side}Foot` &&
            contact.kind === "plant" &&
            contact.from === 0 &&
            Math.abs(contact.to * planned.duration - takeoff) < 1e-9,
        ) &&
        planned.posture(takeoff + aloft / 2).limbs[`${side}Leg`]?.planted !==
          true
      );
    }),
  );
  TestValidator.predicate(
    "the same seed replays, another differs",
    plan(blast).duration === planned.duration &&
      plan(blast, "other").duration !== planned.duration,
  );
  function refusal(make: () => unknown): AutoMovieMotionHumanRefusal | undefined {
    try {
      make();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
    }
    return undefined;
  }
  for (const seed of ["thrown", "other"]) {
    TestValidator.equals(`zero distance (${seed})`, refusal(() => plan({ ...blast, distance: 0 }, seed))?.axis, "distance");
    TestValidator.equals(`zero height (${seed})`, refusal(() => plan({ ...blast, height: 0 }, seed))?.axis, "height");
    TestValidator.equals(`negative hold (${seed})`, refusal(() => plan({ ...blast, hold: -1 }, seed))?.axis, "hold");
  }
}
