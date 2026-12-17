import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../../arm-trajectory/timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "../../arm-trajectory/timing/HUMAN_ARM_COORDINATE_RATES";
import { prepareHumanTimingAimed } from "../../authored-motion-timing/prepareHumanTimingAimed";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { preparePickUpStroke } from "../preparePickUpStroke";
import type { IPaced } from "./IPaced";
import { paced } from "./paced";

/**
 * The time law of a lift the arm carries alone from a still body.
 */
describe("pick-up-lift paced", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const upper: number = body.measure.upperArm;
  const fore: number = body.measure.forearm;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const shoulder: IAutoMovieVector3 = { x: 0.1, y: 0.6, z: 0.2 };
  const lift: number = 0.1;
  const rise: number = prepareHumanTimingAimed(0)(lift);
  /** The wrist the given distance from the shoulder, down and forward. */
  function wrist(distance: number): IAutoMovieVector3 {
    return { x: shoulder.x, y: shoulder.y - 0.8 * distance, z: shoulder.z + 0.6 * distance };
  }
  /** The elbow's flexion, radians, with the wrist at a distance. */
  function flexion(distance: number): number {
    return Math.acos(
      Math.min(1, (distance * distance - upper * upper - fore * fore) / (2 * upper * fore)),
    );
  }
  /** The wrist's distance from the shoulder a height above the grip. */
  function distanceAt(grip: IAutoMovieVector3, height: number): number {
    return Math.hypot(grip.x - shoulder.x, grip.y + height - shoulder.y, grip.z - shoulder.z);
  }

  /**
   * A lift from an elbow bent square, slow enough for the elbow, keeps the
   * planned time and the minimum-jerk share.
   */
  test("keeps the clock of a lift whose elbow stays within its limits", () => {
    const grip: IAutoMovieVector3 = wrist(Math.sqrt(upper * upper + fore * fore));
    const kept: IPaced = paced(body, shoulder, grip, 0.05, 0.6, 1);
    assert.equal(kept.rise, 0.6);
    for (const ratio of [0, 0.2, 0.5, 0.8, 1])
      assert.equal(kept.progress(ratio), share(ratio));
  });

  /**
   * A lift from the straight arm: the minimum-jerk share would turn the
   * elbow past its acceleration at once, so the elbow bends on its own
   * minimum-jerk stroke along the same path, over that stroke's time, and
   * the elbow's rate and acceleration, read off the wrist by central
   * differences, stay within its limits with one of them met.
   */
  test("bends the elbow on its own minimum-jerk stroke when lifting from the straight arm", () => {
    const grip: IAutoMovieVector3 = wrist(upper + fore);
    const retimed: IPaced = paced(body, shoulder, grip, lift, rise, 1);
    const from: number = flexion(upper + fore);
    const to: number = flexion(distanceAt(grip, lift));
    assert.ok(retimed.rise > rise, "the lift takes longer than the hand's own clock");
    assert.ok(
      Math.abs(retimed.rise - preparePickUpStroke()(3, ((to - from) * 180) / Math.PI)) < 1e-12,
      "the lift takes the elbow's stroke",
    );
    assert.ok(Math.abs(retimed.progress(0)) < 1e-12, "the lift starts at the grip");
    assert.ok(Math.abs(retimed.progress(1) - 1) < 1e-12, "the lift ends at its height");
    // The arc cosine near the straight arm reads the flexion to about 1e-8
    // radians: 200 steps keep that error a 1e-4 share of the acceleration.
    const steps: number = 200;
    const h: number = retimed.rise / steps;
    const angle = (t: number): number =>
      flexion(distanceAt(grip, lift * retimed.progress(t / retimed.rise)));
    let worst: number = 0;
    for (let i: number = 1; i < steps; ++i) {
      const t: number = i * h;
      assert.ok(
        Math.abs(angle(t) - (from + (to - from) * share(t / retimed.rise))) < 1e-6,
        "the elbow follows the minimum-jerk profile",
      );
      const rate: number = (((angle(t + h) - angle(t - h)) / (2 * h)) * 180) / Math.PI;
      const acceleration: number =
        (((angle(t + h) - 2 * angle(t) + angle(t - h)) / (h * h)) * 180) / Math.PI;
      worst = Math.max(
        worst,
        Math.abs(rate) / HUMAN_ARM_COORDINATE_RATES[3]!,
        Math.abs(acceleration) / HUMAN_ARM_COORDINATE_ACCELERATIONS[3]!,
      );
    }
    assert.ok(worst <= 1 + 1e-3, `the elbow passes its limit by ${worst}`);
    assert.ok(worst >= 1 - 1e-3, `the elbow meets no limit, the most ${worst}`);
  });

  /**
   * A lift that carries the wrist past the shoulder's height keeps its
   * clock: the elbow turns back on the way.
   */
  test("keeps the clock of a lift that rises past the shoulder", () => {
    const grip: IAutoMovieVector3 = { x: shoulder.x, y: shoulder.y - 0.05, z: shoulder.z + upper + fore - 0.01 };
    const kept: IPaced = paced(body, shoulder, grip, lift, rise, 1);
    assert.equal(kept.rise, rise);
    assert.equal(kept.progress(0.5), share(0.5));
  });
});
