import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { namedFacts } from "../../internal/namedFacts";
import { nclose } from "../../internal/nclose";

/**
 * The engine's named clinical-angle convention on a code-authored T-pose rig.
 * Its lengths and identity rest rotations are conventional test inputs, not
 * primary anatomical measurements or observations of a rendered Human figure.
 *
 * The stickman arm rests in a T-pose: the upper arm carries an **identity**
 * rest rotation and points down its parent's +x (a horizontal arm), the forearm
 * and hand continue along +x. Under that geometry the humanoid abduction axis
 * swings the +x arm through the vertical plane, so rig `+90` lifts the **left**
 * hand overhead while rig `−90` drops it, and the mirror holds on the right.
 * The whole point of {@link AutoMovieEngineHumanoidRestFrame} (left `sign +1
 * neutral 90`, right `sign −1 neutral 90`) is to erase that per-side sign: in
 * **clinical** space a single `abduction 180` raises _either_ arm overhead, `0`
 * lets it hang.
 *
 * Scenarios:
 *
 * 1. At rest each hand sits at shoulder height (the arm is horizontal).
 * 2. Read as clinical through the rest frames, `abduction 180` lifts **both**
 *    hands above the shoulders with the _same_ value (no left/right mirror),
 *    and `abduction 0` drops both below: the semantic the flip promises.
 * 3. A clinical pose resolved with the frames equals the pre-converted rig pose
 *    resolved without them (left clinical 180 ≡ rig 90; right clinical 180 ≡
 *    rig −90), tying the semantics back to the raw rig articulation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers symmetric clinical arm raise and drop, tying those movements to the opposite-sign raw rig angles.
 * @evidence contracts/development/testing.md#behavioral-verification Reads hand heights from prepared readers of the identity-rest T-pose with and without the humanoid rest-frame table.
 * @evidence contracts/development/testing.md#independent-expectations Clinical 180 maps to raw +90 on the left and -90 on the right in the given frames. A quarter turn of either horizontal limb raises its hand at those signs, while clinical zero drops it.
 */
export function test_engine_kinematics_resolve_pose_arm_raise_rest_frame(): void {
  // A minimal T-pose-arm rig matching the stickman's arm geometry: identity rest
  // rotations, the shoulder raised off the chest, each arm reaching out along ±x.
  function bone(
    b: AutoMovieHumanoidBone,
    parent: AutoMovieHumanoidBone | null,
    t: [number, number, number],
  ): IAutoMovieBone {
    return {
      bone: b,
      parent,
      rest: {
        translation: { x: t[0], y: t[1], z: t[2] },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "tpose-arms",
    bones: [
      bone("hips", null, [0, 0.92, 0]),
      bone("spine", "hips", [0, 0.2, 0]),
      bone("chest", "spine", [0, 0.22, 0]),
      bone("leftUpperArm", "chest", [0.17, 0.14, 0]),
      bone("leftLowerArm", "leftUpperArm", [0.29, 0, 0]),
      bone("leftHand", "leftLowerArm", [0.26, 0, 0]),
      bone("rightUpperArm", "chest", [-0.17, 0.14, 0]),
      bone("rightLowerArm", "rightUpperArm", [-0.29, 0, 0]),
      bone("rightHand", "rightLowerArm", [-0.26, 0, 0]),
    ],
  };

  function pose(joints: IAutoMoviePose["joints"]): IAutoMoviePose {
    return {
      skeleton: skeleton.id,
      root: null,
      joints,
    };
  }
  function arm(
    bone: "leftUpperArm" | "rightUpperArm",
    abduction: number,
  ): IAutoMoviePose["joints"][number] {
    return {
      bone,
      flexion: null,
      abduction,
      twist: null,
    };
  }
  const raw = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    skeleton,
    AutoMovieEngineHumanoidJointAxes,
  );
  const rawArms = raw.prepareBones([
    "leftUpperArm",
    "rightUpperArm",
    "leftHand",
    "rightHand",
  ]);
  const clinicalHands =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    ).prepareBones(["leftHand", "rightHand"]);
  const leftHand: number = AutoMovieEngineBoneIndex.leftHand;
  const rightHand: number = AutoMovieEngineBoneIndex.rightHand;
  const rest: IAutoMovieResolvedBones = rawArms.map(pose([]));
  const shoulderL: number =
    rest[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition.y;
  const shoulderR: number =
    rest[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition.y;

  // 1. at rest the hands hang level with the shoulders (a horizontal T-pose arm)
  TestValidator.equals(
    "at rest each hand sits at shoulder height",
    namedFacts([
      [
        "ncloseYOfPose",
        (): boolean => nclose(rest[leftHand]!.worldPosition.y, shoulderL, 1e-9),
      ],
      [
        "ncloseYOfPose2",
        (): boolean =>
          nclose(rest[rightHand]!.worldPosition.y, shoulderR, 1e-9),
      ],
    ]),
    { ncloseYOfPose: true, ncloseYOfPose2: true },
  );

  // 2. clinical abduction 180 raises BOTH arms overhead with the same value; 0
  //    drops both: the no-mirror semantic the flip delivers.
  const up: IAutoMoviePose = pose([
    arm("leftUpperArm", 180),
    arm("rightUpperArm", 180),
  ]);
  const [leftUp, rightUp] = clinicalHands.resolve(up);
  TestValidator.equals(
    "clinical abduction 180 lifts both hands overhead (same value, no mirror)",
    namedFacts([
      [
        "yOfUpLeftHand",
        (): boolean => leftUp!.worldPosition.y > shoulderL + 0.3,
      ],
      [
        "yOfUpRightHand",
        (): boolean => rightUp!.worldPosition.y > shoulderR + 0.3,
      ],
    ]),
    { yOfUpLeftHand: true, yOfUpRightHand: true },
  );
  const down: IAutoMoviePose = pose([
    arm("leftUpperArm", 0),
    arm("rightUpperArm", 0),
  ]);
  const [leftDown, rightDown] = clinicalHands.resolve(down);
  TestValidator.equals(
    "clinical abduction 0 lets both hands hang below the shoulders",
    namedFacts([
      [
        "yOfDownLeftHand",
        (): boolean => leftDown!.worldPosition.y < shoulderL - 0.3,
      ],
      [
        "yOfDownRightHand",
        (): boolean => rightDown!.worldPosition.y < shoulderR - 0.3,
      ],
    ]),
    { yOfDownLeftHand: true, yOfDownRightHand: true },
  );

  // 3. the clinical read equals the pre-converted rig pose (left 180 ≡ rig 90,
  //    right 180 ≡ rig −90): the rest frame is exactly that per-side remap.
  TestValidator.predicate(
    "left clinical 180 resolves to the same height as raw rig 90",
    nclose(
      clinicalHands.map(pose([arm("leftUpperArm", 180)]))[leftHand]!
        .worldPosition.y,
      rawArms.map(pose([arm("leftUpperArm", 90)]))[leftHand]!.worldPosition.y,
      1e-9,
    ),
  );
  TestValidator.predicate(
    "right clinical 180 resolves to the same height as raw rig −90",
    nclose(
      clinicalHands.map(pose([arm("rightUpperArm", 180)]))[rightHand]!
        .worldPosition.y,
      rawArms.map(pose([arm("rightUpperArm", -90)]))[rightHand]!.worldPosition
        .y,
      1e-9,
    ),
  );
}
