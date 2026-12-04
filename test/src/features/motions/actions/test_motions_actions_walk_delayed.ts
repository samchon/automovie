import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { walkDelayed } from "../../../../../packages/motions/src/internal/locomotion/walkDelayed";
import { nclose } from "../../internal/nclose";

/**
 * `walkDelayed` waits in a plan's first posture before it begins: its duration
 * grows by the wait, each event shifts by the wait, and a read at `t` reads the plan at `max(0, t - wait)`.
 *
 * The plan here lasts 2 s; it is delayed by 1 s.
 *
 * Scenarios:
 *
 * 1. The duration is 3 s and `depart` stands at second 1.
 * 2. The event at second 1 moves to second 2. The opening event moves to second 1.
 * 3. A contact open from the start stays open from it; its end at half the plan
 *    moves to 2 / 3.
 * 4. The plan's contact, its event at half the plan (second 1), keeps its name and
 *    moves to second 2 with the event.
 * 5. A read inside the wait reads the plan's start; a read at 2.5 s reads it at
 *    1.5 s.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Delayed walks hold the opening pose and move events and contact times onto the longer clock.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the delay transform on a two-second plan with named instants, a contact window, and explicit queried seconds.
 * @evidence contracts/development/testing.md#independent-expectations Adding one second and dividing by the new three-second length gives the expected shares. Reads during the wait stay at the opening and later reads subtract the delay.
 */
export function test_motions_actions_walk_delayed(): void {
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: 2,
    events: [
      { name: "begin", time: 0 },
      { name: "middle", time: 1 },
    ],
    contacts: [
      {
        part: "leftFoot",
        kind: "plant",
        start: 0,
        end: 0.5,
        support: { kind: "ground" },
      },
    ],
    contact: "middle",
    posture: (seconds: number): IAutoMovieMotionHumanPosture => ({
      root: { x: seconds, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }),
  };
  const delayed: IAutoMovieMotionHumanActionPlan = walkDelayed(plan, 1);

  // 1. The wait's length and its end.
  TestValidator.equals("the duration", delayed.end, 3);
  TestValidator.predicate(
    "depart at the wait's end",
    delayed.events[0]!.name === "depart" &&
      nclose(delayed.events[0]!.time, 1, ROUNDING),
  );

  // 2. The events after the wait.
  TestValidator.predicate(
    "begin coincides with departure",
    delayed.events[1]!.name === "begin" &&
      nclose(delayed.events[1]!.time, 1, ROUNDING),
  );
  TestValidator.predicate(
    "an event at half the plan",
    nclose(delayed.events[2]!.time, 2, ROUNDING),
  );

  // 3. The contact window.
  TestValidator.predicate(
    "a window open from the start",
    delayed.contacts[0]!.start === 0 &&
      nclose(delayed.contacts[0]!.end, 2 / 3, ROUNDING),
  );

  // 4. The contact, the event at half the plan, moves with it.
  TestValidator.predicate(
    "the contact second",
    delayed.contact === "middle" &&
      nclose(
        delayed.events.find((event) => event.name === delayed.contact)!.time,
        2,
        ROUNDING,
      ),
  );

  // 5. The reads.
  TestValidator.equals("inside the wait", delayed.posture(0.5).root.x, 0);
  TestValidator.predicate(
    "after the wait",
    nclose(delayed.posture(2.5).root.x, 1.5, ROUNDING),
  );
}

/** Rounding of one share's division, unitless. */
const ROUNDING: number = 1e-12;
