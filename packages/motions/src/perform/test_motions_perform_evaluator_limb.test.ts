import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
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
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedCurve } from "../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * `AutoMovieMotionHumanEvaluator.prepareRead` closes limbs on their frames and aims
 * chains.
 *
 * Scenarios, on an average man and a small woman:
 *
 * 1. Both ankles stay on fixed world places while the root lowers and the trunk
 *    leans, at every frame.
 * 2. A wrist stays on its place in a live input that moves, at every frame,
 *    whatever its swivel and twist.
 * 3. Every written joint lies in the body's range at every frame.
 * 4. A read of one leg preserves its full-read angles and leaves the arm at
 *    projected rest, with its wrist away from the live target.
 * 5. A target out of reach leaves the leg straight toward it.
 * 6. A head aimed at an input points at it.
 */
export async function test_motions_perform_evaluator_limb(): Promise<void> {
  for (const name of humanFixture.NAMES)
    closes(name, await humanFixtureBody(name));
}

function closes(name: string, body: IAutoMovieMotionHumanBody): void {
  function rest(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return body.rest[AutoMovieEngineBoneIndex[bone]]!;
  }
  const reach: number = body.measure.upperArm + body.measure.forearm;
  const shoulder: IAutoMovieVector3 = rest("rightUpperArm");
  const inputs: IAutoMovieMotionHumanPrepared["inputs"] = [
    { name: "tray", target: { type: "root", entity: "tray" } },
  ];
  const motion: IAutoMovieMotionHumanPrepared = {
    ...preparedMotion.of([
      {
        type: "root",
        start: 0,
        end: 1,
        position: preparedCurve.line(1, [0, 0, 0], [0, -0.12, 0.02]),
        rotation: preparedCurve.yaw(1, 0),
      },
      {
        type: "joint",
        bone: "chest",
        start: 0,
        end: 1,
        blend: "replace",
        angles: preparedCurve.line(1, [0, 0, 0], [20, 0, 0]),
      },
      planted(rest("leftFoot"), "leftLeg"),
      planted(rest("rightFoot"), "rightLeg"),
      {
        type: "limb",
        limb: "rightArm",
        start: 0,
        end: 1,
        input: "tray",
        source: 0,
        position: preparedCurve.held(0, 0, 0.02),
        rotation: preparedCurve.yaw(1, 0),
        swivel: preparedCurve.line(1, [0], [0.1]),
        twist: preparedCurve.line(1, [0], [0.3]),
      },
    ]),
    inputs,
  };
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  function bonesAt(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBones {
    return body.poseResolution.resolveMap(display(posture));
  }
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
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
  for (let frame: number = 0; frame < 30; ++frame) {
    const seconds: number = frame / 30;
    const sample: IAutoMovieMotionFrameSample = tray(seconds);
    const posture: IAutoMovieMotionHumanPosture = read(seconds, [sample]);
    const bones: IAutoMovieResolvedBones = bonesAt(posture);
    const label: string = `${name} at ${seconds.toFixed(3)} s`;
    for (const foot of ["leftFoot", "rightFoot"] as const)
      near(
        `${label}: ${foot}`,
        bones[AutoMovieEngineBoneIndex[foot]]!.worldPosition,
        rest(foot),
      );
    const target: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      sample.transform.position,
      { x: 0, y: 0, z: 0.02 },
    );
    near(
      `${label}: wrist`,
      bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      target,
    );
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[])
      TestValidator.predicate(
        `${label}: ${bone} in range`,
        past(body, bone, posture.joints[bone]!) <=
          AutoMovieEngineFilmTolerance.RANGE,
      );
    const leg: IAutoMovieMotionHumanPosture =
      read(seconds, [sample], ["leftLeg"]);
    for (const bone of ["leftUpperLeg", "leftLowerLeg", "leftFoot"] as const)
      TestValidator.predicate(
        `${label}: ${bone} read alone`,
        leg.joints[bone]!.every((angle: number, axis: number): boolean =>
          nclose(angle, posture.joints[bone]![axis]!),
        ),
      );
    for (const bone of [
      "rightUpperArm",
      "rightLowerArm",
      "rightHand",
    ] as const) {
      const restAngles: IAutoMovieJointPose = body.projection.values(
        bone,
        0,
        0,
        0,
      );
      const angles: readonly [number, number, number] = leg.joints[bone]!;
      TestValidator.predicate(
        `${label}: ${bone} stays at projected rest`,
        nclose(angles[0], restAngles.flexion ?? 0) &&
          nclose(angles[1], restAngles.abduction ?? 0) &&
          nclose(angles[2], restAngles.twist ?? 0),
      );
    }
    TestValidator.predicate(
      `${label}: the unrequested wrist stays away from the target`,
      AutoMovieEngineVector3.distance(
        bonesAt(leg)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        target,
      ) > AutoMovieEngineFilmTolerance.REFINEMENT,
    );
  }

  // Half a metre below the floor, straight under the hip.
  const hip: IAutoMovieVector3 = rest("leftUpperLeg");
  const readLow = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    preparedMotion.of([planted({ ...hip, y: -0.5 }, "leftLeg")]),
  );
  const ankle: IAutoMovieVector3 =
    bonesAt(readLow(0, []))[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  near(`${name}: out of reach, straight toward the target`, ankle, {
    ...hip,
    y: ankle.y,
  });

  const aim: IAutoMovieMotionFrameSample = tray(0.5);
  const head: IAutoMovieResolvedBone = bonesAt(
    AutoMovieMotionHumanEvaluator.prepareRead(body, {
      ...preparedMotion.of([
        {
          type: "aim",
          start: 0,
          end: 1,
          input: "tray",
          source: 0,
          chain: [
            { bone: "neck", weight: 0.5 },
            { bone: "head", weight: 1 },
          ],
          axis: { x: 0, y: 0, z: 1 },
        },
      ]),
      inputs,
    })(0.5, [aim]),
  )[AutoMovieEngineBoneIndex.head]!;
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
          aim.transform.position,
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
    start: 0,
    end: 1,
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
