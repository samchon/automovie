import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { prepareHumanArmTrajectoryEvaluate } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import {
  prepareHumanArmTrajectoryInvalid,
} from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryInvalid";
import { preparePlaceHumanArm } from "../../../../../packages/motions/src/internal/arm-placement/preparePlaceHumanArm";
import { armTrajectoryReading as fixture } from "../../internal/armTrajectoryReading";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import type { ISite as IHumanArmTrajectoryModelSite } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/ISite";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IEvaluation";

/**
 * The bind rotations are identities and all geometry is collinear. Budget 64
 * binary64 rounding units at the one-metre scale for the FK, the two distance
 * readings, and their sums, converted to millimetres.
 */
const MERIT_ROUNDING_MM: number = 64 * 1000 * Number.EPSILON;

/**
 * At 0.25 s, a straight held arm has a contact-site miss, a harder task point
 * miss, and two directed clearance violations. Clearance is sampled only at
 * requested waypoints. A task point is checked at its own time regardless of
 * that mask. A forward clearance certificate still leaves a reverse collision
 * to check, and an approach state omits the hold's task.
 *
 * Scenarios:
 *
 * 1. Compare the held, masked and approaching reads of the same two directed
 *    clearance pairs and task points.
 * 2. Change only the fifth knot's wrist angle. The first interior edge keeps its
 *    endpoint chord, but the material encounter between them clears.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains timed hold and task misses, directed clearance masks and certification, and remote-knot material recomputation.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates one arm with and without a clearance mask and certificate, then changes only the distant wrist knot.
 * @evidence contracts/development/testing.md#independent-expectations Independent miss magnitudes determine merit and the forward pair diagnostic. Reverse collision remains after forward certification and the later wrist turn removes only the material encounter.
 */
export async function test_motions_posture_arm_model_evaluation(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(
    body,
    "left",
  );
  const empty: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
    setup,
    0,
    [],
  );
  const hold: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
    setup,
    0,
    [1 / 128],
    1 / 16,
  );
  const obstacle: number = body.tangle.parts.length;
  hold.shapes = [
    {
      bone: "fixture:external",
      part: obstacle,
      pose: {
        position: fixture.point(-5 / 64),
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      shape: fixture.sphere(1 / 8),
      centre: fixture.point(-5 / 64),
      radius: 1 / 8,
    },
  ];
  hold.body = [
    {
      point: fixture.point(3 / 64),
      part: obstacle,
      corner: 0,
      bone: "fixture:external",
    },
  ];
  const site: IHumanArmTrajectoryModelSite = {
    point: fixture.point(1 / 32),
    contact: fixture.point(0),
    disc: 1 / 64,
    rotation: AutoMovieEngineQuaternion.identity(),
    limits: [{ contact: fixture.point(1 / 16), bound: 1 / 128 }],
  };
  const context: IHumanArmTrajectoryModelContext = {
    ...fixture.context(
      [setup],
      [[empty, hold, empty]],
      [0, 1 / 4, 3 / 4],
      false,
    ),
    sites: [[undefined, site, undefined]],
  };
  const coordinates: number[][][] = [
    [fixture.zero(), fixture.zero(), fixture.zero()],
  ];
  const siteShort: number = 1000 * (1 / 32 - 1 / 64);
  const limitShort: number = 1000 * (1 / 32 - 1 / 128) + 1;
  const forwardShort: number = 1000 * (1 / 8 - 5 / 64 - 1 / 128);
  const reverseShort: number = 1000 * (1 / 16 - 3 / 64);

  const read = prepareHumanArmTrajectoryEvaluate(context, [false, true, false])(
    coordinates,
  );
  TestValidator.equals("only the timed hold fails", read.failing, [
    false,
    true,
    false,
  ]);
  TestValidator.equals(
    "forward clearance dominates the timed placement",
    {
      term: read.worst.term,
      axis: read.worst.axis,
      at: read.worst.at,
      placement: read.placement.term,
    },
    { term: "probe", axis: "region", at: 1, placement: "probe" },
  );
  TestValidator.predicate(
    "the forward diagnostic names the displaced time and pair",
    read.worst.what.includes("fixture:external") &&
      read.worst.what.includes("0.250 s") &&
      nclose(read.worst.value, forwardShort, MERIT_ROUNDING_MM),
  );
  TestValidator.predicate(
    "merit counts the forward, reverse and two task misses",
    nclose(
      read.violation,
      forwardShort + reverseShort + siteShort + limitShort,
      MERIT_ROUNDING_MM,
    ),
  );

  const masked = prepareHumanArmTrajectoryEvaluate(context, [
    true,
    false,
    false,
  ])(coordinates);
  TestValidator.equals(
    "excluding hold clearance keeps the task at its own waypoint",
    {
      term: masked.worst.term,
      axis: masked.worst.axis,
      at: masked.worst.at,
      failing: masked.failing,
      pairs: [
        masked.pairs[0]![1]!.deepest.length,
        masked.pairs[0]![1]!.embedded.length,
      ],
    },
    {
      term: "limit",
      axis: "target",
      at: 1,
      failing: [false, true, false],
      pairs: [0, 0],
    },
  );
  TestValidator.predicate(
    "the masked merit has exactly the site and task shortfalls",
    nclose(masked.worst.value, limitShort, MERIT_ROUNDING_MM) &&
      nclose(masked.violation, siteShort + limitShort, MERIT_ROUNDING_MM),
  );

  const atHold: readonly (readonly number[])[] = [fixture.zero()];
  const unproved = prepareHumanArmTrajectoryInvalid(context)(1).hold(atHold);
  const proved = prepareHumanArmTrajectoryInvalid(context)(1, true).hold(
    atHold,
  );
  const approach = prepareHumanArmTrajectoryInvalid(context)(1, true).approach(
    atHold,
  );
  TestValidator.predicate(
    "validity without a certificate reads the forward pair",
    unproved.what.includes("fixture:external") &&
      nclose(unproved.value, forwardShort, MERIT_ROUNDING_MM),
  );
  TestValidator.predicate(
    "a forward certificate leaves the tighter hold task",
    proved.what.includes("task point") &&
      nclose(proved.value, limitShort, MERIT_ROUNDING_MM),
  );
  TestValidator.predicate(
    "an approach keeps the reverse pair after removing the hold task",
    approach.what.includes("fixture:external") &&
      approach.what.includes("leftHand") &&
      nclose(approach.value, reverseShort, MERIT_ROUNDING_MM),
  );
  readMaterialAfterRemoteKnot(setup);
}

/**
 * A native material encounter takes the entire minimum-jerk curve. Solving the
 * jerk and snap continuity equations on seconds 0 through 4 with only the last
 * angle nonzero gives `q(1.5) / q(4) = 210705 / 2480128`. A 45-degree turn
 * therefore moves the 1/8-m corner by 8.339 mm at the obstacle's centre. The
 * 1.953-mm sphere no longer contains it. The chord on seconds 1 to 2 still
 * crosses the centre, and knot 4 lies beyond its adjacent knots 0 to 3.
 *
 * The wrist travels the same chord in reverse over the next interval. The two
 * witnesses read the live frames in interval order using one curve per
 * evaluation. A mask leaving only the preceding stationary edge builds none.
 */
function readMaterialAfterRemoteKnot(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): void {
  const base: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(
    setup,
    0,
    [0],
  );
  const basis: ReturnType<typeof setup.basis> = setup.basis(
    setup.bones.hand,
    "material witness",
  );
  const corner: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    basis.abduction,
    1 / 8,
  );
  const at: IAutoMovieMotionHumanArmGeometry.IPlaced = preparePlaceHumanArm(
    setup,
    false,
  )(base)(fixture.zero());
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    at.wrist,
    AutoMovieEngineQuaternion.rotateVector(at.hand, corner),
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    at.hand,
    basis.flexion,
  );
  const radius: number = 1 / 512;
  const shape: IAutoMovieMotionHumanArmGeometry.IShape = {
    bone: "chest",
    part: setup.body.tangle.parts.findIndex((part) => part.bone === "chest"),
    pose: { position: centre, rotation: AutoMovieEngineQuaternion.identity() },
    shape: fixture.sphere(radius),
    centre,
    radius,
  };

  /** The wrist translates along its flexion axis and back from seconds 1 to 3. */
  function frame(seconds: number): IAutoMovieMotionHumanArmGeometry.IFrame {
    return {
      ...base,
      bounds: { ...base.bounds, hand: { centre: corner, radius: 0 } },
      parent: {
        ...base.parent,
        position: AutoMovieEngineVector3.addScaled(
          base.parent.position,
          axis,
          (1 / 2 - Math.min(1, Math.abs(seconds - 2))) / 128,
        ),
      },
      shapes: [shape],
      surface: [{ ...base.surface[0]!, point: corner }],
    };
  }
  let preparations: number = 0;
  // Only spline preparation slices this input clock to bind its segments.
  const times: readonly number[] = new Proxy([0, 1, 2, 3, 4], {
    get(target: number[], key: string | symbol, receiver: unknown): unknown {
      if (key === "slice") ++preparations;
      return Reflect.get(target, key, receiver);
    },
  });
  const witnessSeconds: number[] = [];
  let witnessTipReads: number = 0;
  const context: IHumanArmTrajectoryModelContext = {
    ...fixture.context([setup], [times.map(frame)], times, false),
    material: {
      parts: [shape.part],
      frame(_: number, t: number): IAutoMovieMotionHumanArmGeometry.IFrame {
        witnessSeconds.push(t);
        const actual: IAutoMovieMotionHumanArmGeometry.IFrame = frame(t);
        return {
          ...actual,
          get tip(): IAutoMovieVector3 {
            ++witnessTipReads;
            return actual.tip;
          },
        };
      },
    },
  };
  const stillWrist: number[][] = times.map(fixture.zero);
  const turningWrist: number[][] = [...stillWrist];
  turningWrist[4] = fixture.zero();
  turningWrist[4]![6] = 45;
  prepareHumanArmTrajectoryEvaluate(context, [true, true, false, false, false])(
    [stillWrist],
  );
  TestValidator.equals("a stationary edge prepares no curve", preparations, 0);

  const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
    prepareHumanArmTrajectoryEvaluate(context);
  const before: IHumanArmTrajectoryModelEvaluation = evaluate([stillWrist]);
  // Convert the distance rounding bound at the wrist's 1/128 m/s travel speed.
  const timeRounding: number = (128 * MERIT_ROUNDING_MM) / 1000;
  TestValidator.predicate(
    "the material frames are read at the two chord midpoints in order",
    witnessSeconds.length === 2 &&
      nclose(witnessSeconds[0]!, 1.5, timeRounding) &&
      nclose(witnessSeconds[1]!, 2.5, timeRounding),
  );
  TestValidator.equals(
    "two witness intervals prepare one curve",
    preparations,
    1,
  );
  TestValidator.equals(
    "each crossing chord gains its material row",
    [before.swept[0]![1]!.length, before.swept[0]![2]!.length],
    [2, 2],
  );

  const fresh: IHumanArmTrajectoryModelEvaluation = evaluate([turningWrist]);
  const kept: IHumanArmTrajectoryModelEvaluation = evaluate([turningWrist], {
    reading: before,
    laid: [false, false, false, false, true],
  });
  TestValidator.equals(
    "each evaluation prepares its own curve",
    preparations,
    3,
  );
  TestValidator.equals(
    "a remote turn clears only the native material encounter",
    [before.swept[0]![1]!.length, fresh.swept[0]![1]!.length],
    [2, 1],
  );
  TestValidator.equals(
    "retaining the first interior edge still recomputes its material",
    kept.swept[0]![1]!.length,
    fresh.swept[0]![1]!.length,
  );
  TestValidator.equals(
    "material witnesses leave the unrelated axis tip unread",
    witnessTipReads,
    0,
  );
}
