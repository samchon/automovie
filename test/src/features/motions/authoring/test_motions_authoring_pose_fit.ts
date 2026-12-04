import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSurface,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBalance,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_BODY_FIT_TOLERANCE } from "../../../../../packages/motions/src/internal/body-fit/HUMAN_BODY_FIT_TOLERANCE";
import { prepareHumanFootOffset } from "../../../../../packages/motions/src/posture/internal/prepareHumanFootOffset";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * `AutoMovieMotionHumanPose.fit` fits one static whole-body posture to its
 * holds, its measured included angles and its centre of mass together.
 *
 * On a trained m-average performer standing at the origin facing +Z, the
 * holds being both soles where the entry stands them and the angle the left
 * knee's opening (hip, knee, ankle):
 *
 * Scenarios:
 *
 * 1. A knee range of 150° with no scatter: both soles lie on their hold
 *    frames' origins and the knee opens to 150°, each within the fit's own
 *    acceptance precision (`HumanBodyFit.TOLERANCE`, imported); the draw is
 *    reported under its key with the value fitted.
 * 2. With a centre row 3 cm behind the feet's midpoint: the centre of mass
 *    read by `AutoMovieMotionHumanBalance.centre` lies 3 cm behind it along
 *    the heading, within the same precision.
 * 3. With a 6 % scatter on the knee: two seeds draw two different knees,
 *    each fitted at its drawn value; the same seed replays the same posture.
 * 4. Refusals: no hold (`parameter`, axis `holds`); soles 3 m apart (`reach`,
 *    axis `holds[i]`); a knee opening of 10° that the leg's range forbids
 *    (`parameter`, axis `angles[0].degrees`). The refusals are the same under
 *    every seed.
 * 5. The same props twice give the same posture.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the holds, the angle, the centre, the draws and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public fit and reads the fitted posture's bones and centre through public readers.
 * @evidence contracts/development/testing.md#independent-expectations Each expectation is the hold frame, the requested angle recomputed from the posed bones, or the centre from the Balance owner, at the fit's imported precision.
 */
export async function test_motions_authoring_pose_fit(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  // The fit accepts each row at TOLERANCE metres or radians; read back through
  // a second posture solve (`resolveHumanPosture`), ten times that bounds it.
  const metres: number = HUMAN_BODY_FIT_TOLERANCE * 10;
  const degrees: number = (HUMAN_BODY_FIT_TOLERANCE * 10 * 180) / Math.PI;

  const offsets = {
    left: prepareHumanFootOffset(body, "left", "sole")(),
    right: prepareHumanFootOffset(body, "right", "sole")(),
  };
  function target(side: "left" | "right"): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      context.entry.feet[side].ankle,
      AutoMovieEngineQuaternion.rotateVector(
        context.entry.feet[side].rotation,
        offsets[side],
      ),
    );
  }
  function sole(
    side: "left" | "right",
    point: IAutoMovieVector3 = target(side),
  ): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSurface> {
    return {
      type: "offset",
      of: { type: "surface", under: point },
      transform: {
        position: { x: 0, y: point.y, z: 0 },
        rotation: context.entry.feet[side].rotation,
      },
    };
  }
  const holds: IAutoMovieMotionHumanPose.IFitHold[] = [
    { effector: { type: "foot", side: "left" }, target: sole("left") },
    { effector: { type: "foot", side: "right" }, target: sole("right") },
  ];
  const knee = (
    value: number,
    scatter?: number,
  ): IAutoMovieMotionHumanVariation.IRange => ({
    key: "pose.fit.angles[0]",
    novice: value,
    elite: value,
    unit: "degrees",
    source: { type: "provisional", missing: "a test's own angle" },
    ...(scatter === undefined ? {} : { scatter: [scatter, scatter] as const }),
  });
  const kneeAt: IAutoMovieMotionHumanPose.IFitAngle["at"] = [
    [{ bone: "leftUpperLeg" }],
    [{ bone: "leftLowerLeg" }],
    [{ bone: "leftFoot" }],
  ];
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones([
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightFoot",
  ]);
  const bones = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBones => demand.map(display(posture));
  const opening = (posture: IAutoMovieMotionHumanPosture): number => {
    const b = bones(posture);
    const hip: IAutoMovieVector3 = b[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition;
    const at: IAutoMovieVector3 = b[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition;
    const ankle: IAutoMovieVector3 = b[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(hip, at),
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(ankle, at),
    );
    return (Math.acos(Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(u, v)))) * 180) / Math.PI;
  };
  const soleAt = (
    posture: IAutoMovieMotionHumanPosture,
    side: "left" | "right",
  ): IAutoMovieVector3 => {
    const foot: IAutoMovieResolvedBone = bones(
      posture,
    )[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    return AutoMovieEngineVector3.add(
      foot.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, offsets[side]),
    );
  };

  // 1: holds and the knee.
  const fitted: IAutoMovieMotionHumanPose.IFitted = AutoMovieMotionHumanPose.fit(
    context,
    {
      holds,
      angles: [{ at: kneeAt, degrees: knee(150) }],
    },
  );
  TestValidator.predicate(
    "both soles lie on their holds",
    (["left", "right"] as const).every(
      (side) =>
        AutoMovieEngineVector3.distance(soleAt(fitted.posture, side), target(side)) <= metres,
    ),
  );
  TestValidator.predicate(
    "the knee opens to the measured angle",
    Math.abs(opening(fitted.posture) - 150) <= degrees,
  );
  TestValidator.predicate(
    "the draw is reported under its key",
    fitted.uses.length === 1 &&
      fitted.uses[0]!.key === "pose.fit.angles[0]" &&
      fitted.uses[0]!.value === 150,
  );

  // 2: the centre behind the feet's midpoint.
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(target("left"), target("right"))(
    0.5,
  );
  const centred: IAutoMovieMotionHumanPose.IFitted = AutoMovieMotionHumanPose.fit(
    context,
    {
      holds,
      angles: [{ at: kneeAt, degrees: knee(150) }],
      centre: {
        of: {
          type: "world",
          transform: { position: middle, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
        behind: {
          key: "pose.fit.centre",
          novice: 0.03,
          elite: 0.03,
          unit: "m",
          source: { type: "provisional", missing: "a test's own distance" },
        },
      },
    },
  );
  const centre: IAutoMovieVector3 = AutoMovieMotionHumanBalance.prepareCentre(context)(
    {
      posture: centred.posture,
    },
  ).centre;
  TestValidator.predicate(
    "the centre of mass lies the measured distance behind the frame",
    Math.abs(middle.z - centre.z - 0.03) <= metres,
  );

  // 3: draws differ by seed and replay by seed.
  const scattered = (seed: string): IAutoMovieMotionHumanPose.IFitted =>
    AutoMovieMotionHumanPose.fit(motionActionContext(body, {}, { seed }), {
      holds,
      angles: [{ at: kneeAt, degrees: knee(150, 0.06) }],
    });
  const a: IAutoMovieMotionHumanPose.IFitted = scattered("a");
  const b: IAutoMovieMotionHumanPose.IFitted = scattered("b");
  TestValidator.predicate(
    "two seeds draw two knees, each fitted at its value",
    a.uses[0]!.value !== b.uses[0]!.value &&
      Math.abs(opening(a.posture) - a.uses[0]!.value) <= degrees &&
      Math.abs(opening(b.posture) - b.uses[0]!.value) <= degrees,
  );
  TestValidator.equals(
    "the same seed replays the same fit",
    JSON.stringify(scattered("a")),
    JSON.stringify(a),
  );

  // 4: refusals, the same under every seed.
  for (const seed of ["a", "b"]) {
    const seeded: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { seed },
    );
    const none: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanPose.fit(seeded, { holds: [] }),
    );
    TestValidator.predicate(
      `${seed}: no hold is refused on holds`,
      none?.kind === "parameter" && none.axis === "holds",
    );
    const apart: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanPose.fit(seeded, {
          holds: [
            holds[0]!,
            {
              effector: { type: "foot", side: "right" },
              target: sole("right", {
                ...target("right"),
                x: target("right").x - 3,
              }),
            },
          ],
        }),
    );
    TestValidator.predicate(
      `${seed}: soles 3 m apart are refused by reach on a hold`,
      apart?.kind === "reach" && /^holds\[\d\]$/.test(apart.axis),
    );
    const shut: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanPose.fit(seeded, {
          holds,
          angles: [{ at: kneeAt, degrees: knee(10, 0.06) }],
        }),
    );
    TestValidator.predicate(
      `${seed}: a knee the leg's range forbids is refused on the angle`,
      shut?.kind === "parameter" && shut.axis === "angles[0].degrees",
    );
  }

  // 5: determinism.
  TestValidator.equals(
    "the same props fit the same posture",
    JSON.stringify(
      AutoMovieMotionHumanPose.fit(context, {
        holds,
        angles: [{ at: kneeAt, degrees: knee(150) }],
      }),
    ),
    JSON.stringify(fitted),
  );
}
