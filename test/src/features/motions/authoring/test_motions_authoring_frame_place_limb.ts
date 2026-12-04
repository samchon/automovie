import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTargetPlace,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionFrameTarget as IFrame,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/compose/locomotion/prepareStandPosture";
import { prepareHumanPart } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPart";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * The frame owner reads a limb's own places: `carry`, a hand whose upper arm
 * hangs at the side, abducted just clear of the trunk, with the elbow flexed by
 * `carry.elbow`, and `hang`, an arm hanging straight or a leg hanging with the
 * knee flexed by `hang.knee`.
 *
 * Scenarios, on the standing body:
 *
 * 1. `carry` on the right is, within 2 mm, the grip socket of the entry posture
 *    with the forearm flexed by `carry.elbow`, the hand at 0 and the right
 *    upper arm abducted by the least quarter degree at which the forearm's
 *    colliders keep the tangle audit's 10 mm skin clear of every trunk collider
 *    (a scan independent of the owner's crossing search), its hand ahead of
 *    the elbow.
 * 2. `hang` for the left arm is the grip of that arm straight, abducted by
 *    asin((hip half width + thigh radius + half the hand breadth less the
 *    shoulder half width) / arm length), zero when the shoulders are wider, so the
 *    closed hand clears the thigh, its hand below the shoulder; for the right
 *    leg, the sole of the leg hanging with the knee flexed by `hang.knee`, its
 *    foot below the hip.
 * 3. A carry or hang with no side is refused on `target.side`, and a carrying leg
 *    on `target.limb`.
 * 4. The places ride the body: with the posture so far walked 0.4 m ahead and
 *    turned 30 degrees, `carry` is that posture's grip within 2 mm, not the
 *    entry's. A shoulder key keeps its offset in the displayed chest axes.
 * 5. `clasp` for the right hand lies on the left hand's dorsum before the body, +Y
 *    up, the left hand's own place one wrist thickness (two forearm radii)
 *    below it, +Y down; without a side it is refused on `target.side`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the carry, the arm's and the leg's hang and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public frame owner on place targets and compares them with the stated postures' own sites.
 * @evidence contracts/development/testing.md#independent-expectations Each expected frame is the site of the posture built by hand from the entry posture and the defaults' angles.
 */
export async function test_motions_authoring_frame_place_limb(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(ZERO, 0);
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: rest });
  const resolve = AutoMovieMotionHumanPose.prepareResolve(context);
  const bones = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBones => body.poseResolution.resolveMap(
    resolve(posture),
  );
  const read = (target: IFrame): IAutoMovieRigidTransform =>
    Frame.prepareAt(context, { target })(0);
  const site = (
    posture: IAutoMovieMotionHumanPosture,
    name: string,
  ): IAutoMovieRigidTransform =>
    Frame.prepareAt(
      { ...context, entry: { ...context.entry, posture } },
      { target: { type: "site", site: name } },
    )(0);
  const same = (a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform) =>
    vclose(a.position, b.position, 1e-12) &&
    Math.abs(
      a.rotation.x * b.rotation.x +
        a.rotation.y * b.rotation.y +
        a.rotation.z * b.rotation.z +
        a.rotation.w * b.rotation.w,
    ) >
      1 - 1e-12;
  const elbow: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "carry.elbow",
  }).value;
  const knee: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "hang.knee",
  }).value;
  const without = (limb: "rightArm" | "leftArm" | "rightLeg") => {
    const limbs: IAutoMovieMotionHumanPosture.LimbGoals = { ...rest.limbs };
    delete limbs[limb];
    return limbs;
  };

  // 1. The carry: the least quarter degree of abduction whose forearm keeps
  // the audit's skin clear of the trunk, found by a scan.
  const carriedAt = (abduction: number): IAutoMovieMotionHumanPosture => ({
    ...rest,
    limbs: without("rightArm"),
    joints: {
      ...rest.joints,
      rightUpperArm: [0, abduction, 0],
      rightLowerArm: [elbow, 0, 0],
      rightHand: [0, 0, 0],
    },
  });
  const forearm = body.colliders.segments.filter(
    (segment) => segment.bone === "rightLowerArm",
  );
  const trunk = body.colliders.segments.filter((segment) =>
    TRUNK.has(segment.bone),
  );
  const frames = [...forearm, ...trunk].map(prepareColliderFrame);
  const pairs = forearm.flatMap((arm, armIndex) =>
    trunk.flatMap((other, trunkIndex) =>
      arm.shapes.flatMap((a) =>
        other.shapes.map((b) => ({
          arm: armIndex,
          trunk: forearm.length + trunkIndex,
          distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
            a,
            b,
          ),
        })),
      ),
    ),
  );
  const sinks = (abduction: number): boolean => {
    const posed = bones(carriedAt(abduction));
    const placed = frames.map((frame) => frame(posed));
    return pairs.some(
      ({ arm, trunk, distance }) =>
        distance(placed[arm]!, placed[trunk]!) < AutoMovieEngineFilmTolerance.SELF,
    );
  };
  let abduction: number = 0;
  while (sinks(abduction) && abduction < 60) abduction += 0.25;
  const carrying: IAutoMovieMotionHumanPosture = carriedAt(abduction);
  const near = (a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform) =>
    vclose(a.position, b.position, 0.002);
  const carryTarget: IFrame = { type: "place", name: "carry", side: "right" };
  const carry: IAutoMovieRigidTransform = read(carryTarget);
  const carried = bones(carrying);
  TestValidator.predicate(
    `the carry is the grip of the arm abducted ${abduction} deg, clear of the trunk`,
    near(carry, site(carrying, "gripRight")) &&
      AutoMovieEngineVector3.subtract(
        carried[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        carried[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      ).z > 0,
  );

  // 2. The hangs. The arm abducted so the closed hand clears the thigh.
  const m = body.measure;
  const clear: number = Math.max(
    0,
    m.hipHalfWidth + m.thighRadius + m.handBreadth / 2 - m.shoulderHalfWidth,
  );
  const abducted: number =
    (Math.asin(Math.min(1, clear / (m.upperArm + m.forearm))) * 180) / Math.PI;
  const armHanging: IAutoMovieMotionHumanPosture = {
    ...rest,
    limbs: without("leftArm"),
    joints: {
      ...rest.joints,
      leftUpperArm: [0, abducted, 0],
      leftLowerArm: [0, 0, 0],
      leftHand: [0, 0, 0],
    },
  };
  const legHanging: IAutoMovieMotionHumanPosture = {
    ...rest,
    limbs: without("rightLeg"),
    joints: {
      ...rest.joints,
      rightUpperLeg: [0, 0, 0],
      rightLowerLeg: [knee, 0, 0],
      rightFoot: [0, 0, 0],
    },
  };
  const arm: IAutoMovieRigidTransform = read({
    type: "place",
    name: "hang",
    side: "left",
  });
  const leg: IAutoMovieRigidTransform = read({
    type: "place",
    name: "hang",
    side: "right",
    limb: "leg",
  });
  const hung = bones(armHanging);
  const dangled = bones(legHanging);
  TestValidator.predicate(
    "the hangs are the hanging arm's grip and the hanging leg's sole",
    same(arm, site(armHanging, "gripLeft")) &&
      same(leg, site(legHanging, "soleRight")) &&
      hung[AutoMovieEngineBoneIndex.leftHand]!.worldPosition.y <
        hung[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y &&
      dangled[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.y <
        dangled[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition.y,
  );

  // 4. Riding the body.
  const moved: IAutoMovieMotionHumanPosture = {
    ...carrying,
    root: { ...carrying.root, z: carrying.root.z + 0.4 },
    yaw: 30,
  };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(up);
  const carrier: IAutoMovieMotionHumanActionContext = {
    ...context,
    carrier: {
      name: "walk",
      posture: (t) => (t < 0.5 ? rest : moved),
      frame: (t) => {
        const posture = t < 0.5 ? rest : moved;
        return {
          transform: { position: posture.root, rotation: turn(posture.yaw) },
          velocity: ZERO,
          acceleration: ZERO,
          angularVelocity: ZERO,
        };
      },
    },
    beneath: [
      prepareHumanPart({
        tracks: [
          {
            type: "posture",
            name: "moved carry",
            slot: 0,
            over: false,
            channels: ["root"],
            driven: ["root"],
            start: 0.5,
            end: 1,
            read: () => moved,
          },
        ],
      }),
    ],
  };
  const readCarry = Frame.prepareAt(carrier, { target: carryTarget });
  const movedCarry = readCarry(0.5);
  TestValidator.predicate(
    "a carry rides the posture so far",
    near(readCarry(0), carry) &&
      near(movedCarry, site(moved, "gripRight")) &&
      !near(movedCarry, carry),
  );
  const shoulderOffset: IAutoMovieVector3 = { x: 0.06, y: 0.08, z: 0.17 };
  const readShoulder = Frame.prepareAt(carrier, {
    target: {
      type: "offset",
      of: { type: "place", name: "shoulder", side: "left" },
      transform: {
        position: shoulderOffset,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  });
  const display = motionActionContext.prepareDisplay(body);
  for (const [time, posture] of [
    [0.5, moved],
    [0, rest],
    [0.5, moved],
  ] as const) {
    const shown: IAutoMovieResolvedBones = display(posture).bones;
    const shoulder = shown[AutoMovieEngineBoneIndex.leftUpperArm]!;
    const chest = shown[AutoMovieEngineBoneIndex.chest]!;
    const expected: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        shoulder.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          chest.worldRotation,
          shoulderOffset,
        ),
      ),
      rotation: chest.worldRotation,
    };
    TestValidator.predicate(
      `the shoulder key rides the displayed chest axes at ${time} s`,
      same(readShoulder(time), expected),
    );
  }

  // 5. The clasp.
  const yOf = (frame: IAutoMovieRigidTransform) =>
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, up);
  const right: IAutoMovieRigidTransform = read({
    type: "place",
    name: "clasp",
    side: "right",
  });
  const left: IAutoMovieRigidTransform = read({
    type: "place",
    name: "clasp",
    side: "left",
  });
  const sternum: IAutoMovieRigidTransform = site(rest, "sternum");
  TestValidator.predicate(
    "the clasp folds the right palm on the left dorsum before the body",
    vclose(yOf(right), up, 1e-12) &&
      vclose(yOf(left), { x: 0, y: -1, z: 0 }, 1e-12) &&
      vclose(
        AutoMovieEngineVector3.subtract(right.position, left.position),
        { x: 0, y: 2 * body.measure.forearmRadius, z: 0 },
        1e-12,
      ) &&
      right.position.z > sternum.position.z &&
      right.position.y < sternum.position.y,
  );

  // 3. Refusals.
  const negative: readonly (readonly [IAutoMovieMotionFrameTargetPlace, string, string])[] = [
    [{ type: "place", name: "carry" }, "target.side", "carry"],
    [{ type: "place", name: "hang" }, "target.side", "hang"],
    [{ type: "place", name: "clasp" }, "target.side", "clasp"],
    [
      { type: "place", name: "carry", side: "left", limb: "leg" },
      "target.limb",
      "leg",
    ],
  ];
  for (const [target, axis, value] of negative) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      read(target),
    );
    TestValidator.equals(
      `${target.name} refuses ${axis}`,
      {
        kind: refusal?.kind,
        axis: refusal?.axis,
        value: refusal?.value,
        feasible: refusal?.feasible,
      },
      { kind: "parameter", axis, value, feasible: null },
    );
  }
}

/** Put the declared collider segment in its resolved bone's world frame. */
function prepareColliderFrame(
  segment: IAutoMovieMotionHumanColliders.ISegment,
): (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform {
  const index = AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone];
  const local = { position: segment.offset, rotation: segment.rotation };
  return (bones) => {
    const { worldPosition, worldRotation } = bones[index]!;
    return AutoMovieEngineRigidTransform.prepareCompose({
      position: worldPosition,
      rotation: worldRotation,
    })(local);
  };
}

/** The trunk's bones, which a carrying forearm keeps clear of. */
const TRUNK: ReadonlySet<string> = new Set([
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
]);
