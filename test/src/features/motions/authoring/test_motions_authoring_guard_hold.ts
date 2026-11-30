import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGuard } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * The guard (`AutoMovieMotionHumanGuard.hold`) puts both gloves at places read
 * on the posture beneath, so they ride the body and follow its lead.
 *
 * Scenarios, on the standing body over a 0.5 s window:
 *
 * 1. The places ride the body: the same guard on a performer standing 1 m to
 *    the side and turned 90 degrees is the first guard's goals moved and
 *    turned by the same rigid motion.
 * 2. Leading with the other hand mirrors the guard across the body's
 *    mid-sagittal plane (x to -x at heading 0), the left goal becoming the
 *    right's, on the left-right symmetric body.
 * 3. The boxing guard places both gloves elsewhere than the open guard.
 * 4. Holding only the left arm claims only that arm.
 * 5. Refusals: a window that does not close after it opens (axis `to`), and
 *    no arm named (axis `sides`).
 * 6. The same props twice give the same goals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the rigid ride, the mirror, the styles, the held arms and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the guard's part on the entry base and samples the act's arm goals.
 * @evidence contracts/development/testing.md#independent-expectations Each expectation is the first guard's goals under the stated rigid motion or reflection, never a stored output.
 */
export async function test_motions_authoring_guard_hold(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function goals(
    context: IAutoMovieMotionHumanActionContext<object>,
    props: Pick<IAutoMovieMotionHumanGuard.IHold, "lead" | "style"> = {},
  ): Partial<Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal>> {
    const phases: IAutoMovieMotionHumanPhases<"hold" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "hold", length: 0.5, event: false }],
      });
    const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanGuard.hold(context, {
          phases,
          from: "start",
          to: "end",
          lead: "left",
          ...props,
        }),
      ],
    });
    const limbs = plan.posture(phases.duration / 2).limbs;
    return { leftArm: limbs.leftArm, rightArm: limbs.rightArm };
  }
  const here: IAutoMovieMotionHumanActionContext<object> = motionActionContext(body, {});
  const first = goals(here);

  // A rigid motion: 90 degrees about +Y, then 1 m along +X.
  const at: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const there: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { at, yaw: 90 },
  );
  const moved = goals(there);
  const turn = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90);
  const rigid = (p: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(at, AutoMovieEngineQuaternion.rotateVector(turn, p));
  // Forward kinematics of the turned body in binary64: 1e-9 m.
  TestValidator.predicate(
    "the guard rides the body's rigid motion",
    (["leftArm", "rightArm"] as const).every(
      (arm): boolean =>
        vclose(moved[arm]!.point, rigid(first[arm]!.point), 1e-9) &&
        vclose(moved[arm]!.bend, rigid(first[arm]!.bend), 1e-9),
    ),
  );

  const mirrored = goals(here, { lead: "right" });
  const reflect = (p: IAutoMovieVector3): IAutoMovieVector3 => ({ x: -p.x, y: p.y, z: p.z });
  // The fixture body is left-right symmetric to its recorded precision.
  TestValidator.predicate(
    "leading with the other hand mirrors the guard",
    vclose(mirrored.rightArm!.point, reflect(first.leftArm!.point), 1e-6) &&
      vclose(mirrored.leftArm!.point, reflect(first.rightArm!.point), 1e-6),
  );

  const boxing = goals(here, { style: "boxing" });
  TestValidator.predicate(
    "each style is its own place",
    !vclose(boxing.leftArm!.point, first.leftArm!.point, 1e-6) &&
      !vclose(boxing.rightArm!.point, first.rightArm!.point, 1e-6),
  );

  const phases: IAutoMovieMotionHumanPhases<"hold" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(here, {
      phases: [{ name: "hold", length: 0.5, event: false }],
    });
  const single = AutoMovieMotionHumanGuard.hold(here, {
    phases,
    from: "start",
    to: "end",
    sides: ["left"],
  });
  TestValidator.predicate(
    "holding one arm claims only that arm",
    single.primitives.length === 1 &&
      single.primitives[0]!.channels.length === 1 &&
      single.primitives[0]!.channels[0] === "leftArm",
  );

  const refused = (task: () => unknown, axis: string): boolean => {
    try {
      task();
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis
      );
    }
  };
  TestValidator.predicate(
    "refusals name their axes",
    refused(
      () => AutoMovieMotionHumanGuard.hold(here, { phases, from: "end", to: "start" }),
      "to",
    ) &&
      refused(
        () => AutoMovieMotionHumanGuard.hold(here, { phases, from: "start", to: "end", sides: [] }),
        "sides",
      ),
  );

  TestValidator.predicate(
    "the same props give the same goals",
    JSON.stringify(goals(here)) === JSON.stringify(first),
  );
}
