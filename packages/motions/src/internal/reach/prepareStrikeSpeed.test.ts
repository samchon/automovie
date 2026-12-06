import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStrikeSpeed } from "./prepareStrikeSpeed";

function refusedOn(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

/** A context whose ball launches at (3, 4, 0) m/s from 1 s on. */
const CONTEXT = {
  prop: () => ({
    launchAt: (t: number): IAutoMovieMotionPropLaunch | undefined =>
      t >= 1 ? ({ velocity: { x: 3, y: 4, z: 0 } } as IAutoMovieMotionPropLaunch) : undefined,
  }),
} as unknown as IAutoMovieMotionHumanActionContext;

function strike(drive: IAutoMovieMotionHumanReach.IDrive): IAutoMovieMotionHumanReach.IStrike<string> {
  return { drive } as IAutoMovieMotionHumanReach.IStrike<string>;
}

describe("prepareStrikeSpeed", () => {
  test("reads a stated speed at every second", () => {
    const speed = prepareStrikeSpeed(CONTEXT, strike({ type: "speed", speed: 6.5 } as IAutoMovieMotionHumanReach.IDrive));
    assert.equal(speed(0), 6.5);
    assert.equal(speed(3), 6.5);
  });

  test("reads a released prop's launch speed at the contact", () => {
    const speed = prepareStrikeSpeed(CONTEXT, strike({ type: "release", prop: "ball" } as IAutoMovieMotionHumanReach.IDrive));
    assert.equal(speed(1.5), 5);
  });

  test("refuses a speed that is not positive and a prop not launched at the contact", () => {
    assert.throws(
      () => prepareStrikeSpeed(CONTEXT, strike({ type: "speed", speed: 0 } as IAutoMovieMotionHumanReach.IDrive)),
      refusedOn("drive.speed"),
    );
    const speed = prepareStrikeSpeed(CONTEXT, strike({ type: "release", prop: "ball" } as IAutoMovieMotionHumanReach.IDrive));
    assert.throws(() => speed(0.5), refusedOn("drive"));
  });
});
