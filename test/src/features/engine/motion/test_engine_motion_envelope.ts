import { AutoMovieEngineEnvelope } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Scalar envelopes keep ratios distinct from the seconds that place them.
 *
 * Scenarios:
 *
 * 1. Weighted interpolation reaches a small endpoint after a large one and
 *    extrapolates. At ratio ¼, the easing polynomials have distinct values.
 * 2. Ramps, plateaus and pulses reach their boundaries on local seconds.
 *    Coincident ramp endpoints step at the end.
 * 3. Angle interpolation takes the shortest arc across π and preserves the
 *    direction of a signed half-turn.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the easing inputs, collapsed windows and half-turn behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares each public envelope and samples an interior point and its relevant boundaries.
 * @evidence contracts/development/testing.md#independent-expectations Uses rational polynomial values, literal boundary values and the signed distance between the stated angles.
 */
export function test_engine_motion_envelope(): void {
  const line = AutoMovieEngineEnvelope.prepareLerp(2, 6);
  const smallEnd = AutoMovieEngineEnvelope.prepareLerp(-1e16, 1);
  TestValidator.predicate(
    "linear interpolation reaches both endpoints and extrapolates",
    smallEnd(1) === 1 && line(0) === 2 && line(0.25) === 3 && line(1.5) === 8,
  );
  const smooth = AutoMovieEngineEnvelope.prepareSmooth();
  const smoother = AutoMovieEngineEnvelope.prepareSmoother();
  const out = AutoMovieEngineEnvelope.prepareOut();
  TestValidator.predicate(
    "easings clamp their input and retain their respective polynomials",
    [smooth, smoother, out].every((read) => read(-1) === 0 && read(2) === 1) &&
      smooth(0.25) === 5 / 32 &&
      smoother(0.25) === 53 / 512 &&
      out(0.25) === 37 / 64,
  );

  const ramp = AutoMovieEngineEnvelope.prepareRamp(2, 4);
  const step = AutoMovieEngineEnvelope.prepareRamp(2, 2);
  const plateau = AutoMovieEngineEnvelope.preparePlateau(2, 4, 5, 7);
  const collapsed = AutoMovieEngineEnvelope.preparePlateau(2, 2, 4, 4);
  const pulse = AutoMovieEngineEnvelope.preparePulse(2, 4, 6);
  TestValidator.predicate(
    "windows hold, rise and release on their own seconds",
    ramp(1) === 0 &&
      ramp(2) === 0 &&
      ramp(3) === 0.5 &&
      ramp(4) === 1 &&
      step(1.99) === 0 &&
      step(2) === 1 &&
      plateau(6) === 0.5 &&
      plateau(2) === 0 &&
      plateau(3) === 0.5 &&
      plateau(4) === 1 &&
      plateau(5) === 1 &&
      plateau(7) === 0 &&
      collapsed(2) === 1 &&
      collapsed(4) === 0 &&
      pulse(5.5) === 5 / 32 &&
      pulse(4) === 1 &&
      pulse(2.5) === 5 / 32 &&
      pulse(6) === 0,
  );

  const arc = AutoMovieEngineEnvelope.prepareAngle(
    (3 * Math.PI) / 4,
    (-3 * Math.PI) / 4,
  );
  const positive = AutoMovieEngineEnvelope.prepareAngle(0, Math.PI);
  const negative = AutoMovieEngineEnvelope.prepareAngle(0, -Math.PI);
  TestValidator.predicate(
    "angular interpolation crosses π continuously and keeps the half-turn sign",
    nclose(arc(0.5), Math.PI, 1e-15) &&
      nclose(arc(1), (5 * Math.PI) / 4, 1e-15) &&
      positive(0.5) === Math.PI / 2 &&
      negative(0.5) === -Math.PI / 2,
  );
}
