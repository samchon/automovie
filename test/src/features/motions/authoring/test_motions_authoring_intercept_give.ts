import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanIntercept } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanIntercept";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { observeThrownValue } from "../../internal/observeThrownValue";
import { vclose } from "../../internal/vclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

/** The meeting second, since the action's start. */
const CONTACT: number = 0.5;

/** The goal the right hand holds at the meeting, world metres. */
const HELD: IAutoMovieVector3 = { x: -0.2, y: 1.3, z: 0.45 };

/**
 * The give carries a hand's goal along the incoming velocity and back by the
 * exact damped oscillator, never past the give's depth, and reports where the
 * momentum is spent.
 *
 * Scenarios:
 *
 * 1. A slow ball (0.3 m/s along -Z) gives at its own speed: at every second after
 *    the meeting the right arm's goal is moved by `v e^(-ζωt) sin(ω_d t) / ω_d`
 *    along -Z, with the defaults' frequency and damping, and is untouched
 *    before the meeting.
 * 2. A fast ball (25 m/s) gives at the rate whose excursion just reaches
 *    `give.depth`, so the farthest goal lies exactly that far from the held
 *    place; reading the seconds in reverse order gives the same goals.
 * 3. `secured` falls where the excursion turns, `atan2(ω_d, ζω) / ω_d` after the
 *    meeting; the part reports the three give defaults with the meeting's own
 *    defaults and skill ranges; and its weight falls over the response's 2 %
 *    settling time, `ln(50) / ζω`.
 * 4. A give ending at the meeting is refused with `parameter` on `until`, and a
 *    hand with no goal at the meeting is refused with `parameter` on `sides[0]`
 *    when the act prepares.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the slow and fast balls, the depth bound, the turning point and both refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public give part's own modifier, prepare and events on a posture whose arm holds a goal.
 * @evidence contracts/development/testing.md#independent-expectations The displacement and turning point are the underdamped oscillator's closed form with the frequency, damping and depth read from the defaults table; the depth bound follows from linearity in the initial rate.
 */
export async function test_motions_authoring_intercept_give(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {});
  const rest: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const holding: IAutoMovieMotionHumanPosture = {
    ...rest,
    limbs: {
      ...rest.limbs,
      rightArm: { point: HELD, bend: { x: -1, y: -1, z: 0 } },
    },
  };
  const phases: IAutoMovieMotionHumanPhases<
    "reach" | "contact" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: CONTACT, fixed: true },
      { name: "contact", length: 0.6, fixed: true },
    ],
  });
  function number(
    key: "give.frequency" | "give.damping" | "give.depth",
  ): number {
    const value: IAutoMovieMotionHumanDefault.Value =
      AutoMovieMotionHumanDefaults.value(context, { key }).value;
    return typeof value === "number" ? value : NaN;
  }
  const w: number = 2 * Math.PI * number("give.frequency");
  const zeta: number = number("give.damping");
  const depth: number = number("give.depth");
  const wd: number = w * Math.sqrt(1 - zeta * zeta);
  const turn: number = Math.atan2(wd, zeta * w) / wd;
  function unit(t: number): number {
    return (Math.exp(-zeta * w * t) * Math.sin(wd * t)) / wd;
  }
  // What a solve read, which the give's part must carry on.
  const margin: IAutoMovieMotionHumanDefault.IUse =
    AutoMovieMotionHumanDefaults.value(context, { key: "reach.margin" }).use;
  const aim: IAutoMovieMotionHumanVariation.IUse = {
    key: "probe.aim",
    value: 0.4,
    source: { type: "provisional", missing: "a probe of the solve's report" },
  };
  function meeting(speed: number): IAutoMovieMotionHumanIntercept.IIntercept {
    return {
      seconds: CONTACT,
      point: HELD,
      side: "right",
      velocity: { x: 0, y: 0, z: -speed },
      reach: 0.4,
      width: 0.24,
      defaults: [margin],
      variations: [aim],
    };
  }
  function given(
    part: IAutoMovieMotionHumanAuthoring.IPart,
    seconds: number,
  ): IAutoMovieVector3 {
    const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
    return modifier.write({
      posture: holding,
      seconds,
      before: (): IAutoMovieMotionHumanPosture => holding,
    }).limbs.rightArm!.point;
  }
  const seconds: readonly number[] = [0.3, 0.5, 0.52, 0.6, 0.7, 0.9, 1.0];

  // 1. A slow ball gives at its own speed.
  const slow: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanIntercept.give(context, {
      phases,
      sides: ["right"],
      intercept: meeting(0.3),
    });
  TestValidator.predicate(
    "a slow ball's give is the oscillator at the ball's speed",
    seconds.every((s: number): boolean =>
      // The modifier's write is its target before the influence weighs it.
      s <= CONTACT
        ? vclose(given(slow, s), HELD, 0)
        : vclose(
            given(slow, s),
            { ...HELD, z: HELD.z - 0.3 * unit(s - CONTACT) },
            1e-12,
          ),
    ),
  );

  // 2. A fast ball gives no farther than the depth, in any read order.
  const fast: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanIntercept.give(context, {
      phases,
      sides: ["right"],
      intercept: meeting(25),
    });
  const forward: IAutoMovieVector3[] = seconds.map(
    (s: number): IAutoMovieVector3 => given(fast, s),
  );
  const backward: IAutoMovieVector3[] = [...seconds]
    .reverse()
    .map((s: number): IAutoMovieVector3 => given(fast, s))
    .reverse();
  TestValidator.predicate(
    "a fast ball's farthest give is the depth, the same in any read order",
    nclose(
      AutoMovieEngineVector3.distance(given(fast, CONTACT + turn), HELD),
      depth,
      1e-12,
    ) &&
      forward.every(
        (point: IAutoMovieVector3, i: number): boolean =>
          AutoMovieEngineVector3.distance(point, HELD) <= depth + 1e-12 &&
          vclose(point, backward[i]!, 0),
      ),
  );

  // 3. The turning point and the defaults report.
  const secured: IAutoMovieMotionEvent | undefined = fast.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "secured",
  );
  TestValidator.predicate(
    "`secured` is the excursion's turning point and the defaults are reported",
    secured !== undefined &&
      nclose(secured.share, (CONTACT + turn) / phases.duration, 1e-12) &&
      ["give.frequency", "give.damping", "give.depth", "reach.margin"].every(
        (key: string): boolean =>
          fast.defaults.some(
            (use: IAutoMovieMotionHumanDefault.IUse): boolean =>
              use.key === key,
          ),
      ) &&
      fast.variations?.length === 1 &&
      fast.variations[0] === aim,
  );

  // The weight falls over the 2 % settling time of the underdamped
  // response, ln(50) / ζω, shorter here than the 0.6 s window.
  TestValidator.predicate(
    "the give's weight falls over its settling time",
    nclose(
      fast.modifiers[0]!.influence.fall,
      Math.min(0.6, Math.log(50) / (zeta * w)),
      1e-12,
    ),
  );

  // 4. Refusals.
  const late: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.give(context, {
      phases,
      sides: ["right"],
      intercept: meeting(5),
      until: "reach",
    }),
  ).error;
  const empty: unknown = observeThrownValue(() =>
    slow.modifiers[0]!.prepare?.({
      before: (): IAutoMovieMotionHumanPosture => ({ ...holding, limbs: {} }),
    }),
  ).error;
  TestValidator.predicate(
    "a give ending at the meeting and a hand with no goal are refused",
    late instanceof AutoMovieMotionHumanRefusal &&
      late.kind === "parameter" &&
      late.axis === "until" &&
      empty instanceof AutoMovieMotionHumanRefusal &&
      empty.kind === "parameter" &&
      empty.axis === "sides[0]",
  );
}
