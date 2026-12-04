import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTrampoline,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { TRAMPOLINE_BOUNCE_K1 } from "../../../../../packages/motions/src/internal/trampoline/TRAMPOLINE_BOUNCE_K1";
import { TRAMPOLINE_BOUNCE_K3 } from "../../../../../packages/motions/src/internal/trampoline/TRAMPOLINE_BOUNCE_K3";
import { trampolineBounceDeflection } from "../../../../../packages/motions/src/internal/trampoline/trampolineBounceDeflection";
import { planTrampolineBounce } from "../../../../../packages/motions/src/internal/trampoline/planTrampolineBounce";
import { TRAMPOLINE_BOUNCE_SINK } from "../../../../../packages/motions/src/internal/trampoline/TRAMPOLINE_BOUNCE_SINK";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A trampoline bed absorbs the fall, and the jumper passes between bed contact
 * and flight on the published clock.
 *
 * Scenarios:
 *
 * 1. A 70 kg jumper falling one or two metres deflects the bed until spring energy
 *    balances gravity's work. The longer fall deflects it further.
 * 2. A 0.2 m bounce lifts off after the push, keeps the outgoing phase at each
 *    exact shared endpoint, rises to the authored height and settles.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the energy balance, ballistic height and exact contact transitions.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public trampoline law's deflection and its posture at the push, flight and landing boundaries on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations Checks the spring energy equation and uses ballistic flight time and the authored apex to locate the transition samples.
 */
export async function test_motions_exercise_trampoline_bounce(): Promise<void> {
  const g: number = AutoMovieEngineGravity.STANDARD;
  function balance(fall: number, x: number): number {
    return (
      (TRAMPOLINE_BOUNCE_K1 * x * x) / 2 +
      (TRAMPOLINE_BOUNCE_K3 * x ** 4) / 4 -
      70 * g * (fall + x)
    );
  }
  const one: number = trampolineBounceDeflection(70, 1);
  const two: number = trampolineBounceDeflection(70, 2);
  TestValidator.predicate(
    "the energy balance",
    one > 0 &&
      two > one &&
      Math.abs(balance(1, one)) < 1e-6 * 70 * g &&
      Math.abs(balance(2, two)) < 1e-6 * 70 * g,
  );

  const apex: number = 0.2;
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTrampoline.IParams> =
    motionActionContext(
      body,
      { on: "trampoline", bounces: 1, apex },
      {
        props: [
          {
            subject: "trampoline",
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            points: {},
            affordances: [
              {
                id: "bed",
                kind: "surface",
                frame: AutoMovieEngineTransform.identity(),
                extent: null,
              },
            ],
          },
        ],
      },
    );
  const plan: IAutoMovieMotionHumanActionPlan = planTrampolineBounce(context);
  const speed: number = Math.sqrt(2 * g * apex);
  const takeoff: number = 0.3 + (Math.PI / 2) * (TRAMPOLINE_BOUNCE_SINK / speed);
  const touchdown: number = takeoff + (2 * speed) / g;
  TestValidator.equals(
    "the preceding span owns each exact flight boundary",
    [takeoff, takeoff + 1e-5, touchdown, touchdown + 1e-5, plan.end].map(
      (seconds: number): boolean =>
        plan.posture(seconds).limbs.leftLeg?.planted === true,
    ),
    [true, false, false, true, true],
  );
  TestValidator.predicate(
    "the root rises to the authored apex and returns to the bed",
    nclose(
      plan.posture(takeoff + speed / g).root.y - context.entry.posture.root.y,
      apex,
      1e-9,
    ) &&
      nclose(
        plan.posture(plan.end).root.y,
        context.entry.posture.root.y,
        1e-9,
      ),
  );
}
