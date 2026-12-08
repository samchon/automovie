import assert from "node:assert/strict";
import {
  describe,
  test,
} from "vitest";
import type {
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
} from "../../../chain/AutoMovieMotionHumanChain";
import {
  AutoMovieMotionHumanPerformance,
} from "../../../perform/AutoMovieMotionHumanPerformance";
import {
  AutoMovieMotionHumanTouch,
} from "../../../touch/AutoMovieMotionHumanTouch";
import {
  humanFixtureBody,
} from "../../test/motions/humanFixtureBody";
import {
  humanMotionChannels,
} from "../../action-channels/humanMotionChannels";
import {
  humanMotionDrives,
} from "../../held-stroke/humanMotionDrives";
import {
  motionActionContext,
} from "../../test/motions/motionActionContext";

describe("act", async () => {
  const body = await humanFixtureBody("m-average");

  function perform(params: IAutoMovieMotionHumanTouch.IParams): void {
    new AutoMovieMotionHumanPerformance({
      seed: "own-arm",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params,
      }).node,
    });
  }

  test("refuses the hand of the arm its region lies on", () => {
    assert.throws(
      () =>
        perform({
          target: { kind: "self", region: "forearmLeft" },
          hand: "left",
          kind: "rub",
          count: 1,
        }),
      (error: Error): boolean =>
        error.name === "HumanRefusal" &&
        /the left hand cannot touch the forearmLeft on its own arm/.test(
          error.message,
        ),
    );
  });
});

/**
 * A touch authored for one hand leaves the other hand to the prop it holds.
 *
 * The performance refuses an action that drives a hand holding a prop
 * (`humanMotionDrives`, "touch needs the right hand, which holds ..."). A
 * left-hand rub entered with a hammer in the right hand must therefore drive
 * nothing on the right.
 *
 * Scenarios:
 *
 * 1. A palm rub on a point before the body, `hand: "left"`, entered with the
 *    right hand holding a hammer, drives the left hand and no right channel or
 *    contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the occupancy rule, the authored hand and the held prop.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the public touch on a context whose entry holds the prop, and reads the prepared motion with the performance's own occupancy rule.
 * @evidence contracts/development/testing.md#independent-expectations The authored hand alone may move; the held hand's channels and contacts must be absent.
 */
test("a left-hand touch drives nothing of the right hand that holds a prop", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanTouch.IParams = {
    // A level counter top before the body, as upper-hammer rubs it.
    target: { kind: "point", at: { x: -0.1, y: 0.9, z: 0.4 }, frame: "world", normal: { x: 0, y: 1, z: 0 } },
    kind: "rub",
    effector: "palm",
    hand: "left",
  };
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanTouch.touch(
    motionActionContext(body, params, { holds: { right: "hammer" } }),
  );
  assert.ok(humanMotionDrives(motion, "left"), "the authored left hand touches");
  assert.ok(
    !humanMotionDrives(motion, "right"),
    `the held right hand is driven: tracks ${JSON.stringify(motion.tracks.map((track) => `${track.type}:${humanMotionChannels({ tracks: [track] }).join("|")}`))}, contacts ${JSON.stringify(motion.contacts.map(({ part, kind }) => `${part}:${kind}`))}`,
  );
});
