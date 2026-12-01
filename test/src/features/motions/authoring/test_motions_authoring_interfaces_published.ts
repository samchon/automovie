import type {
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBearingLeanLoad,
  IAutoMovieMotionHumanBearingSegmentLoad,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBearing,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanGrip,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The pending flight, bearing and grip commands published from the package
 * root are callable there and stop with an error naming the member.
 *
 * Scenarios:
 *
 * 1. `Flight.bounced`, `bounce`, `swung`, `swing` and `arrest` each throw an
 *    error naming the member.
 * 2. `Bearing.bear` with a `load` of either kind, and `Grip.on` with
 *    `digits.close`, `arrive: "moving"` or `along: "nearest"`, throw an error
 *    naming the option.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each published command and its pending behaviour.
 * @evidence contracts/development/testing.md#behavioral-verification Calls each command from the package root and reads its error.
 * @evidence contracts/development/testing.md#independent-expectations The member names are written out here.
 */
export function test_motions_authoring_interfaces_published(): void {
  const pending: readonly [string, () => unknown][] = [
    [
      "AutoMovieMotionHumanFlight.bounced",
      () =>
        AutoMovieMotionHumanFlight.bounced(
          undefined as never,
          undefined as never as IAutoMovieMotionHumanFlight.IBed,
        ),
    ],
    [
      "AutoMovieMotionHumanFlight.bounce",
      () =>
        AutoMovieMotionHumanFlight.bounce(
          undefined as never,
          undefined as never as IAutoMovieMotionHumanFlight.IBounce,
        ),
    ],
    [
      "AutoMovieMotionHumanFlight.swung",
      () =>
        AutoMovieMotionHumanFlight.swung(
          undefined as never,
          undefined as never as IAutoMovieMotionHumanFlight.IPendulum,
        ),
    ],
    [
      "AutoMovieMotionHumanFlight.swing",
      () =>
        AutoMovieMotionHumanFlight.swing(
          undefined as never,
          undefined as never as IAutoMovieMotionHumanFlight.ISwing,
        ),
    ],
    [
      "AutoMovieMotionHumanFlight.arrest",
      () =>
        AutoMovieMotionHumanFlight.arrest(
          undefined as never,
          undefined as never as IAutoMovieMotionHumanFlight.IArrest,
        ),
    ],
    [
      "AutoMovieMotionHumanBearing.bear load",
      () =>
        AutoMovieMotionHumanBearing.bear(undefined as never, {
          load: SEGMENTS,
        } as IAutoMovieMotionHumanBearing.IBear),
    ],
    [
      "AutoMovieMotionHumanBearing.bear load",
      () =>
        AutoMovieMotionHumanBearing.bear(undefined as never, {
          load: LEAN,
        } as IAutoMovieMotionHumanBearing.IBear),
    ],
    [
      "AutoMovieMotionHumanGrip.on digits",
      () =>
        AutoMovieMotionHumanGrip.on(undefined as never, {
          digits: { close: ["Thumb", "Index"] },
        } as never),
    ],
    [
      "AutoMovieMotionHumanGrip.on arrive",
      () =>
        AutoMovieMotionHumanGrip.on(undefined as never, {
          arrive: "moving",
        } as never),
    ],
    [
      "AutoMovieMotionHumanGrip.on along nearest",
      () =>
        AutoMovieMotionHumanGrip.on(undefined as never, {
          along: "nearest",
        } as never),
    ],
  ];
  for (const [member, call] of pending)
    TestValidator.predicate(
      `${member} throws naming itself`,
      thrown(call).includes(`${member} is not implemented yet`),
    );
}

/* A segments load: half the head and neck. */
const SEGMENTS: IAutoMovieMotionHumanBearingSegmentLoad = {
  type: "segments",
  segments: ["head", "neck"],
  share: 0.5,
};

/* A trunk-lean load. */
const LEAN: IAutoMovieMotionHumanBearingLeanLoad = { type: "lean" };

/* The message a call throws, empty when it returns. */
function thrown(call: () => unknown): string {
  try {
    call();
  } catch (error: unknown) {
    return error instanceof Error ? error.message : "";
  }
  return "";
}
