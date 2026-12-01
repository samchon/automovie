import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanWork,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixture } from "../../internal/fixtures/humanFixture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { preparedCurve } from "../../internal/prepared/preparedCurve";
import { preparedMotion } from "../../internal/prepared/preparedMotion";

/**
 * `AutoMovieMotionHumanEvaluator.sample` closes limbs on their frames and aims
 * chains, without a solve.
 *
 * Scenarios, on an average man and a small woman:
 *
 * 1. Both ankles stay on fixed world places while the root lowers and the trunk
 *    leans, at every frame.
 * 2. A wrist stays on its place in a live input that moves, at every frame,
 *    whatever its swivel and twist.
 * 3. Every written joint lies in the body's range at every frame.
 * 4. A read of one leg equals the whole read there, and no solve is made.
 * 5. A target out of reach leaves the leg straight toward it.
 * 6. A head aimed at an input points at it.
 */
export async function test_motions_perform_evaluator_limb(): Promise<void> {
  for (const name of humanFixture.NAMES)
    closes(name, await humanFixtureBody(name));
}

function closes(name: string, body: IAutoMovieMotionHumanBody): void {
  function rest(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return body.rest.get(bone)!;
  }
  const reach: number = body.measure.upperArm + body.measure.forearm;
  const shoulder: IAutoMovieVector3 = rest("rightUpperArm");
  const work: IAutoMovieMotionHumanWork[] = [];
  const motion: IAutoMovieMotionHumanPrepared = preparedMotion.of([
    {
      type: "root",
      from: 0,
      to: 1,
      position: preparedCurve.line(1, [0, 0, 0], [0, -0.12, 0.02]),
      rotation: preparedCurve.yaw(1, 0),
    },
    {
      type: "joint",
      bone: "chest",
      from: 0,
      to: 1,
      blend: "replace",
      angles: preparedCurve.line(1, [0, 0, 0], [20, 0, 0]),
    },
    planted(rest("leftFoot"), "leftLeg"),
    planted(rest("rightFoot"), "rightLeg"),
    {
      type: "limb",
      limb: "rightArm",
      from: 0,
      to: 1,
      input: "tray",
      position: preparedCurve.held(0, 0, 0.02),
      rotation: preparedCurve.yaw(1, 0),
      swivel: preparedCurve.line(1, [0], [0.1]),
      twist: preparedCurve.line(1, [0], [0.3]),
    },
  ]);
  function tray(seconds: number): IAutoMovieMotionFrameSample {
    return {
      transform: {
        position: {
          x: shoulder.x - reach * (0.35 + 0.1 * seconds),
          y: shoulder.y - 0.1 * seconds,
          z: shoulder.z + reach * 0.5,
        },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      velocity: ZERO,
      angularVelocity: ZERO,
      acceleration: ZERO,
    };
  }
  function read(
    seconds: number,
    moved: IAutoMovieMotionHumanPrepared,
  ): IAutoMovieMotionHumanPosture {
    return AutoMovieMotionHumanEvaluator.sample({
      motion: moved,
      body,
      seconds,
      inputs: { tray: tray(seconds) },
      work: (done: IAutoMovieMotionHumanWork): void => {
        work.push(done);
      },
    });
  }
  for (let frame: number = 0; frame <= 30; ++frame) {
    const seconds: number = frame / 30;
    const posture: IAutoMovieMotionHumanPosture = read(seconds, motion);
    const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      placed(body, posture);
    const label: string = `${name} at ${seconds.toFixed(3)} s`;
    for (const foot of ["leftFoot", "rightFoot"] as const)
      near(`${label}: ${foot}`, bones.get(foot)!.worldPosition, rest(foot));
    near(
      `${label}: wrist`,
      bones.get("rightHand")!.worldPosition,
      AutoMovieEngineVector3.add(tray(seconds).transform.position, {
        x: 0,
        y: 0,
        z: 0.02,
      }),
    );
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[])
      TestValidator.predicate(
        `${label}: ${bone} in range`,
        past(body, bone, posture.joints[bone]!) <=
          AutoMovieEngineFilmTolerance.RANGE,
      );
    const leg: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanEvaluator.sample({
        motion,
        body,
        seconds,
        channels: ["leftLeg"],
        inputs: { tray: tray(seconds) },
      });
    for (const bone of ["leftUpperLeg", "leftLowerLeg", "leftFoot"] as const)
      TestValidator.equals(
        `${label}: ${bone} read alone`,
        leg.joints[bone],
        posture.joints[bone],
      );
    TestValidator.equals(
      `${label}: the arm is not read with the leg`,
      leg.joints.rightUpperArm,
      undefined,
    );
  }
  TestValidator.equals(`${name}: nothing is solved`, work.length, 0);

  // Half a metre below the floor, straight under the hip.
  const hip: IAutoMovieVector3 = rest("leftUpperLeg");
  const ankle: IAutoMovieVector3 = placed(
    body,
    read(
      0,
      preparedMotion.of([planted({ ...hip, y: -0.5 }, "leftLeg")]),
    ),
  ).get("leftFoot")!.worldPosition;
  near(
    `${name}: out of reach, straight toward the target`,
    ankle,
    { ...hip, y: ankle.y },
  );

  const head: IAutoMovieResolvedBone = placed(
    body,
    read(
      0.5,
      preparedMotion.of([
        {
          type: "aim",
          from: 0,
          to: 1,
          input: "tray",
          bones: ["neck", "head"],
          weights: [0.5, 1],
          axis: { x: 0, y: 0, z: 1 },
        },
      ]),
    ),
  ).get("head")!;
  TestValidator.predicate(
    `${name}: the head points at its input`,
    AutoMovieEngineVector3.distance(
      AutoMovieEngineQuaternion.rotateVector(head.worldRotation, {
        x: 0,
        y: 0,
        z: 1,
      }),
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          tray(0.5).transform.position,
          head.worldPosition,
        ),
      ),
    ) <=
      (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
  );
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A leg's ankle held at a world place, its foot flat. */
function planted(
  ankle: IAutoMovieVector3,
  limb: AutoMovieHumanLimb,
): IAutoMovieMotionHumanPreparedTrack {
  return {
    type: "limb",
    limb,
    from: 0,
    to: 1,
    position: preparedCurve.held(ankle.x, ankle.y, ankle.z),
    rotation: preparedCurve.yaw(1, 0),
    swivel: preparedCurve.held(0),
    twist: preparedCurve.held(0),
  };
}

/** How far a joint lies past the body's range, degrees. */
function past(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  angles: readonly [number, number, number],
): number {
  const kept: IAutoMovieJointPose = body.projection.values(bone, ...angles);
  return Math.max(
    Math.abs((kept.flexion ?? 0) - angles[0]),
    Math.abs((kept.abduction ?? 0) - angles[1]),
    Math.abs((kept.twist ?? 0) - angles[2]),
  );
}

/** The displayed posture's bones. */
function placed(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  const pose: IAutoMoviePose = AutoMovieMotionHumanPosture.display(
    body,
    posture,
  );
  return new Map(
    AutoMovieEngineKinematics.resolvePose(
      pose,
      body.skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    ).map(
      (
        bone: IAutoMovieResolvedBone,
      ): readonly [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [
        bone.bone,
        bone,
      ],
    ),
  );
}

/** Two points within the film's refinement of one another. */
function near(
  title: string,
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
): void {
  const miss: number = AutoMovieEngineVector3.distance(actual, expected);
  TestValidator.predicate(
    `${title} (${(miss * 1000).toFixed(3)} mm)`,
    miss <= AutoMovieEngineFilmTolerance.REFINEMENT,
  );
}
