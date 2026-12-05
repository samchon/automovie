import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionTrajectory,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanPropDynamics,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { nclose } from "../../internal/nclose";
import { slide as humanPropDynamicsSlide } from "../../../../../packages/motions/src/internal/prop-flight/human-prop-dynamics/slide";

/**
 * Switches between sliding and exact rest on the authored force clock.
 *
 * Scenarios:
 *
 * 1. A linear force starts and stops a slide within its first step.
 * 2. A force at the static threshold holds before its ramp releases the prop.
 * 3. A midpoint pulse releases within both a full and a partial held step.
 * 4. Two drives stop and restart, followed by a hold with no interior knots.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the launch, release, restart and held phases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the prepared public trajectory before, at and after its transitions, including both declared and sampled force changes.
 * @evidence contracts/development/testing.md#independent-expectations Integrating 2 - 8t/h gives speed h/4 at h/4 and travel h²/12 at h/2. The threshold ramp adds distance 7/48 m over half a second, and each declared drive adds 0.65625 m before stopping.
 */
export function test_motions_perform_prop_dynamics_slide_events(): void {
  checkFirstStop();
  checkThresholdPlateau();
  checkMidpointPulse();
  checkRestart();
}

/** Bring the prop to rest inside its launch step or exactly at its end. */
function checkFirstStop(): void {
  const h: number = AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
  const stop: number = h / 2;
  for (const end of [5 * h / 8, stop]) {
    const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide({
      end,
      force: (t: number): number => 5 - (8 * t) / h,
    });
    const before: readonly number[] = path.at(h / 4).x;
    TestValidator.predicate(
      "follows the first kinetic step before the stop",
      nclose(before[0]!, (h * h) / 24, 1e-12) &&
        nclose(before[1]!, h / 4, 1e-12),
    );
    const knot: number = path.times.find((t: number): boolean =>
      nclose(t, stop, 1e-12),
    )!;
    const atStop: readonly number[] = path.at(knot).x;
    const afterEnd: readonly number[] = path.at(end + 1).x;
    TestValidator.predicate(
      "retains the positive root as an exact zero-speed state",
      nclose(knot, stop, 1e-12) &&
        nclose(atStop[0]!, (h * h) / 12, 1e-12) &&
        atStop[1] === 0 &&
        afterEnd[0] === atStop[0] &&
        afterEnd[1] === 0,
    );
  }
}

/** Hold on equality, then move under the rising force. */
function checkThresholdPlateau(): void {
  const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide({
    end: 0.75,
    force: (t: number): number => 4 + Math.max(0, t - 0.25),
  });
  TestValidator.predicate(
    "equality holds the original placement",
    path.at(0.125).x.every((value: number): boolean => value === 0),
  );
  const final: readonly number[] = path.at(0.75).x;
  TestValidator.predicate(
    "the increase releases the prop at the edge of the plateau",
    nclose(final[0]!, 7 / 48, 1e-12) && nclose(final[1]!, 5 / 8, 1e-12),
  );
  const placed: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide({
    start: 0.5,
    end: 0.75,
    force: (): number => 5,
  });
  TestValidator.predicate(
    "a placed kinetic launch retains strictly increasing knots",
    placed.times.every(
      (t: number, index: number): boolean =>
        index === 0 || t > placed.times[index - 1]!,
    ),
  );
}

/** Observe a force pulse at the midpoint of a full or partial held step. */
function checkMidpointPulse(): void {
  const h: number = AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
  for (const [from, width] of [
    [0, h],
    [h, h / 4],
  ] as const) {
    const on: number = from + width / 4;
    const off: number = from + (3 * width) / 4;
    const end: number = from + width;
    const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide({
      end,
      friction: 1 / AutoMovieEngineGravity.STANDARD,
      kinetic: 0,
      force: (t: number): number => (t >= on && t < off ? 2 : 0),
    });
    TestValidator.predicate(
      "a pulse at the step midpoint releases the prop",
      path.at(from).x.every((value: number): boolean => value === 0) &&
        path.at(end).x[0]! > 0 &&
        path.at(end).x[1]! > 0,
    );
  }
}

/** Restart from one exact stop and inspect the final held tail. */
function checkRestart(): void {
  const g: number = AutoMovieEngineGravity.STANDARD;
  let heldReads: number = 0;
  const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide({
    end: 4,
    friction: 5 / g,
    kinetic: 4 / g,
    breaks: [0.5, 2, 2.5],
    force: (t: number): number => {
      if (t > 3) heldReads++;
      return t < 0.5 || (t >= 2 && t < 2.5) ? 7 : 0;
    },
  });
  for (const [stop, held, distance] of [
    [0.875, 1, 0.65625],
    [2.875, 4, 1.3125],
  ] as const) {
    const knot: number = path.times.find((t: number): boolean =>
      nclose(t, stop, 1e-12),
    )!;
    const atStop: readonly number[] = path.at(knot).x;
    const atHold: readonly number[] = path.at(held).x;
    TestValidator.predicate(
      "each stop freezes the independently predicted distance",
      nclose(knot, stop, 1e-12) &&
        nclose(atStop[0]!, distance, 1e-12) &&
        atStop[1] === 0 &&
        atHold[0] === atStop[0] &&
        atHold[1] === 0,
    );
  }
  TestValidator.predicate(
    "the held tail uses observations without integrated knots",
    heldReads > 0 &&
      heldReads <= 2 * Math.ceil(1 / path.h) + 2 &&
      path.times.every((t: number): boolean => t <= 3 || t === 4),
  );
}

/** A one-kilogram prop with a 4 N static and 3 N kinetic threshold. */
function slide(
  props: Partial<IAutoMovieMotionHumanPropDynamics.ISlide> &
    Pick<IAutoMovieMotionHumanPropDynamics.ISlide, "force" | "end">,
): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
  const g: number = AutoMovieEngineGravity.STANDARD;
  return humanPropDynamicsSlide({
    start: 0,
    mass: 1,
    friction: 4 / g,
    kinetic: 3 / g,
    ...props,
  });
}
