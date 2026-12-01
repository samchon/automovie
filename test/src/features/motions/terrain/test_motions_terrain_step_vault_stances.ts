import type {
  IAutoMovieMotionHumanStepVault,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";
import { AutoMovieMotionHumanCrossing } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The step-vault template, read through `AutoMovieMotionHumanCrossing`, lays
 * a step vault's four stances: the palm comes down beside both entry feet
 * (`palmBearing`), the stepping foot takes the ledge (`stepBearing`), the
 * through foot lands beyond it (`throughLanded`), and both feet stand at the
 * exit (`vaultStood`), the through foot on the vaulting hand's side.
 *
 * Scenarios, a right-hand vault over a ledge `l` with entry and exit points:
 *
 * 1. The four stances name their events and contacts in order, the left foot
 *    stepping.
 * 2. The ledge, the right exit and the left exit are the authored targets.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines staged palm and foot supports throughout a vault.
 * @evidence contracts/development/testing.md#behavioral-verification Plans a right-hand vault through the public crossing facade with named ledge and entrance and exit fixtures.
 * @evidence contracts/development/testing.md#independent-expectations The right-hand-side foot passes through and the left steps, so each stance's contact order and targets follow from the authored route.
 */
export function test_motions_terrain_step_vault_stances(): void {
  function point(z: number): IAutoMovieMotionHumanStepVault.ITarget {
    return { kind: "point", frame: "world", at: { x: 0, y: 0, z } };
  }
  const route: IAutoMovieMotionHumanStepVault = {
    hand: "right",
    entry: { left: point(0), right: point(0.1) },
    palm: { kind: "prop", subject: "l", point: "top" },
    step: { kind: "prop", subject: "l", point: "edge" },
    exit: { left: point(1), right: point(1.1) },
  };
  const support: IAutoMovieMotionHumanSupport.IParams =
    AutoMovieMotionHumanCrossing.stepVaultSupport(route);
  TestValidator.equals(
    "the stances",
    support.stances.map(
      (s: IAutoMovieMotionHumanSupport.IStance): unknown[] => [
        s.event,
        s.contacts.map(
          (c: IAutoMovieMotionHumanSupport.IContact): string => c.part,
        ),
      ],
    ),
    [
      ["palmBearing", ["rightFoot", "leftFoot", "rightHand"]],
      ["stepBearing", ["rightFoot", "rightHand", "leftFoot"]],
      ["throughLanded", ["rightFoot", "rightHand", "leftFoot"]],
      ["vaultStood", ["rightFoot", "leftFoot"]],
    ],
  );
  TestValidator.equals(
    "the targets",
    [
      support.stances[1]!.contacts[2]!.target,
      support.stances[2]!.contacts[0]!.target,
      support.stances[3]!.contacts[1]!.target,
    ],
    [route.step, route.exit.right, route.exit.left],
  );
}
