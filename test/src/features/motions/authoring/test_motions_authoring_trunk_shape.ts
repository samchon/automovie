import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanTrunk";
import { HumanTrunkPose } from "../../../../../packages/motions/src/compose/internal/HumanTrunkPose";
import { resolveHumanTrunk } from "../../../../../packages/motions/src/compose/internal/resolveHumanTrunk";
import { humanPostureHeading } from "../../../../../packages/motions/src/posture/internal/humanPostureHeading";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The crouch sinks the hips by its depth into planted legs, the bow pitches the
 * body above the hips by its angle with the hips kept, and the counterbalance
 * is a balance-stage modifier on the root that moves it only along the facing.
 *
 * On a trained m-average performer standing at the origin facing +Z, over a
 * reach's phases from `start` to `end` with the default ramps, read at
 * `contact` on the plateau:
 *
 * 1. A crouch of 0.1 m with no inclination lowers the hips by 0.1 m and leaves
 *    their floor point; both legs are planted at the feet the entry shows,
 *    within 0.1 mm.
 * 2. Its part is one primitive on the root, the trunk and both legs; with `legs:
 *    ["left"]` it claims only the left leg.
 * 3. A knee crouch of 100 degrees holds the hip joint over the ankle at the leg's
 *    height, shank x cos 28 + thigh x cos 72, within 1 mm; with the heels up at
 *    140 degrees, both heels lift 30 degrees about the toes' joint. Over legs
 *    held by joint angles alone (no leg goals), it plants each foot where those
 *    angles put the ankle, within 0.1 mm.
 * 4. That heels-up crouch, inclined 20 degrees, keeps a bodyweight squat's
 *    measured order (Zawadka et al. 2020): the pitch is the lowest pose's at
 *    0.66 of the rise and short of it at half, the heel's lift is its full 30
 *    at 0.88 and short of it at 0.7, and the hip joint is still above its
 *    lowest at 0.88. With equal shares the led inclination is the rhythm's
 *    inclination at that share (`HumanTrunkPose.incline`), which keeps the
 *    single-share crouch unchanged.
 * 5. A bow of 30 degrees adds 30 to the pitch and keeps the hips' place; with
 *    `back` of 0.04 m their floor point moves 0.04 m back.
 * 6. A bow weighs its angle by the influence: half at the rise's midpoint.
 * 7. The counterbalance's part is one `balance`-stage modifier named
 *    `trunk.counterbalance` and its window's instants, on the root; on the
 *    balanced standing entry its output moves the root only along the facing
 *    (no sideways or vertical travel).
 * 8. A bow that prepares a movement starts earlier at elite than at novice
 *    proficiency. Both reach the authored pitch at the original peak time.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the depth, the plants, the claims, the bow's pitch and travel, the weight and the counterbalance's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Builds crouch, bow and counterbalance parts through the owner and reads their writers' postures.
 * @evidence contracts/development/testing.md#independent-expectations The hips' drop is the stated depth, the pitch the stated angle times the weight, and the plants the entry's ankles, all by hand.
 */
export async function test_motions_authoring_trunk_shape(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const contact: number = phases.at("contact");
  const before: IAutoMovieMotionHumanPrimitive.Reader = () => entry;
  const window = { phases, from: "start", to: "end" } as const;

  function written(
    part: IAutoMovieMotionHumanAuthoring.IPart,
    seconds: number,
  ): IAutoMovieMotionHumanPosture {
    const primitive: IAutoMovieMotionHumanPrimitive = part.primitives[0]!;
    primitive.prepare?.(before);
    return primitive.write(entry, seconds, before);
  }
  function hips(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        body.rest.get("hips")!,
      ),
    );
  }

  const crouch: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: 0.1,
      pitch: 0,
    });
  const low: IAutoMovieMotionHumanPosture = written(crouch, contact);
  TestValidator.predicate(
    "a crouch lowers the hips by its depth over their floor point, the legs planted at the entry's feet",
    nclose(hips(entry).y - hips(low).y, 0.1) &&
      nclose(hips(low).x, hips(entry).x) &&
      nclose(hips(low).z, hips(entry).z) &&
      vclose(low.limbs.leftLeg!.point, context.entry.feet.left.ankle, 1e-4) &&
      vclose(low.limbs.rightLeg!.point, context.entry.feet.right.ankle, 1e-4),
  );
  const leftOnly: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: 0.1,
      pitch: 0,
      legs: ["left"],
    });
  TestValidator.predicate(
    "a crouch claims the root, the trunk and the legs it plants",
    crouch.primitives.length === 1 &&
      JSON.stringify(crouch.primitives[0]!.channels) ===
        JSON.stringify(["root", "trunk", "leftLeg", "rightLeg"]) &&
      JSON.stringify(leftOnly.primitives[0]!.channels) ===
        JSON.stringify(["root", "trunk", "leftLeg"]),
  );

  // A knee crouch places the hip joints over the ankles from the leg's two
  // lengths: the shank tilted by the crouching ankle's 28 degrees, the thigh
  // by the rest of the knee's flexion.
  const kneeAngle: number = 100;
  const shankTilt: number = (28 * Math.PI) / 180;
  const thighTilt: number = ((kneeAngle - 28) * Math.PI) / 180;
  const kneeLow: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: { type: "knee", degrees: kneeAngle },
      pitch: 0,
    }),
    contact,
  );
  const hipJoint = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    resolveHumanTrunk(
      body,
      posture,
      undefined,
      undefined,
      new Set<AutoMovieHumanoidBone>(["leftUpperLeg"]),
    ).get("leftUpperLeg")!.worldPosition;
  TestValidator.predicate(
    "a knee crouch holds the hip joint at the leg's height over the ankle",
    nclose(
      hipJoint(kneeLow).y - kneeLow.limbs.leftLeg!.point.y,
      body.measure.shank * Math.cos(shankTilt) +
        body.measure.thigh * Math.cos(thighTilt),
      1e-3,
    ),
  );
  // Legs held by joint angles alone: the feet are planted where that posture
  // puts the ankles, read by forward kinematics.
  const loose: IAutoMovieMotionHumanPosture = { ...entry, limbs: {} };
  const looseKnee: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanTrunk.crouch(
    context,
    { ...window, depth: { type: "knee", degrees: kneeAngle }, pitch: 0 },
  ).primitives[0]!;
  looseKnee.prepare?.(() => loose);
  const looseLow: IAutoMovieMotionHumanPosture = looseKnee.write(
    loose,
    contact,
    () => loose,
  );
  const looseAnkle: IAutoMovieVector3 = resolveHumanTrunk(
    body,
    loose,
    undefined,
    undefined,
    new Set<AutoMovieHumanoidBone>(["leftFoot"]),
  ).get("leftFoot")!.worldPosition;
  TestValidator.predicate(
    "a knee crouch over legs held by joint angles plants the feet where those angles put them",
    looseLow.limbs.leftLeg !== undefined &&
      vclose(looseLow.limbs.leftLeg.point, looseAnkle, 1e-4),
  );
  const heelsUp: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: { type: "knee", degrees: 140, heels: "up" },
      pitch: 0,
    }),
    contact,
  );
  TestValidator.predicate(
    "heels up lift the heel 30 degrees about the toes' joint at the lowest pose",
    nclose(heelsUp.joints.leftToes?.[0] ?? 0, 30, 1e-9) &&
      nclose(heelsUp.joints.rightToes?.[0] ?? 0, 30, 1e-9),
  );

  // The descent's measured order: the pelvis's tilt done at 0.66 of the rise
  // and the ankle's dorsiflexion (here the heel's lift) at 0.88, while the
  // knee still bends until the rise ends.
  const descent: number = 0.1 * phases.duration;
  const ordered: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      ...window,
      depth: { type: "knee", degrees: 140, heels: "up" },
      pitch: 20,
    });
  const at = (share: number): IAutoMovieMotionHumanPosture =>
    written(ordered, share * descent);
  const lowest: IAutoMovieMotionHumanPosture = written(ordered, contact);
  TestValidator.predicate(
    "the pelvis peaks at 0.66 and the ankle at 0.88 of the descent, the knee at its end",
    nclose(at(0.66).pitch, lowest.pitch, 1e-9) &&
      at(0.5).pitch - entry.pitch < lowest.pitch - entry.pitch - 1 &&
      nclose(at(0.88).joints.leftToes?.[0] ?? 0, 30, 1e-9) &&
      (at(0.7).joints.leftToes?.[0] ?? 0) < 30 - 1 &&
      hipJoint(at(0.88)).y > hipJoint(lowest).y + 1e-3,
  );
  const joints: IAutoMovieMotionHumanPosture["joints"] = { spine: [2, 0, 0] };
  const even: ReturnType<typeof HumanTrunkPose.incline> =
    HumanTrunkPose.incline(joints, 30 * 0.4, 5);
  const led: ReturnType<typeof HumanTrunkPose.inclineLed> =
    HumanTrunkPose.inclineLed(joints, 30, 0.4, 0.4, 5);
  TestValidator.predicate(
    "with equal shares the led inclination is the rhythm's at that share",
    nclose(led.pitch, even.pitch, 1e-12) &&
      nclose(led.joints.spine![0], even.joints.spine![0], 1e-12) &&
      nclose(led.joints.chest![0], even.joints.chest![0], 1e-12),
  );

  const bowed: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.bow(context, { ...window, angle: 30 }),
    contact,
  );
  const stepped: IAutoMovieMotionHumanPosture = written(
    AutoMovieMotionHumanTrunk.bow(context, {
      ...window,
      angle: 30,
      back: 0.04,
    }),
    contact,
  );
  TestValidator.predicate(
    "a bow pitches by its angle with the hips kept, and back moves them back",
    nclose(bowed.pitch - entry.pitch, 30) &&
      vclose(hips(bowed), hips(entry), 1e-9) &&
      nclose(hips(entry).z - hips(stepped).z, 0.04) &&
      nclose(hips(stepped).x, hips(entry).x),
  );

  const rise: number = 0.1 * phases.duration;
  TestValidator.predicate(
    "a bow is weighed by the influence",
    nclose(
      written(
        AutoMovieMotionHumanTrunk.bow(context, { ...window, angle: 30 }),
        rise / 2,
      ).pitch - entry.pitch,
      15,
    ),
  );

  function preparation(anticipation: number): IAutoMovieMotionHumanAuthoring.IPart {
    return AutoMovieMotionHumanTrunk.bow(
      {
        ...context,
        skill: {
          ...context.skill,
          axes: { ...context.skill.axes, anticipation },
        },
      },
      {
        phases,
        from: "contact",
        to: "end",
        angle: 30,
        rise: 0.2,
        fall: 0.1,
        prepares: "contact",
      },
    );
  }
  const novice: IAutoMovieMotionHumanAuthoring.IPart = preparation(0);
  const elite: IAutoMovieMotionHumanAuthoring.IPart = preparation(1);
  const peak: number = contact + 0.2;
  TestValidator.predicate(
    "a bow uses the reported lead to start earlier without moving its peak",
    elite.primitives[0]!.from < novice.primitives[0]!.from &&
      nclose(elite.primitives[0]!.from, contact - elite.variations![0]!.value) &&
      nclose(novice.primitives[0]!.from, contact - novice.variations![0]!.value) &&
      nclose(written(elite, peak).pitch - entry.pitch, 30) &&
      nclose(written(novice, peak).pitch - entry.pitch, 30),
  );

  const counter: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.counterbalance(context, {
      ...window,
      at: "contact",
    });
  const modifier = counter.modifiers[0]!;
  modifier.prepare?.({ before });
  const balanced: IAutoMovieMotionHumanPosture = modifier.write({
    posture: entry,
    seconds: contact,
    before,
  });
  TestValidator.predicate(
    "the counterbalance is a balance-stage root modifier that moves the root only along the facing",
    counter.primitives.length === 0 &&
      counter.modifiers.length === 1 &&
      modifier.name === "trunk.counterbalance start-end" &&
      modifier.stage === "balance" &&
      JSON.stringify(modifier.channels) === JSON.stringify(["root"]) &&
      nclose(balanced.root.x, entry.root.x) &&
      nclose(balanced.root.y, entry.root.y),
  );
}
