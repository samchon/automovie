import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_TOUCH_EFFECTORS } from "../touch-contact/HUMAN_TOUCH_EFFECTORS";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareHumanTouchEffectorLocal } from "./prepareHumanTouchEffectorLocal";

test("an invalid facing and tangent retain the wrist-relative contact point", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const read: ReturnType<typeof prepareHumanTouchEffectorLocal> = prepareHumanTouchEffectorLocal(body, "left");
  const result: ReturnType<typeof read> = read({
    surface: "palm",
    shape: "flat",
    facing: { fingers: 0 },
    along: { thumb: 0 },
  });
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map(({ path }) => path), ["facing", "along"]);
  const plain: ReturnType<typeof read> = read({ surface: "palm", shape: "flat" });
  assert.equal(plain.success, true);
  assert.deepEqual(result.value.point, plain.value.point);
});

/**
 * The rig rests in a T pose with the palms down: each hand's fingers point out
 * to its own side, the palm faces `-Y` and the thumb points `+Z`. The chop's
 * edge lies a quarter hand from the flat palm's centre away from the thumb and
 * faces away from it; the push's heel lies 0.3 hand back toward the wrist; the
 * salute's forefinger faces along the fingers with its tangent off the palm.
 */
test("the named hand effectors shift and turn the flat palm along the hand's rest axes", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hand: number = body.measure.hand;
  const near = (actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void =>
    assert.ok(
      Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
      `${label}: ${JSON.stringify(actual)} vs ${JSON.stringify(expected)}`,
    );
  for (const side of ["left", "right"] as const) {
    const out: number = side === "left" ? 1 : -1;
    const read: ReturnType<typeof prepareHumanTouchEffectorLocal> = prepareHumanTouchEffectorLocal(body, side);
    const value = (effector: keyof typeof HUMAN_TOUCH_EFFECTORS) => {
      const result: ReturnType<typeof read> = read(HUMAN_TOUCH_EFFECTORS[effector]);
      assert.equal(result.success, true, `${side} ${effector}`);
      return result.value;
    };
    const palm = value("palm");
    const edge = value("handEdge");
    near(edge.point, { ...palm.point, z: palm.point.z - 0.25 * hand }, `${side} edge point`);
    near(edge.normal, { x: 0, y: 0, z: -1 }, `${side} edge facing`);
    near(edge.forward, { x: out, y: 0, z: 0 }, `${side} edge along`);
    const heel = value("heel");
    near(heel.point, { ...palm.point, x: palm.point.x - out * 0.3 * hand }, `${side} heel point`);
    near(heel.normal, palm.normal, `${side} heel facing`);
    near(heel.forward, palm.forward, `${side} heel along`);
    const forefinger = value("forefinger");
    near(forefinger.point, value("fingertips").point, `${side} forefinger point`);
    near(forefinger.normal, { x: out, y: 0, z: 0 }, `${side} forefinger facing`);
    near(forefinger.forward, { x: 0, y: 1, z: 0 }, `${side} forefinger along`);
  }
});
