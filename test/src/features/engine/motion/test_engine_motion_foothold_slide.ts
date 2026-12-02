import { AutoMovieEngineMotionFoothold } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

/**
 * A slipping foothold reads Coulomb motion on the prepared contact plane.
 *
 * Scenarios:
 *
 * 1. From rest on a 3-4-5 grade with coefficient 1/4, acceleration
 *    downhill is 0.4g. The reader clamps outside the slip window.
 * 2. An uphill slide with unit friction stops before lift and holds there.
 * 3. A rooted foothold holds its position. A separating velocity, negative
 *    friction, and an empty slip duration each refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the support grade, uphill stop, held branch, clock and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Finds a foothold on a planar height field, then prepares slide readers and reads elapsed seconds through the two public operations.
 * @evidence contracts/development/testing.md#independent-expectations The grade supplies sine 3/5 and cosine 4/5. Applying gravity and friction along the slope gives the downhill and uphill positions. The reader must hold the correct endpoint based on lift or rest.
 */
export function test_engine_motion_foothold_slide(): void {
  const normal: IAutoMovieVector3 = { x: -0.6, y: 0.8, z: 0 };
  const slip: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
    AutoMovieEngineMotionFoothold.find({
      near: { x: 0, y: 7, z: 0 },
      heading: 90,
      sole: [
        { x: 0, y: 0, z: 0.1 },
        { x: 0.1, y: 0, z: 0 },
        { x: -0.1, y: 0, z: 0 },
      ],
      ground: {
        height: (x: number): number => 0.75 * x + 2,
        normal: (): IAutoMovieVector3 => normal,
      },
      friction: 0.5,
      radius: 0,
    });
  if (!slip.success) throw new Error(slip.fix);
  const input: AutoMovieEngineMotionFoothold.ISlide = {
    foothold: slip.value,
    friction: 0.25,
    velocity: { x: 0, y: 0, z: 0 },
    duration: 0.5,
  };
  const prepared: ReturnType<
    typeof AutoMovieEngineMotionFoothold.prepareSlide
  > = AutoMovieEngineMotionFoothold.prepareSlide(input);
  if (!prepared.success) throw new Error(prepared.fix);

  const travel: number = 0.2 * 9.80665 * 0.5 ** 2;
  const terminal: IAutoMovieVector3 = {
    x: -0.8 * travel,
    y: 2 - 0.6 * travel,
    z: 0,
  };
  const halfway: IAutoMovieVector3 = {
    x: -0.2 * travel,
    y: 2 - 0.15 * travel,
    z: 0,
  };
  TestValidator.predicate(
    "downhill motion with elapsed seconds and both clamped endpoints",
    vclose(prepared.value(1), terminal) &&
      vclose(prepared.value(-0.1), { x: 0, y: 2, z: 0 }) &&
      vclose(prepared.value(0.25), halfway) &&
      vclose(prepared.value(0.5), terminal) &&
      vclose(prepared.value(0.25), halfway),
  );
  const uphill: ReturnType<typeof AutoMovieEngineMotionFoothold.prepareSlide> =
    AutoMovieEngineMotionFoothold.prepareSlide({
      ...input,
      friction: 1,
      velocity: { x: 1.6, y: 1.2, z: 0 },
    });
  if (!uphill.success) throw new Error(uphill.fix);
  const braking: number = 1.4 * 9.80665;
  const beforeRest: number = 2 * 0.1 - 0.5 * braking * 0.1 ** 2;
  const stop: number = 2 / braking;
  const stopped: IAutoMovieVector3 = {
    x: 0.8 * stop,
    y: 2 + 0.6 * stop,
    z: 0,
  };
  TestValidator.predicate(
    "uphill contact holds its stop before and after lift",
    vclose(uphill.value(0.1), {
      x: 0.8 * beforeRest,
      y: 2 + 0.6 * beforeRest,
      z: 0,
    }) &&
      vclose(uphill.value(0.25), stopped) &&
      vclose(uphill.value(1), stopped),
  );
  const held: ReturnType<typeof AutoMovieEngineMotionFoothold.prepareSlide> =
    AutoMovieEngineMotionFoothold.prepareSlide({
      ...input,
      foothold: { ...slip.value, slips: false },
    });
  const offPlane: ReturnType<
    typeof AutoMovieEngineMotionFoothold.prepareSlide
  > = AutoMovieEngineMotionFoothold.prepareSlide({
    ...input,
    velocity: normal,
  });
  const invalid: ReturnType<typeof AutoMovieEngineMotionFoothold.prepareSlide> =
    AutoMovieEngineMotionFoothold.prepareSlide({ ...input, duration: 0 });
  const negative: ReturnType<
    typeof AutoMovieEngineMotionFoothold.prepareSlide
  > = AutoMovieEngineMotionFoothold.prepareSlide({ ...input, friction: -0.1 });
  TestValidator.predicate(
    "static contact stays at the terrain origin",
    held.success && vclose(held.value(1), { x: 0, y: 2, z: 0 }),
  );
  TestValidator.predicate(
    "normal velocity leaves the slide plane",
    !offPlane.success && offPlane.type === "leaving",
  );
  TestValidator.predicate(
    "invalid sliding friction refuses",
    !negative.success && negative.type === "surface",
  );
  TestValidator.predicate(
    "empty duration refuses",
    !invalid.success && invalid.type === "duration",
  );
}
