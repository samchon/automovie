import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPerformance,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * Bind and project custom hand geometry through the public readers.
 *
 * Scenarios:
 *
 * 1. Grip and fist sockets project on a canonical pose.
 * 2. A remapped index tip follows the declared digit bone on a posed rig.
 * 3. Sparse world bones turn the digit normal and hand forward independently.
 * 4. A missing digit slot refuses when read.
 * 5. A performance binds the subject and prepares its bone demand once.
 * 6. An unknown performer or missing digit geometry refuses at preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers socket projection, a remapped region and refusals at preparation and sampling.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public readers with custom body frames and a typed view supplying timed bone transforms. Observes its subject binding, bone demand and samples.
 * @evidence contracts/development/testing.md#independent-expectations A quarter turn about Z maps (x, y, z) to (-y, x, z). A half turn about Y negates X and Z. At 0.75 s, the displayed digit origin moves 0.75 m along world X.
 */
export async function test_motions_authoring_hand_frame(): Promise<void> {
  const stored: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const grip: IAutoMovieHumanoidSurfaces.IFrame = {
    bone: "rightHand",
    point: { x: 0.03, y: 0.02, z: 0.01 },
    normal: { x: 1, y: 0, z: 0 },
    forward: { x: 0, y: 1, z: 0 },
  };
  const fist: IAutoMovieHumanoidSurfaces.IFrame = {
    bone: "rightHand",
    point: { x: 0.06, y: -0.01, z: 0.02 },
    normal: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  };
  const tip: IAutoMovieHumanoidSurfaces.IFrame = {
    bone: "rightMiddleDistal",
    point: { x: 0.01, y: -0.02, z: 0.03 },
    normal: { x: 0, y: 0, z: 1 },
  };
  const body: IAutoMovieMotionHumanBody = {
    ...stored,
    surfaces: {
      sockets: {
        ...stored.surfaces.sockets,
        gripRight: grip,
        fistRight: fist,
        palmRight: {
          ...stored.surfaces.sockets.palmRight,
          normal: { x: 0, y: 1, z: 0 },
        },
      },
      regions: { ...stored.surfaces.regions, indexTipRight: tip },
    },
  };
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: {
      translation: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    },
    joints: [],
  };
  const handRest: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.rightHand]!;
  const middleRest: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.rightMiddleDistal]!;
  expectFrame(
    "grip socket on a canonical pose",
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip")(pose),
    {
      point: {
        x: 0.98 - handRest.y,
        y: 2.03 + handRest.x,
        z: 3.01 + handRest.z,
      },
      normal: { x: 0, y: 1, z: 0 },
      forward: { x: -1, y: 0, z: 0 },
    },
  );
  expectFrame(
    "fist socket on a canonical pose",
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "fist")(pose),
    {
      point: {
        x: 1.01 - handRest.y,
        y: 2.06 + handRest.x,
        z: 3.02 + handRest.z,
      },
      normal: { x: -1, y: 0, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
    },
  );
  expectFrame(
    "index tip carried by the middle digit on a canonical pose",
    AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      "right",
      "indexTip",
      "fist",
    )(pose),
    {
      point: {
        x: 1.02 - middleRest.y,
        y: 2.01 + middleRest.x,
        z: 3.03 + middleRest.z,
      },
      normal: { x: 0, y: 0, z: 1 },
      forward: { x: -1, y: 0, z: 0 },
    },
  );

  const incompleteRest: (IAutoMovieVector3 | undefined)[] = body.rest.slice();
  incompleteRest[AutoMovieEngineBoneIndex.rightMiddleDistal] = undefined;
  const incomplete: IAutoMovieMotionHumanBody = {
    ...body,
    rest: incompleteRest,
  };
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.rightHand] = {
    bone: "rightHand",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 4, y: 5, z: 6 },
    worldRotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
  };
  const readTip: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOf> =
    AutoMovieMotionHumanHandFrame.prepareOf(body, "right", "indexTip");
  TestValidator.predicate(
    "the sparse world reader refuses a missing digit slot",
    throwsError(() => readTip(bones)),
  );
  const digit: IAutoMovieResolvedBone = {
    bone: "rightMiddleDistal",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 7, y: 8, z: 9 },
    worldRotation: { x: 0, y: 1, z: 0, w: 0 },
  };
  bones[AutoMovieEngineBoneIndex.rightMiddleDistal] = digit;
  const atOrigin: IAutoMovieMotionHumanHand.IFrame = {
    point: { x: 6.99, y: 7.98, z: 8.97 },
    normal: { x: 0, y: 0, z: -1 },
    forward: { x: -1, y: 0, z: 0 },
  };
  expectFrame("index tip on sparse world bones", readTip(bones), atOrigin);

  let bindings: number = 0;
  let demands: number = 0;
  let samples: number = 0;
  const performance: Pick<
    IAutoMovieMotionHumanPerformance.IView,
    "preparePerformer"
  > = {
    preparePerformer(
      subject: string,
    ): IAutoMovieMotionHumanPerformance.IDisplayedPerformer {
      if (subject !== "reader" && subject !== "incomplete")
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: "performer",
          value: subject,
          reason: `the performance has no performer named ${subject}`,
          fix: 'use the "reader" performer',
        });
      ++bindings;
      return {
        body: subject === "reader" ? body : incomplete,
        prepareBones(
          requested?: readonly AutoMovieHumanoidBone[],
        ): (t: number) => IAutoMovieResolvedBones {
          ++demands;
          TestValidator.equals(
            "the performance demand names the hand and the remapped digit bone",
            requested,
            ["rightHand", "rightMiddleDistal"],
          );
          return (t: number): IAutoMovieResolvedBones => {
            ++samples;
            const displayed: (IAutoMovieResolvedBone | undefined)[] =
              bones.slice();
            displayed[AutoMovieEngineBoneIndex.rightMiddleDistal] = {
              ...digit,
              worldPosition: { x: 7 + t, y: 8, z: 9 },
            };
            return displayed;
          };
        },
      };
    },
  };
  const readAt: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareAt> =
    AutoMovieMotionHumanHandFrame.prepareAt(
      performance,
      "reader",
      "right",
      "indexTip",
    );
  TestValidator.equals("subject bindings at preparation", bindings, 1);
  TestValidator.equals("bone demands at preparation", demands, 1);
  TestValidator.equals("bone samples at preparation", samples, 0);
  const later: IAutoMovieMotionHumanHand.IFrame = {
    ...atOrigin,
    point: { x: 7.74, y: 7.98, z: 8.97 },
  };
  expectFrame("the later displayed index tip", readAt(0.75), later);
  expectFrame(
    "the displayed index tip at the film origin",
    readAt(0),
    atOrigin,
  );
  expectFrame("the repeated later displayed index tip", readAt(0.75), later);
  TestValidator.equals("three reads use one subject binding", bindings, 1);
  TestValidator.equals("three reads use one bone demand", demands, 1);
  TestValidator.equals("three reads use three bone samples", samples, 3);
  TestValidator.predicate(
    "missing digit geometry is refused before requesting bones",
    throwsError(
      () =>
        AutoMovieMotionHumanHandFrame.prepareAt(
          performance,
          "incomplete",
          "right",
          "indexTip",
        ),
      "Cannot prepare right indexTip: missing rightMiddleDistal bone",
    ),
  );
  TestValidator.equals("the refused surface requests no bones", demands, 1);
  TestValidator.predicate(
    "the performance binder refuses an unknown subject by name",
    throwsError(
      () =>
        AutoMovieMotionHumanHandFrame.prepareAt(
          performance,
          "absent",
          "right",
          "grip",
        ),
      "no performer named absent",
    ),
  );
}

/** Compare each world-frame field within absolute component error. */
function expectFrame(
  name: string,
  frame: IAutoMovieMotionHumanHand.IFrame,
  expected: IAutoMovieMotionHumanHand.IFrame,
): void {
  const eps: number = 1e-9;
  TestValidator.predicate(
    `${name} point`,
    vclose(frame.point, expected.point, eps),
  );
  TestValidator.predicate(
    `${name} normal`,
    vclose(frame.normal, expected.normal, eps),
  );
  TestValidator.predicate(
    `${name} forward`,
    vclose(frame.forward, expected.forward, eps),
  );
}
