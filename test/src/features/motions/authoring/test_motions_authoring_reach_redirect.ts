import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A redirect adds a minimum-jerk submovement from the old target to the new
 * to the ongoing reach.
 *
 * On a trained m-average performer standing facing +Z, whose posture so far
 * holds the right arm's goal with its palm contact at a fixed point, the reach
 * redirected at `contact` to a world point 0.2 m to the side and 0.1 m up:
 *
 * 1. Before the instant the goal is untouched.
 * 2. Half the stated 0.2 s later the goal has moved half the step (the
 *    minimum-jerk profile's midpoint), its bend with it.
 * 3. From the stated time on the goal has moved the whole step, from the old
 *    contact point to the new target, and stays there.
 * 4. With no time, the submovement takes 1.875 times the step over a daily
 *    reach's 0.55 m/s peak.
 * 5. The part is one `reach`-stage modifier on the right arm named
 *    `reach.redirect rightArm contact`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the onset, the midpoint, the end, the default time and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and writes the owner's modifier on a posture carrying an arm goal.
 * @evidence contracts/development/testing.md#independent-expectations The step is the new point less the old contact by hand, and the minimum-jerk midpoint is one half by symmetry.
 */
export async function test_motions_authoring_reach_redirect(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.5, hold: 1.0, release: 0.5 },
  );
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: -0.2, y: 1.2, z: 0.4 },
    rotation: AutoMovieEngineQuaternion.identity(),
    bend: { x: -0.5, y: 1.0, z: 0.2 },
    contact: { x: 0, y: -0.02, z: 0.08 },
  };
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: { ...context.entry.posture.limbs, rightArm: goal },
  };
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => posture;
  const old: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    goal.point,
    goal.contact!,
  );
  const aim: IAutoMovieVector3 = { x: old.x - 0.2, y: old.y + 0.1, z: old.z };
  const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(aim, old);
  function redirect(time?: number): IAutoMovieMotionHumanModifier {
    const part: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanReach.redirect(context, {
        phases,
        limb: "rightArm",
        side: "right",
        target: {
          type: "world",
          transform: {
            position: aim,
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
        at: "contact",
        ...(time === undefined ? {} : { time }),
      });
    const modifier: IAutoMovieMotionHumanModifier = part.modifiers[0]!;
    modifier.prepare?.({ before });
    return modifier;
  }
  function moved(
    modifier: IAutoMovieMotionHumanModifier,
    seconds: number,
  ): IAutoMovieHumanLimbGoal {
    return modifier.write({ posture, seconds, before }).limbs!.rightArm!;
  }
  const at: number = phases.at("contact");
  const timed: IAutoMovieMotionHumanModifier = redirect(0.2);
  TestValidator.predicate(
    "before the instant the goal is untouched",
    vclose(moved(timed, at - 0.05).point, goal.point),
  );
  const half: IAutoMovieHumanLimbGoal = moved(timed, at + 0.1);
  TestValidator.predicate(
    "half the time on, half the step",
    vclose(
      half.point,
      AutoMovieEngineVector3.add(goal.point, AutoMovieEngineVector3.scale(step, 0.5)),
    ) &&
      vclose(
        half.bend,
        AutoMovieEngineVector3.add(goal.bend, AutoMovieEngineVector3.scale(step, 0.5)),
      ),
  );
  TestValidator.predicate(
    "from the time on, the whole step, held",
    vclose(moved(timed, at + 0.2).point, AutoMovieEngineVector3.add(goal.point, step)) &&
      vclose(moved(timed, at + 0.6).point, AutoMovieEngineVector3.add(goal.point, step)),
  );
  const aimed: number =
    (1.875 * AutoMovieEngineVector3.length(step)) / 0.55;
  const untimed: IAutoMovieMotionHumanModifier = redirect();
  TestValidator.predicate(
    "with no time, a daily reach's minimum-jerk time over the step",
    vclose(
      moved(untimed, at + aimed / 2).point,
      AutoMovieEngineVector3.add(goal.point, AutoMovieEngineVector3.scale(step, 0.5)),
    ) && nclose(aimed, (1.875 * Math.hypot(0.2, 0.1)) / 0.55),
  );
  TestValidator.predicate(
    "the part is one reach-stage modifier on the right arm",
    timed.name === "reach.redirect rightArm contact" &&
      timed.stage === "reach" &&
      JSON.stringify(timed.channels) === JSON.stringify(["rightArm"]),
  );
}
