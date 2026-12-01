import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBearingLeanLoad,
  IAutoMovieMotionHumanBearingSegmentLoad,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBearing,
  AutoMovieMotionHumanClearance,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The flight, bearing, grip and clearance commands published from the package
 * root are callable there: the pending ones stop with an error naming the
 * member, and the arm clearance builds its part or refuses its window.
 *
 * Scenarios:
 *
 * 1. `Flight.bounced`, `bounce`, `swung`, `swing` and `arrest` each throw an
 *    error naming the member.
 * 2. `Bearing.bear` with a `load` of either kind, and `Grip.on` with
 *    `digits.close`, `arrive: "moving"` or `along: "nearest"`, throw an error
 *    naming the option.
 * 3. `Clearance.arms` over an ordered window returns one `clear` modifier on
 *    the named arms' channels; over a window that does not close after it
 *    opens it refuses `parameter` on `to`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each published command and its pending or built behaviour.
 * @evidence contracts/development/testing.md#behavioral-verification Calls each command from the package root and reads its error, part or refusal.
 * @evidence contracts/development/testing.md#independent-expectations The member names, channels and refusal axis are written out here.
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

  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanClearance.arms(undefined as never, arms(0.2, 1.4));
  TestValidator.equals(
    "arms keeps one clear modifier on both arms",
    part.modifiers.map(
      (
        modifier: IAutoMovieMotionHumanModifier,
      ): [string, AutoMovieMotionHumanChannel[]] => [
        modifier.stage,
        [...modifier.channels],
      ],
    ),
    [["clear", ["leftArm", "rightArm"]]],
  );
  let refusal: unknown;
  try {
    AutoMovieMotionHumanClearance.arms(undefined as never, arms(1.0, 1.0));
  } catch (error: unknown) {
    refusal = error;
  }
  TestValidator.predicate(
    "arms refuses a window that does not close after it opens",
    refusal instanceof AutoMovieMotionHumanRefusal &&
      refusal.kind === "parameter" &&
      refusal.axis === "to",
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

/* The arm clearance between two instants of a two-instant clock. */
function arms(
  from: number,
  to: number,
): IAutoMovieMotionHumanClearance.IArms<"from" | "to"> {
  const seconds: Record<"from" | "to", number> = { from, to };
  return {
    phases: {
      duration: 2,
      at: (instant: "from" | "to"): number => seconds[instant],
    } as unknown as IAutoMovieMotionHumanPhases<"from" | "to">,
    from: "from",
    to: "to",
  };
}

/* The message a call throws, empty when it returns. */
function thrown(call: () => unknown): string {
  try {
    call();
  } catch (error: unknown) {
    return error instanceof Error ? error.message : "";
  }
  return "";
}
