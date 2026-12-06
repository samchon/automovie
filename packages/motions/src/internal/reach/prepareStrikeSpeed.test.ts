import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStrikeSpeed } from "./prepareStrikeSpeed";

function refusedOn(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

const identity = { x: 0, y: 0, z: 0, w: 1 };
const ball: IAutoMovieMotionHumanProp = {
  subject: "ball",
  frame: { position: { x: 0, y: 1, z: 0.4 }, rotation: identity },
  points: {},
};

describe("prepareStrikeSpeed", async () => {
  const base = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { props: [ball] },
  );
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: (name: string) => ({
      ...base.prop(name),
      launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined =>
        t >= 1
          ? {
              prop: "ball",
              time: 1,
              point: { x: 0, y: 1, z: 0.4 },
              velocity: { x: 3, y: 4, z: 0 },
            }
          : undefined,
    }),
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wind", length: 0.5, fixed: true, event: false },
      { name: "hit", length: 1.5, fixed: true },
    ],
  });

  function strike(
    drive: IAutoMovieMotionHumanReach.IDrive,
  ): IAutoMovieMotionHumanReach.IStrike<"start" | "wind" | "hit" | "end"> {
    return {
      phases,
      limb: "rightArm",
      side: "right",
      goal: {
        effector: { type: "hand", side: "right", surface: "fist" },
        target: {
          type: "world",
          transform: { position: { x: 0, y: 1.2, z: 0.5 }, rotation: identity },
        },
      },
      drive,
      through: { x: 0, y: 0, z: 1 },
      follow: 0.1,
      start: "start",
      time: "hit",
      end: "end",
    };
  }

  test("reads a stated speed at every second", () => {
    const speed = prepareStrikeSpeed(context, strike({ type: "speed", speed: 6.5 }));
    assert.equal(speed(0), 6.5);
    assert.equal(speed(3), 6.5);
  });

  test("reads a released prop's launch speed at the contact", () => {
    const speed = prepareStrikeSpeed(context, strike({ type: "release", prop: "ball" }));
    assert.equal(speed(1.5), 5);
  });

  test("refuses a speed that is not positive and a prop not launched at the contact", () => {
    assert.throws(
      () => prepareStrikeSpeed(context, strike({ type: "speed", speed: 0 })),
      refusedOn("drive.speed"),
    );
    const speed = prepareStrikeSpeed(context, strike({ type: "release", prop: "ball" }));
    assert.throws(() => speed(0.5), refusedOn("drive"));
  });
});
