import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAerial,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Preserve the canopy descent's action clock and airborne handoff.
 *
 * Scenarios:
 *
 * 1. Plan an airborne entrance through opening, a 1.2 s inflation and
 *    touchdown. A later placement and a new seed keep the local cues.
 * 2. Touchdown is decisive and the plan creates no ground contacts.
 * 3. A supported entry and a canopy trigger too close to the ground refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the cue order, airborne endpoint, seed replay and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification The public template prepares an in-memory airborne performer and retains typed refusal axes.
 * @evidence contracts/development/testing.md#independent-expectations The authored inflation duration fixes the cue separation. Airborne recovery and placement explain the empty contacts and local cue clock.
 */
export async function test_motions_sport_canopy_descent_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanAerial.ICanopyDescent = {
    drag: 0.5,
    canopy: { height: 120, drag: 35, inflation: 1.2 },
    keys: [
      {
        time: "deploy",
        posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} },
      },
      {
        time: "full",
        stop: true,
        posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} },
      },
    ],
  };
  const options: motionActionContext.IOptions = {
    at: { x: 3, y: 2400, z: -2 },
    base: { kind: "airborne" },
    supports: [],
  };
  const plan: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAerial.canopyDescent(
      motionActionContext(body, params, options),
    );
  const shifted: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAerial.canopyDescent(
      motionActionContext(body, params, {
        ...options,
        offset: 25,
        seed: "canopy-second-take",
      }),
    );
  TestValidator.equals(
    "descent cues",
    plan.events.map(({ name }): string => name),
    ["opened", "inflated", "touchdown"],
  );
  const [opened, inflated, touchdown] = plan.events;
  TestValidator.predicate(
    "opening and inflation come before touchdown at action-local seconds",
    opened!.time > 0 &&
      nclose(inflated!.time, opened!.time + 1.2, 1e-9) &&
      inflated!.time < touchdown!.time &&
      nclose(touchdown!.time, plan.end, 1e-9),
  );
  TestValidator.predicate(
    "placement and seed preserve the local cues",
    shifted.events.length === plan.events.length &&
      shifted.events.every(
        ({ name, time }, index: number): boolean =>
          name === plan.events[index]!.name &&
          nclose(time, plan.events[index]!.time, 1e-9),
      ),
  );
  TestValidator.equals(
    "airborne handoff",
    [plan.decisive, plan.ends?.kind, plan.contacts.length],
    ["touchdown", "airborne", 0],
  );

  const supported: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanAerial.canopyDescent(
        motionActionContext(body, params, { ...options, base: { kind: "standing" } }),
      ),
  );
  const tooLow: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanAerial.canopyDescent(
        motionActionContext(
          body,
          { ...params, canopy: { ...params.canopy, height: 1 } },
          options,
        ),
      ),
  );
  TestValidator.equals("supported entry", [supported?.kind, supported?.axis], ["base", "base"]);
  TestValidator.equals("late inflation", [tooLow?.kind, tooLow?.axis], ["parameter", "canopy.height"]);
}
