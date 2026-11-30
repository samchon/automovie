import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlayWindInstrument,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { playWindInstrument } from "../../../../../packages/motions/src/daily/internal/playWindInstrument";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Check which instruments a wind cue plays and how it times its playing pose.
 *
 * Scenarios:
 *
 * 1. A held horn whose only `mouthpiece` is a handle (beside a `bell` socket) is
 *    refused on `point` with the value `mouthpiece`, before any arm is
 *    planned.
 * 2. With authored seconds (a 0.2 s delay, a 0.5 s lift, a 1.5 s hold, a 0.4 s
 *    lowering), the events fall at the running sums: `lift` at 0.2 s, `atMouth`
 *    at 0.7 s, `playEnd` and `relax` at 2.2 s, the end at 2.6 s.
 * 3. A negative delay is refused on `delay`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the socket requirement, the authored timing and the bound.
 * @evidence contracts/development/testing.md#behavioral-verification The checks plan the law on a context holding the prop and read its refusals and events.
 * @evidence contracts/development/testing.md#independent-expectations The event seconds are the running sums of the authored lengths, and the refusals name the affordance and the parameter at fault.
 */
export async function test_motions_daily_play_wind_instrument(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function horn(
    affordances: IAutoMovieAffordance[],
  ): IAutoMovieMotionHumanProp {
    return {
      subject: "horn",
      frame: {
        position: { x: 0.2, y: 1, z: 0.3 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      points: {},
      shapes: [],
      affordances,
    };
  }
  function planned(
    affordances: IAutoMovieAffordance[],
    params: Partial<IAutoMovieMotionHumanPlayWindInstrument.IParams> = {},
  ): IAutoMovieMotionHumanActionPlan {
    return playWindInstrument.plan(
      motionActionContext<IAutoMovieMotionHumanPlayWindInstrument.IParams>(
        body,
        { prop: "horn", ...params },
        { props: [horn(affordances)], holds: { right: "horn" } },
      ),
    );
  }
  function refused(run: () => unknown, axis: string, value?: unknown): boolean {
    try {
      run();
    } catch (error: unknown) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === axis &&
        (value === undefined || error.value === value)
      );
    }
    return false;
  }
  const handle: IAutoMovieAffordance = testAffordance("mouthpiece", "handle", {
    x: 0,
    y: 0,
    z: 0,
  });
  const bell: IAutoMovieAffordance = testAffordance("bell", "socket", {
    x: 0,
    y: 0,
    z: 0.3,
  });
  TestValidator.predicate(
    "a horn with no mouthpiece socket is refused",
    refused(() => planned([handle, bell]), "point", "mouthpiece"),
  );

  const socket: IAutoMovieAffordance = testAffordance("mouthpiece", "socket", {
    x: 0,
    y: 0,
    z: -0.1,
  });
  TestValidator.predicate(
    "a negative delay is refused",
    refused(() => planned([handle, bell, socket], { delay: -0.1 }), "delay"),
  );
  const timed: IAutoMovieMotionHumanActionPlan = planned(
    [handle, bell, socket],
    {
      delay: 0.2,
      prepare: 0.5,
      hold: 1.5,
      retract: 0.4,
    },
  );
  const at = (name: string): number =>
    timed.events.find((event) => event.name === name)!.share * timed.duration;
  TestValidator.predicate(
    "the events fall at the running sums of the authored lengths",
    Math.abs(timed.duration - 2.6) <= 1e-9 &&
      Math.abs(at("lift") - 0.2) <= 1e-9 &&
      Math.abs(at("atMouth") - 0.7) <= 1e-9 &&
      Math.abs(at("playEnd") - 2.2) <= 1e-9 &&
      Math.abs(at("relax") - 2.2) <= 1e-9,
  );
  TestValidator.predicate(
    "the right hand keeps the horn through the lowering and at the handover",
    (timed.holds ?? []).some(
      (hold) =>
        hold.prop === "horn" && hold.side === "right" && hold.from === 0,
    ) &&
      timed.contacts.some(
        (contact) =>
          contact.kind === "grip" &&
          contact.part === "rightHand" &&
          contact.support.kind === "prop" &&
          contact.support.subject === "horn" &&
          contact.from === 0 &&
          contact.to === 1,
      ),
  );
}
