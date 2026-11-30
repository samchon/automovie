import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanHand } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieMotionHumanHand.press` lowers a fingertip by the key's travel on a
 * minimum-jerk depth, holds it, and lets it back up.
 *
 * On an m-average performer over a reach's phases (approach 0.6 s, hold 0.5
 * s, release 0.4 s), a key 4 mm deep whose frame is the world at a point
 * ahead of the body, pressed by the right index tip from `start` to
 * `contact`:
 *
 * 1. The part is one primitive on the right hand's channel from `start` to the
 *    tip's return, with `pressed` and `lifted` events, and with `until`
 *    absent the `press.hold` default reported and the lift starting that long
 *    after `contact`.
 * 2. The index tip's goal faces against the key's +Y; it rests on the key's
 *    top at `start`, is the travel below it at `contact` and through the
 *    hold, half the travel below midway down, and back on the top at the end.
 * 3. A fully-down instant not after the start refuses on `at`; a travel that
 *    is not positive refuses on `travel`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the part's shape, the depth course, the hold default and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Builds press parts through the owner on a stored body and runs their primitive.
 * @evidence contracts/development/testing.md#independent-expectations The minimum-jerk depth is 0 at its start, 1/2 at its midpoint and 1 at its end, so the tip lies 0, half the travel and the whole travel below the key's top there; the hold is the cited 116.25 ms keypress duration.
 */
export async function test_motions_authoring_hand_press(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const key: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.35 };
  const travel: number = 0.004;
  const part: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanHand.press(context, {
      phases,
      side: "right",
      digit: "indexTip",
      target: {
        type: "world",
        transform: { position: key, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      travel,
      from: "start",
      at: "contact",
    });
  const primitive: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
  const start: number = phases.at("start");
  const down: number = phases.at("contact");
  const lifts: number = down + HOLD;
  TestValidator.predicate(
    "one primitive on the right hand, the hold default read",
    part.primitives.length === 1 &&
      JSON.stringify(primitive.channels) === JSON.stringify(["rightHand"]) &&
      nclose(primitive.from, start, EPSILON) &&
      nclose(primitive.to, lifts + (down - start), EPSILON) &&
      JSON.stringify(
        part.events.map((e: IAutoMovieMotionEvent): string => e.name),
      ) === JSON.stringify(["pressed", "lifted"]) &&
      nclose(part.events[1]!.share * phases.duration, lifts, EPSILON) &&
      JSON.stringify(
        part.defaults.map(
          (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
        ),
      ) === JSON.stringify(["press.hold"]),
  );

  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  function tip(seconds: number): IAutoMovieMotionHumanPosture["digits"] {
    return primitive.write(entry, seconds, () => entry).digits;
  }
  function below(seconds: number, depth: number): boolean {
    const goal: IAutoMovieHumanDigitGoal | undefined = tip(seconds)?.rightIndex;
    return (
      goal !== undefined &&
      goal.surface === "tip" &&
      vclose(goal.normal!, { x: 0, y: 1, z: 0 }, EPSILON) &&
      vclose(goal.point, { x: key.x, y: key.y - depth, z: key.z }, EPSILON)
    );
  }
  TestValidator.predicate("on the key's top at the start", below(start, 0));
  TestValidator.predicate(
    "half the travel below midway down",
    below((start + down) / 2, travel / 2),
  );
  TestValidator.predicate("fully down at `at`", below(down, travel));
  TestValidator.predicate(
    "held down until the lift",
    below((down + lifts) / 2, travel),
  );
  TestValidator.predicate(
    "back on the key's top at the end",
    below(primitive.to, 0),
  );

  TestValidator.predicate(
    "a fully-down instant not after the start refuses on `at`",
    refuses(
      (): unknown =>
        AutoMovieMotionHumanHand.press(context, {
          phases,
          side: "right",
          digit: "indexTip",
          target: { type: "world", transform: { position: key, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
          travel,
          from: "contact",
          at: "start",
        }),
      "at",
    ),
  );
  TestValidator.predicate(
    "a travel that is not positive refuses on `travel`",
    refuses(
      (): unknown =>
        AutoMovieMotionHumanHand.press(context, {
          phases,
          side: "right",
          digit: "indexTip",
          target: { type: "world", transform: { position: key, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
          travel: 0,
          from: "start",
          at: "contact",
        }),
      "travel",
    ),
  );
}

function refuses(run: () => unknown, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error: unknown) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === axis
    );
  }
}

/* The cited keypress duration, seconds (Dhakal et al. 2018, table 3). */
const HOLD: number = 0.11625;

/* Rounding, metres or seconds. */
const EPSILON: number = 1e-9;
