import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { proximityDisplayFixture } from "../../../../tooling/test-runner/src/support/motions/perform/proximityDisplayFixture";

/**
 * Cuts affine displayed material motion at the exact proximity entry.
 *
 * Scenarios:
 *
 * 1. A material site off the root translates at the authored speed.
 * 2. Proximity gives the analytic entry during a contact the grid would see.
 * 3. A shorter oblique pass is clear at every grid sample and still cuts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the displayed speed, ordinary entry, and sub-grid entry.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public chain and performance to read the displayed region and realized cut.
 * @evidence contracts/development/testing.md#independent-expectations The measured material speed and sphere entry follow from the fixture's constant translation and the closed-form horizontal chord.
 */
export async function test_motions_perform_continuous_display_contact(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const subject: string = "approach";
  const finish: number = 1 / 8;
  const speed: number = 4;
  const actor = proximityDisplayFixture.performer(body, subject, 0);
  const travel = proximityDisplayFixture.travel(subject, finish, speed);
  const whole = new AutoMovieMotionHumanPerformance({
    composition: travel.node,
    performers: [actor],
    seed: "affine-proximity",
  });
  const seat = proximityDisplayFixture.seat(whole, subject);
  const origin: IAutoMovieVector3 = seat(0);
  const sampleStep: number = 1 / 16384;
  let previous: IAutoMovieVector3 = origin;
  let maximum: number = 0;
  for (let i: number = 1; i <= 1000; ++i) {
    const next: IAutoMovieVector3 = seat(i * sampleStep);
    maximum = Math.max(maximum, AutoMovieEngineVector3.distance(next, previous) / sampleStep);
    previous = next;
  }
  TestValidator.predicate(
    "material speed on the prepared path",
    nclose(maximum, speed, 1e-8),
  );

  const sampleSeconds: readonly number[] = [0, 1 / 24, 2 / 24, finish];
  for (const { x, y, distance, visible } of [
    { x: 1 / 8, y: 0, distance: 1 / 16, visible: true },
    { x: 1 / 16, y: 3 / 256, distance: 1 / 64, visible: false },
  ]) {
    const target: IAutoMovieVector3 = AutoMovieEngineVector3.add(origin, {
      x,
      y,
      z: 0,
    });
    const seen: boolean = sampleSeconds.some(
      (t) => Math.hypot(x - speed * t, y) <= distance,
    );
    TestValidator.equals(
      "analytic contact visibility at old grid seconds",
      seen,
      visible,
    );
    const performance = new AutoMovieMotionHumanPerformance({
      composition: travel.until({
        type: "proximity",
        proximity: { effector: "seat", target: { kind: "point", frame: "world", at: target }, distance },
      }).node,
      performers: [actor],
      seed: "affine-proximity",
    });
    const expected: number = (x - Math.sqrt(distance ** 2 - y ** 2)) / speed;
    const entry = performance.schedule.entries[0]!;
    TestValidator.predicate(
      "the public schedule cuts at the entry",
      entry.cut !== undefined && nclose(entry.end, expected, 1e-10),
    );
    TestValidator.predicate(
      "the stopped display holds the material site on the proximity boundary",
      nclose(
        AutoMovieEngineVector3.distance(
          proximityDisplayFixture.seat(performance, subject)(expected + 1 / 128),
          target,
        ),
        distance,
        1e-8,
      ),
    );
  }
}
