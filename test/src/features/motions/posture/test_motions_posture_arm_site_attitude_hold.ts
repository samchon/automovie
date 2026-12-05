import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_ARM_TRAJECTORY_ROTATION } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_ROTATION";
import { prepareHumanArmTrajectoryEvaluate } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import {
  preparePinnedHumanArmContact,
} from "../../../../../packages/motions/src/internal/arm-contact/preparePinnedHumanArmContact";
import { preparePlaceHumanArm } from "../../../../../packages/motions/src/internal/arm-placement/preparePlaceHumanArm";
import { armTrajectoryReading as fixture } from "../../internal/armTrajectoryReading";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/ISite";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IEvaluation";

/**
 * A site's rotation is held exactly only where its goal declares a freedom
 * (`IAutoMovieHumanLimbGoal.freedom`). A goal with none states the rotation as
 * a strong preference: the arm planner weighs the hand's turn off it in the
 * objective and never fails a waypoint on it, so a wrist its range clamps a few
 * degrees off the asked attitude still holds the contact. A declared freedom,
 * `fixed` included, fails the waypoint once the swing left after its free turns
 * passes `HumanArmTrajectoryTerms.TURN`, in the evaluation and in the swivel
 * circle's hold alike.
 *
 * The straight reading arm's contact lands on the site's point at its rest
 * coordinates, so the asked rotation, the hand's turned 5 degrees about one of
 * its own axes, is the only difference from a met site. The angle is read by
 * cos of a quaternion dot, about 1e-6 degrees of rounding, so the objective's
 * squared-angle weight is compared to 1e-3.
 *
 * Scenarios:
 *
 * 1. The defect class it closes, failing before: a site that declares no
 *    freedom and asks a rotation 5 degrees off the hand fails no waypoint, and
 *    the swivel circle's hold accepts the frame.
 * 2. The same site declaring `fixed` fails exactly that waypoint, naming the
 *    hand's 5.00-degree turn, and the circle's hold refuses the frame.
 * 3. A slab freeing the turn about that axis absorbs it: no waypoint fails and
 *    the hold accepts.
 * 4. With or without a freedom, the turn is weighed: the objective rises by
 *    `HUMAN_ARM_TRAJECTORY_ROTATION` times the squared turn over the met
 *    site.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States which sites hold their rotation exactly, which only weigh it, and the reading the cases share.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates one arm against the same site without a freedom, fixed and with a slab, and reads the evaluation and the swivel circle's hold.
 * @evidence contracts/development/testing.md#independent-expectations The turn is built into the asked rotation (5 degrees about the hand's own axis), so the failing waypoint, the named angle and the objective's rise follow from that construction.
 */
export async function test_motions_posture_arm_site_attitude_hold(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(
    body,
    "left",
  );
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
    setup,
    0,
    [],
  );
  const hand: IAutoMovieQuaternion = preparePlaceHumanArm(setup, false)(frame)(
    fixture.zero(),
  ).hand;
  const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const TURNED: number = 5;
  TestValidator.predicate(
    "the asked turn is past the planner's tolerance",
    TURNED > AutoMovieEngineRomTolerance,
  );

  function read(
    rotation: IAutoMovieQuaternion,
    freedom: IAutoMovieMotionContactFreedom | undefined,
  ): IReading {
    const site: IHumanArmTrajectoryModelSite = {
      point: fixture.point(0),
      contact: fixture.point(0),
      disc: 1 / 64,
      rotation,
      ...(freedom === undefined ? {} : { freedom }),
    };
    const context: IHumanArmTrajectoryModelContext = {
      ...fixture.context(
        [setup],
        [[frame, frame, frame]],
        [0, 1 / 4, 3 / 4],
        false,
      ),
      sites: [[undefined, site, undefined]],
    };
    const coordinates: number[][][] = [
      [fixture.zero(), fixture.zero(), fixture.zero()],
    ];
    return {
      evaluation: prepareHumanArmTrajectoryEvaluate(context)(coordinates),
      pinned: preparePinnedHumanArmContact(context, 0, 1)(fixture.zero()),
    };
  }
  const asked: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    hand,
    AutoMovieEngineQuaternion.prepareAxisAngle(axis)(TURNED),
  );

  // 1. No freedom: the turn is weighed, never failed.
  const weighed: IReading = read(asked, undefined);
  TestValidator.equals(
    "a site without a freedom fails no waypoint on its rotation",
    weighed.evaluation.failing,
    [false, false, false],
  );
  TestValidator.predicate(
    "the swivel circle holds a site without a freedom",
    weighed.pinned,
  );

  // 2. Fixed: the turn fails exactly the site's waypoint.
  const fixed: IReading = read(asked, { type: "fixed" });
  TestValidator.equals(
    "a fixed site fails its waypoint on the turn",
    fixed.evaluation.failing,
    [false, true, false],
  );
  TestValidator.predicate(
    "the fixed site's failure names the hand's turn",
    fixed.evaluation.worst.what.includes(
      `the hand turned ${TURNED.toFixed(2)}° off its site's attitude at 0.250 s`,
    ),
  );
  TestValidator.predicate(
    "the swivel circle refuses the fixed site's frame",
    fixed.pinned === false,
  );

  // 3. A slab about the turned axis frees the turn.
  const slab: IReading = read(asked, { type: "slab", normal: axis });
  TestValidator.equals(
    "a slab freeing the turn fails no waypoint",
    slab.evaluation.failing,
    [false, false, false],
  );
  TestValidator.predicate("the swivel circle holds the slab", slab.pinned);

  // 4. The turn is weighed in the objective with or without a freedom.
  const met: IReading = read(hand, undefined);
  const rise: number = HUMAN_ARM_TRAJECTORY_ROTATION * TURNED * TURNED;
  TestValidator.predicate(
    "the objective weighs the turn without a freedom",
    nclose(weighed.evaluation.objective - met.evaluation.objective, rise, 1e-3),
  );
  TestValidator.predicate(
    "the objective weighs the same turn on a fixed site",
    nclose(fixed.evaluation.objective - met.evaluation.objective, rise, 1e-3),
  );
}

/** One evaluation of the arm and its swivel circle's hold at the site. */
interface IReading {
  /** The arm's evaluation over the three waypoints. */
  evaluation: IHumanArmTrajectoryModelEvaluation;

  /** Whether the swivel circle holds the site's frame at its waypoint. */
  pinned: boolean;
}
