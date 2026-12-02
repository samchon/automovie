import {
  AutoMovieEngineKinematics,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import {
  IAutoMovieAttachment,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  type IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createSkeleton } from "../../internal/createSkeleton";
import { joint } from "../../internal/joint";
import { makePose } from "../../internal/makePose";
import { namedFacts } from "../../internal/namedFacts";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineSkeletonPose.prepareResolveAttachment`: the cross-skeleton joint that fixes a child model's root
 * into a bone of a posed parent (a rider in a horse's saddle). It runs FK on
 * the parent, reads the attachment bone's world position + orientation, and
 * composes the offset into that frame.
 *
 * The fixture skeleton stacks hips(0,1,0) → spine(0,0.2,0) → chest(0,0.2,0), so
 * at rest `chest` sits at world (0,1.4,0) with identity orientation.
 *
 * Scenarios:
 *
 * 1. Rest parent and identity offset place the child on the chest within the
 *    scalar predicate tolerance. Rotation w is one and scale x is two; mutating
 *    returned scale x leaves the authored offset unchanged.
 * 2. A non-identity offset translation is placed in the bone's frame and added to
 *    the bone world position.
 * 3. Rotating the parent's root yaws the whole rig: the child inherits the bone's
 *    world rotation, and its offset translation follows the independent
 *    quarter-turn rule mapping +Z to +X while keeping height.
 * 4. Attaching to a bone absent from the skeleton throws.
 * 5. A clinical-space parent pose resolves through the supplied engine rest-frame
 *    table, so its attachment matches the numerical framed hand rather than raw
 *    rig-space FK. No displayed hand is observed by this CPU case.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers rest and rotated attachments, offset and scale ownership, missing bones and clinical frame conversion.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepareResolveAttachment with a named skeleton joint, offset transforms and parent poses. It edits one returned scale and compares clinical and raw rig-space paths.
 * @evidence contracts/development/testing.md#independent-expectations The stacked neutral offsets sum to 1.4 metres. A +Y quarter turn carries a +Z offset to +X, whose sign distinguishes the frame convention. The framed FK comparison is a numerical reference for the clinical attachment.
 */
export function test_engine_kinematics_resolve_attachment(): void {
  const skeleton: IAutoMovieSkeleton = createSkeleton();
  const restPose: IAutoMoviePose = makePose([]);

  // 1. rest + identity offset → sits on the chest, scale carried
  const idOffset: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 2, y: 2, z: 2 },
  };
  const att1: IAutoMovieAttachment = { parentBone: "chest", offset: idOffset };
  const attachAtChest = AutoMovieEngineSkeletonPose.prepareResolveAttachment(
    skeleton,
    att1,
  );
  const r1: IAutoMovieTransform = attachAtChest(restPose);
  TestValidator.equals(
    "child sits on chest world pos (0,1.4,0)",
    namedFacts([
      ["ncloseR1Translation", (): boolean => nclose(r1.translation.x, 0)],
      ["ncloseR1Translation2", (): boolean => nclose(r1.translation.y, 1.4)],
      ["ncloseR1Translation3", (): boolean => nclose(r1.translation.z, 0)],
    ]),
    {
      ncloseR1Translation: true,
      ncloseR1Translation2: true,
      ncloseR1Translation3: true,
    },
  );
  TestValidator.predicate(
    "identity rotation at rest",
    nclose(r1.rotation.w, 1),
  );
  TestValidator.predicate("offset scale passed through", nclose(r1.scale.x, 2));
  r1.scale.x = 7;
  TestValidator.predicate(
    "the returned scale is a copy, so changing it leaves the offset intact",
    vclose(idOffset.scale, { x: 2, y: 2, z: 2 }, 0),
  );

  // 2. offset translation added in the (rest = world) frame
  const att2: IAutoMovieAttachment = {
    parentBone: "chest",
    offset: {
      translation: { x: 0, y: 0.05, z: 0.1 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const attachSeat = AutoMovieEngineSkeletonPose.prepareResolveAttachment(
    skeleton,
    att2,
  );
  const r2: IAutoMovieTransform = attachSeat(restPose);
  TestValidator.equals(
    "seat offset added to chest pos",
    namedFacts([
      ["ncloseR2Translation", (): boolean => nclose(r2.translation.y, 1.45)],
      ["ncloseR2Translation2", (): boolean => nclose(r2.translation.z, 0.1)],
    ]),
    { ncloseR2Translation: true, ncloseR2Translation2: true },
  );

  // 3. yaw the whole rig via the pose root: child inherits the bone's world
  //    rotation and the offset is carried into that frame
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(90);
  const yawed: IAutoMoviePose = makePose([], {
    translation: { x: 0, y: 0, z: 0 },
    rotation: yaw,
    scale: { x: 1, y: 1, z: 1 },
  });
  const r3: IAutoMovieTransform = attachSeat(yawed);

  // A +Y quarter-turn maps +Z to +X and leaves Y unchanged.
  TestValidator.predicate(
    "child inherits chest world rotation (90° yaw, w≈cos45)",
    nclose(r3.rotation.w, Math.cos((45 * Math.PI) / 180)),
  );
  TestValidator.equals(
    "offset translation carried into the rotated frame",
    namedFacts([
      ["ncloseR3Translation", (): boolean => nclose(r3.translation.x, 0.1)],
      ["ncloseR3Translation2", (): boolean => nclose(r3.translation.y, 1.45)],
      ["ncloseR3Translation3", (): boolean => nclose(r3.translation.z, 0)],
    ]),
    {
      ncloseR3Translation: true,
      ncloseR3Translation2: true,
      ncloseR3Translation3: true,
    },
  );

  // 4. unknown bone → throws (the fixture skeleton has no rightFoot)
  TestValidator.predicate(
    "attaching to a missing bone throws",
    throwsError(
      (): IAutoMovieTransform =>
        AutoMovieEngineSkeletonPose.prepareResolveAttachment(skeleton, {
          parentBone: "rightFoot",
          offset: idOffset,
        })(restPose),
      'parent bone "rightFoot" is not in the skeleton',
    ),
  );

  // a referenced bone the fixture DOES have, with a non-rest articulation, also
  // resolves (exercises the jointAxes-less articulation path through FK)
  const posed: IAutoMoviePose = makePose([joint("spine", { flexion: 20 })]);
  attachAtChest(posed);

  // 5. clinical parent pose through the numerical rest-frame table
  const raised: IAutoMoviePose = makePose([
    joint("leftUpperArm", { abduction: 180 }),
  ]);
  const hand: IAutoMovieAttachment = {
    parentBone: "leftHand",
    offset: idOffset,
  };
  const framed: IAutoMovieTransform =
    AutoMovieEngineSkeletonPose.prepareResolveAttachment(
      skeleton,
      hand,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    )(raised);
  const raw: IAutoMovieTransform =
    AutoMovieEngineSkeletonPose.prepareResolveAttachment(
      skeleton,
      hand,
      AutoMovieEngineHumanoidJointAxes,
    )(raised);
  const resolvedHand: IAutoMovieResolvedBone =
    AutoMovieEngineKinematics.prepareResolvePose(
      skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    )(raised).find((bone: IAutoMovieResolvedBone) => bone.bone === "leftHand")!;
  TestValidator.predicate(
    "rest-framed attachment matches the numerical framed hand",
    vclose(framed.translation, resolvedHand.worldPosition, 1e-9),
  );
  TestValidator.predicate(
    "clinical attachment differs from raw rig-space FK",
    !vclose(framed.translation, raw.translation, 1e-3),
  );
}
