import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainCrack,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin the finite cord's propagation clock, profile, material rates and cues.
 *
 * Scenarios:
 *
 * 1. A linearly tapered radius integrates to a known midpoint and tip time.
 * 2. The published loop holds the root, preserves arc length and carries the
 *    incoming material rate into the visual crack cue.
 * 3. A uniform cord propagates at a constant speed and out-of-order reads
 *    preserve the two held end poses.
 * 4. Nonpositive geometry, an increasing taper and an invalid release refuse
 *    at their owning inputs.
 */
export function test_engine_motion_chain_crack(): void {
  const props: IAutoMovieEngineMotionChainCrack = {
    length: 4,
    loopScale: 0.25,
    taper: { rootRadius: 0.02, tipRadius: 0.01 },
    release: { time: 2, speed: 2 },
  };
  const result = AutoMovieEngineMotionChain.crack(props);
  if (!result.success) throw new Error(result.fix);
  const plan = result.value;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const error: number = 1e-12;

  // Integrate the linear reciprocal speed from 0 to 2 m and 0 to 4 m.
  const midpoint: IAutoMovieEngineMotionChainCrack.ISample = plan.at(2.875);
  const terminal: IAutoMovieEngineMotionChainCrack.ISample = plan.at(3.5);
  TestValidator.equals("named instants on the release clock", plan.instants, [
    { label: "release", time: 2 },
    { label: "crack", time: 3.5 },
  ]);
  TestValidator.predicate(
    "taper increases the crest speed toward arrival",
    () =>
      nclose(plan.start, 2, error) &&
      nclose(plan.end, 3.5, error) &&
      nclose(plan.at(2).speed, 2, error) &&
      nclose(midpoint.arc, 2, error) &&
      nclose(midpoint.speed, 8 / 3, error) &&
      nclose(terminal.arc, 4, error) &&
      nclose(terminal.speed, 4, error),
  );

  // The loop crest has local phase zero and the root has phase -8 here.
  const crest: IAutoMovieVector3 = {
    x: 0,
    y: (1 - 1 / Math.cosh(8)) / 2,
    z: 2 - Math.tanh(8) / 2,
  };
  TestValidator.predicate(
    "the translated profile retains the material root",
    () =>
      vclose(midpoint.position(0), zero, error) &&
      vclose(midpoint.velocity(0), zero, error) &&
      vclose(midpoint.position(2), crest, error),
  );
  const nearA: IAutoMovieVector3 = midpoint.position(1.8 - 1e-6);
  const nearB: IAutoMovieVector3 = midpoint.position(1.8 + 1e-6);
  TestValidator.predicate("the spatial derivative has unit length", () =>
    nclose(Math.hypot(nearA.y - nearB.y, nearA.z - nearB.z) / 2e-6, 1, 1e-8),
  );
  const tipRate: IAutoMovieVector3 = {
    x: 0,
    y: (8 * Math.tanh(16)) / Math.cosh(16),
    z: 8 * (1 - 1 / Math.cosh(16) ** 2),
  };
  TestValidator.predicate(
    "arrival keeps the incoming tip velocity",
    () =>
      vclose(terminal.velocity(4), tipRate, error) &&
      vclose(plan.at(4).position(4), terminal.position(4), error) &&
      vclose(plan.at(4).velocity(4), zero, error) &&
      vclose(plan.at(1).position(4), plan.at(2).position(4), error) &&
      vclose(plan.at(1).velocity(4), zero, error) &&
      vclose(midpoint.position(2), plan.at(2.875).position(2), error),
  );

  const uniform = AutoMovieEngineMotionChain.crack({
    ...props,
    taper: { rootRadius: 0.02, tipRadius: 0.02 },
  });
  TestValidator.predicate(
    "uniform radius preserves the release speed",
    () =>
      uniform.success &&
      nclose(uniform.value.end, 4, error) &&
      nclose(uniform.value.at(3).arc, 2, error) &&
      nclose(uniform.value.at(3).speed, 2, error),
  );

  const length = AutoMovieEngineMotionChain.crack({ ...props, length: 0 });
  const scale = AutoMovieEngineMotionChain.crack({ ...props, loopScale: 0 });
  const root = AutoMovieEngineMotionChain.crack({
    ...props,
    taper: { rootRadius: 0, tipRadius: 0.01 },
  });
  const tip = AutoMovieEngineMotionChain.crack({
    ...props,
    taper: { rootRadius: 0.01, tipRadius: 0.02 },
  });
  const speed = AutoMovieEngineMotionChain.crack({
    ...props,
    release: { time: 2, speed: 0 },
  });
  const clock = AutoMovieEngineMotionChain.crack({
    ...props,
    release: { time: Number.MAX_VALUE, speed: 2 },
  });
  TestValidator.predicate(
    "typed refusals retain the field in fault",
    () =>
      !length.success &&
      length.axis === "length" &&
      !scale.success &&
      scale.axis === "loopScale" &&
      !root.success &&
      root.axis === "taper.rootRadius" &&
      !tip.success &&
      tip.axis === "taper.tipRadius" &&
      !speed.success &&
      speed.axis === "release.speed" &&
      !clock.success &&
      clock.axis === "release.time",
  );
}
