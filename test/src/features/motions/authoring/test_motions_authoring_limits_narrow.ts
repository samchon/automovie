import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanLimits } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanBody } from "../../../../../packages/motions/src/body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * `AutoMovieMotionHumanLimits.narrow` returns a part carrying one joint limit
 * over its window's seconds, writing no channel, and refuses a range that
 * widens the body's own or holds no angle, and a reversed window.
 *
 * On the average man, with fixed phases `a` (0.5 s), `b` (1 s) and `c`
 * (0.5 s), so `b` opens at 0.5 s and `c` at 1.5 s:
 *
 * Scenarios:
 *
 * 1. The left elbow's flexion narrowed to the middle half of the body's range
 *    from `b` to `c` gives one limit, the joints as given, from exactly 0.5 to
 *    exactly 1.5 s, and no primitive, modifier, event, claim or default.
 * 2. Boundaries: a range equal to the body's own is accepted, and so is a
 *    window that opens and closes at one instant.
 * 3. The part reaches the act's plan: its `limits` are the part's.
 * 4. Refusals, each `parameter`: a maximum 1e-6 degrees past the body's on
 *    `joints.leftLowerArm.flexion`, offering the body's range in degrees; a
 *    minimum 1e-6 degrees below it on the same axis; a twist narrowed to
 *    no range (minimum above maximum) on `joints.leftLowerArm.twist`; a window
 *    from `c` back to `b` on `to`.
 * 5. The same call twice gives the same part, and the same refusal twice the
 *    same axis.
 * 6. The body the performance fits on while the limit holds
 *    (`AutoMovieMotionHumanBody.narrow`): its ranges read the narrowed elbow
 *    and every other joint's own, its measure is the body's; the same ranges
 *    give the same body, narrowing it again narrows its source, and no range
 *    gives the source back.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the carried limit, the accepted boundaries, the plan's report, each refusal axis and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner on the stored body and composes its part into an act.
 * @evidence contracts/development/testing.md#independent-expectations The body's range comes from `Limits.of`, the window's seconds are the sums of the fixed phase lengths, and each refused range is the body's own moved past one end by 1e-6 degrees.
 */
export async function test_motions_authoring_limits_narrow(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "a", length: 0.5, fixed: true, event: false },
        { name: "b", length: 1, fixed: true, event: false },
        { name: "c", length: 0.5, fixed: true, event: false },
      ],
    },
  );
  const own: IAutoMovieMotionHumanLimits.IJoint =
    AutoMovieMotionHumanLimits.of(context).joints.leftLowerArm!;
  const span: number = own.flexion.maximum - own.flexion.minimum;
  const middle: IAutoMovieMotionHumanLimits.IJoint = {
    ...own,
    flexion: {
      minimum: own.flexion.minimum + span / 4,
      maximum: own.flexion.maximum - span / 4,
    },
  };
  const narrow = (
    joint: IAutoMovieMotionHumanLimits.IJoint,
    from: string = "b",
    to: string = "c",
  ): IAutoMovieMotionHumanAuthoring.IPart =>
    AutoMovieMotionHumanLimits.narrow(context, {
      phases,
      joints: { leftLowerArm: joint },
      from,
      to,
    });

  // 1. One limit over the window's seconds, nothing else.
  const part: IAutoMovieMotionHumanAuthoring.IPart = narrow(middle);
  TestValidator.predicate(
    "one limit, the joints as given, from 0.5 to 1.5 s, and no writer",
    part.limits !== undefined &&
      part.limits.length === 1 &&
      part.limits[0]!.from === 0.5 &&
      part.limits[0]!.to === 1.5 &&
      part.limits[0]!.joints.leftLowerArm === middle &&
      part.primitives.length === 0 &&
      part.modifiers.length === 0 &&
      part.events.length === 0 &&
      part.claims.length === 0 &&
      part.defaults.length === 0,
  );

  // 2. Boundaries.
  const instant: IAutoMovieMotionHumanAuthoring.IPart = narrow(own, "b", "b");
  TestValidator.predicate(
    "the body's own range and a one-instant window are accepted",
    narrow(own).limits?.length === 1 &&
      instant.limits?.[0]?.from === 0.5 &&
      instant.limits?.[0]?.to === 0.5,
  );

  // 3. The act's plan reports it.
  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(context, {
    phases,
    base: syntheticHumanPlan({ duration: 2 }),
    parts: [part],
  });
  TestValidator.predicate(
    "the plan's limits are the part's",
    plan.limits !== undefined &&
      plan.limits.length === 1 &&
      plan.limits[0] === part.limits![0],
  );

  // 4. Refusals.
  const refused = (
    task: () => unknown,
  ): AutoMovieMotionHumanRefusal | null => captureRefusal(AutoMovieMotionHumanRefusal, task);
  const wider: AutoMovieMotionHumanRefusal | null = refused(() =>
    narrow({ ...own, flexion: { ...own.flexion, maximum: own.flexion.maximum + 1e-6 } }),
  );
  const lower: AutoMovieMotionHumanRefusal | null = refused(() =>
    narrow({ ...own, flexion: { ...own.flexion, minimum: own.flexion.minimum - 1e-6 } }),
  );
  const empty: AutoMovieMotionHumanRefusal | null = refused(() =>
    narrow({ ...own, twist: { minimum: 10, maximum: -10 } }),
  );
  const reversed: AutoMovieMotionHumanRefusal | null = refused(() => narrow(middle, "c", "b"));
  TestValidator.predicate(
    "a widened maximum is refused on the axis, offering the body's range",
    wider !== null &&
      wider.kind === "parameter" &&
      wider.axis === "joints.leftLowerArm.flexion" &&
      wider.feasible?.kind === "range" &&
      wider.feasible.minimum === own.flexion.minimum &&
      wider.feasible.maximum === own.flexion.maximum &&
      wider.feasible.unit === "degrees",
  );
  TestValidator.predicate(
    "a widened minimum and an empty twist are refused on their axes",
    lower?.kind === "parameter" &&
      lower.axis === "joints.leftLowerArm.flexion" &&
      empty?.kind === "parameter" &&
      empty.axis === "joints.leftLowerArm.twist",
  );
  TestValidator.predicate(
    "a reversed window is refused on to",
    reversed?.kind === "parameter" && reversed.axis === "to",
  );

  // 6. The body the performance fits on while the limit holds.
  const narrowed: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.narrow(body, {
    leftLowerArm: middle,
  });
  const read: IAutoMovieMotionHumanLimits.IJoint | undefined =
    AutoMovieMotionHumanLimits.of(motionActionContext(narrowed, {})).joints.leftLowerArm;
  TestValidator.predicate(
    "the narrowed body's ranges are the narrowed ones, every other joint its own",
    read !== undefined &&
      read.flexion.minimum === middle.flexion.minimum &&
      read.flexion.maximum === middle.flexion.maximum &&
      JSON.stringify(
        AutoMovieMotionHumanLimits.of(motionActionContext(narrowed, {})).joints.rightLowerArm,
      ) === JSON.stringify(AutoMovieMotionHumanLimits.of(context).joints.rightLowerArm) &&
      narrowed.measure === body.measure,
  );
  TestValidator.predicate(
    "the same ranges give the same body, narrowing it again narrows its source, and no range gives the source",
    AutoMovieMotionHumanBody.narrow(body, { leftLowerArm: middle }) === narrowed &&
      AutoMovieMotionHumanBody.narrow(narrowed, { leftLowerArm: middle }) === narrowed &&
      AutoMovieMotionHumanBody.narrow(narrowed, {}) === body,
  );

  // 5. Determinism.
  TestValidator.predicate(
    "the same call twice gives the same part and the same refusal",
    JSON.stringify(narrow(middle)) === JSON.stringify(part) &&
      refused(() => narrow(middle, "c", "b"))?.axis === reversed?.axis,
  );
}
