import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditSkin } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditSkin";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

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
 *    (a scan, not the owner's bisection), its hand ahead of the elbow.
 * 2. `hang` for the left arm is the grip of that arm straight, abducted by
 *    asin((hip half width + thigh radius + half the hand breadth − shoulder
 *    half width) / arm length), none when the shoulders are wider, so the
 *    closed hand clears the thigh, its hand below the shoulder; for the right
 *    leg, the sole of the leg hanging with the knee flexed by `hang.knee`, its
 *    foot below the hip.
 * 3. A carry or hang with no side is refused on `target.side`, and a carrying leg
 *    on `target.limb`.
 * 4. The places ride the body: with the posture so far walked 0.4 m ahead and
 *    turned 30 degrees, `carry` is that posture's grip within 2 mm, not the
 *    entry's.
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
  const rest: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: rest });
  const bones = (
    posture: IAutoMovieMotionHumanPosture,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
    poseBones(body, resolveHumanPosture(body, posture));
  const site = (
    posture: IAutoMovieMotionHumanPosture,
    name: string,
  ): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanFrame.at(context, {
      target: { type: "site", site: name },
      seconds: 0,
      before: () => posture,
    });
  const same = (a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform) =>
    vclose(a.position, b.position, 1e-12) &&
    Math.abs(
      a.rotation.x * b.rotation.x +
        a.rotation.y * b.rotation.y +
        a.rotation.z * b.rotation.z +
        a.rotation.w * b.rotation.w,
    ) >
      1 - 1e-12;
  const elbow: number = AutoMovieMotionHumanDefaults.value(context, {
    key: "carry.elbow",
  }).value as number;
  const knee: number = AutoMovieMotionHumanDefaults.value(context, {
    key: "hang.knee",
  }).value as number;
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
  const sinks = (abduction: number): boolean => {
    const placed = HumanColliders.placed(body, bones(carriedAt(abduction)));
    return placed.some(
      (arm) =>
        arm.bone === "rightLowerArm" &&
        placed.some(
          (trunk) =>
            TRUNK.has(trunk.bone) &&
            arm.shapes.some((a) =>
              trunk.shapes.some(
                (b) =>
                  AutoMovieEnginePhysics.physicalShapePairDistance(
                    arm.pose,
                    a,
                    trunk.pose,
                    b,
                  ) < AutoMovieMotionHumanAuditSkin.BUILT,
              ),
            ),
        ),
    );
  };
  let abduction: number = 0;
  while (sinks(abduction) && abduction < 60) abduction += 0.25;
  const carrying: IAutoMovieMotionHumanPosture = carriedAt(abduction);
  const near = (a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform) =>
    vclose(a.position, b.position, 0.002);
  const carry: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target: { type: "place", name: "carry", side: "right" },
      seconds: 0,
    },
  );
  const carried = bones(carrying);
  TestValidator.predicate(
    `the carry is the grip of the arm abducted ${abduction} deg, clear of the trunk`,
    near(carry, site(carrying, "gripRight")) &&
      AutoMovieEngineVector3.subtract(
        carried.get("rightHand")!.worldPosition,
        carried.get("rightLowerArm")!.worldPosition,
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
  const arm: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "place", name: "hang", side: "left" },
    seconds: 0,
  });
  const leg: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "place", name: "hang", side: "right", limb: "leg" },
    seconds: 0,
  });
  const hung = bones(armHanging);
  const dangled = bones(legHanging);
  TestValidator.predicate(
    "the hangs are the hanging arm's grip and the hanging leg's sole",
    same(arm, site(armHanging, "gripLeft")) &&
      same(leg, site(legHanging, "soleRight")) &&
      hung.get("leftHand")!.worldPosition.y <
        hung.get("leftUpperArm")!.worldPosition.y &&
      dangled.get("rightFoot")!.worldPosition.y <
        dangled.get("rightUpperLeg")!.worldPosition.y,
  );

  // 4. Riding the body.
  const moved: IAutoMovieMotionHumanPosture = {
    ...carrying,
    root: { ...carrying.root, z: carrying.root.z + 0.4 },
    yaw: 30,
  };
  TestValidator.predicate(
    "a carry rides the posture so far",
    near(
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "place", name: "carry", side: "right" },
        seconds: 0.5,
        before: () => moved,
      }),
      site(moved, "gripRight"),
    ),
  );

  // 5. The clasp.
  const up = { x: 0, y: 1, z: 0 };
  const yOf = (frame: IAutoMovieRigidTransform) =>
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, up);
  const right: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target: { type: "place", name: "clasp", side: "right" },
      seconds: 0,
    },
  );
  const left: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "place", name: "clasp", side: "left" },
    seconds: 0,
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
  const refused = (axis: string, run: () => unknown): boolean =>
    captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis === axis;
  TestValidator.predicate(
    "a sideless carry and a carrying leg are refused",
    refused("target.side", () =>
      AutoMovieMotionHumanFrame.at(context, {
        target: { type: "place", name: "carry" },
        seconds: 0,
      }),
    ) &&
      refused("target.limb", () =>
        AutoMovieMotionHumanFrame.at(context, {
          target: { type: "place", name: "carry", side: "left", limb: "leg" },
          seconds: 0,
        }),
      ) &&
      refused("target.side", () =>
        AutoMovieMotionHumanFrame.at(context, {
          target: { type: "place", name: "clasp" },
          seconds: 0,
        }),
      ),
  );
}

/** The trunk's bones, which a carrying forearm keeps clear of. */
const TRUNK: ReadonlySet<string> = new Set([
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
]);
