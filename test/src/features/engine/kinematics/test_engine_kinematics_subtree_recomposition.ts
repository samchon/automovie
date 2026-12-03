import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/** A unit quaternion along a fixed, non-axial direction. */
function turn(
  x: number,
  y: number,
  z: number,
  w: number,
): IAutoMovieQuaternion {
  const length: number = Math.hypot(x, y, z, w);
  return { x: x / length, y: y / length, z: z / length, w: w / length };
}

/** A rest transform with a tilted rotation, so every product is nontrivial. */
function rest(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieQuaternion,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** An unconstrained bone. */
function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  transform: IAutoMovieTransform,
): IAutoMovieBone {
  return { bone: name, parent, rest: transform, constraint: null };
}

/**
 * A branched rig declared out of depth-first order: the right arm's forearm and
 * hand come after the left arm, and a leg branches off the hips.
 */
const SKELETON: IAutoMovieSkeleton = {
  id: "branched",
  bones: [
    bone("hips", null, rest(0, 1, 0, turn(0.1, 0.2, 0, 1))),
    bone("leftUpperLeg", "hips", rest(0.1, -0.05, 0, turn(0, 0, 0.3, 1))),
    bone("spine", "hips", rest(0, 0.1, 0, turn(0.05, 0, 0.1, 1))),
    bone("chest", "spine", rest(0, 0.2, 0.01, turn(0, 0.1, 0, 1))),
    bone("rightUpperArm", "chest", rest(-0.2, 0.1, 0, turn(0, 0, -0.6, 1))),
    bone("leftUpperArm", "chest", rest(0.2, 0.1, 0, turn(0, 0, 0.6, 1))),
    bone("leftLowerArm", "leftUpperArm", rest(0.28, 0, 0, turn(0.1, 0, 0, 1))),
    bone("leftHand", "leftLowerArm", rest(0.25, 0, 0, turn(0, 0.2, 0, 1))),
    bone(
      "rightLowerArm",
      "rightUpperArm",
      rest(-0.28, 0, 0, turn(-0.1, 0, 0, 1)),
    ),
    bone("rightHand", "rightLowerArm", rest(-0.25, 0, 0, turn(0, -0.2, 0, 1))),
  ],
};

/** The rows in depth-first pre-order: each bone before its whole subtree. */
const PRE_ORDER: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "leftUpperLeg",
  "spine",
  "chest",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
];

/** One clinical joint. */
function joint(
  name: AutoMovieHumanoidBone,
  flexion: number,
  abduction: number,
  twist: number,
): IAutoMovieJointPose {
  return { bone: name, flexion, abduction, twist };
}

/** A pose of the rig. */
function pose(
  joints: IAutoMovieJointPose[],
  root: IAutoMovieTransform | null = null,
): IAutoMoviePose {
  return { skeleton: SKELETON.id, root, joints };
}

/** The pose every sequence starts from: every bone articulated. */
const BASE: IAutoMovieJointPose[] = [
  joint("hips", 3, -2, 5),
  joint("leftUpperLeg", 20, 4, -3),
  joint("spine", 8, 1, 2),
  joint("chest", 5, -1, 4),
  joint("rightUpperArm", 40, 30, -10),
  joint("rightLowerArm", 60, 0, 15),
  joint("rightHand", 10, 5, 0),
  joint("leftUpperArm", 35, 25, 12),
  joint("leftLowerArm", 70, 0, -20),
  joint("leftHand", -15, 8, 0),
];

/**
 * Prepared rig demands and fixed-source overlays agree with full composition.
 *
 * Scenarios:
 *
 * 1. The rows are the rig's depth-first pre-order, not its declaration order.
 * 2. One shared rig reads a sequence of whole poses: an edit to a forearm, then to
 *    its parent upper arm, then a right-hand edit with the left arm restored,
 *    then a moved root. Each read equals a fresh rig's full composition,
 *    including the descendants of an edited mid-chain bone.
 * 3. On one pose the rig serves a left-hand demand and then a right-hand demand,
 *    and a later left-arm edit leaves the right-hand demand identical.
 * 4. A fixed-source overlay answers forearm edits, an empty edit list that
 *    restores the source, and an upper-arm edit, each identical to a full
 *    composition of the merged pose.
 * 5. An overlay snapshots a moved source, admits off-demand edits, and keeps
 *    disjoint and overlapping branches independent across nested reads.
 * 6. Returned frames are fresh and an interrupted edit leaves the source intact.
 */
export function test_engine_kinematics_subtree_recomposition(): void {
  const rig: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON);
  const reading: IAutoMovieSkeletonPoseResolution.IReading = rig.read(
    pose(BASE),
  );
  TestValidator.equals(
    "rows follow depth-first pre-order",
    PRE_ORDER.map((name: AutoMovieHumanoidBone): number => reading.index(name)),
    PRE_ORDER.map(
      (_name: AutoMovieHumanoidBone, index: number): number => index,
    ),
  );

  const moved: IAutoMovieTransform = rest(0.4, 0, -0.3, turn(0, 0.3, 0, 1));
  const sequence: [
    string,
    IAutoMovieJointPose[],
    IAutoMovieTransform | null,
  ][] = [
    ["the base pose", BASE, null],
    ["a forearm edit", edited(joint("leftLowerArm", 90, 0, -5)), null],
    [
      "a mid-chain edit moves its descendants",
      edited(
        joint("leftLowerArm", 90, 0, -5),
        joint("leftUpperArm", 10, 60, -30),
      ),
      null,
    ],
    [
      "a right-hand edit with the left arm restored",
      edited(joint("rightHand", -30, 12, 6)),
      null,
    ],
    ["a moved root", edited(joint("rightHand", -30, 12, 6)), moved],
  ];
  for (const [title, joints, root] of sequence)
    TestValidator.predicate(
      `the shared rig reads ${title} as a full composition`,
      identical(rig.resolve(pose(joints, root)), full(joints, root)),
    );

  const left = ["leftHand"] as const;
  const right = ["rightHand"] as const;
  const leftDemand = rig.prepareBones(left);
  const rightDemand = rig.prepareBones(right);
  const demanded: IAutoMovieJointPose[] = edited(
    joint("rightUpperArm", 15, 45, 0),
  );
  TestValidator.predicate(
    "a second demand on one pose adds only its missing rows",
    identical(
      leftDemand.resolve(pose(demanded, moved)),
      full(demanded, moved, left),
    ) &&
      identical(
        rightDemand.resolve(pose(demanded, moved)),
        full(demanded, moved, right),
      ),
  );
  const leftEdited: IAutoMovieJointPose[] = [
    ...demanded,
    joint("leftUpperArm", 0, 80, 0),
  ];
  TestValidator.predicate(
    "an edit outside a demand's closure leaves it identical",
    identical(
      rightDemand.resolve(pose(leftEdited, moved)),
      full(leftEdited, moved, right),
    ) &&
      identical(
        leftDemand.resolve(pose(leftEdited, moved)),
        full(leftEdited, moved, left),
      ),
  );

  const overlay: ReturnType<IAutoMovieSkeletonPoseResolution.IRig["preparePose"]> =
    rig.preparePose(pose(BASE), left);
  const edits: [string, IAutoMovieJointPose[]][] = [
    ["a forearm edit", [joint("leftLowerArm", 30, 0, 10)]],
    ["another forearm edit", [joint("leftLowerArm", 110, 0, -40)]],
    ["no edit restores the source", []],
    ["an upper-arm edit", [joint("leftUpperArm", -20, 70, 25)]],
  ];
  for (const [title, list] of edits)
    TestValidator.predicate(
      `the overlay reads ${title} as a full composition`,
      identical(overlay.resolve(list), full([...BASE, ...list], null, left)),
    );

  const hands: readonly AutoMovieHumanoidBone[] = ["rightHand", "leftHand"];
  const authored: IAutoMoviePose = pose(
    BASE.map(
      (entry: IAutoMovieJointPose): IAutoMovieJointPose => ({
        ...entry,
      }),
    ),
    { ...moved, translation: { ...moved.translation } },
  );
  const fixed: IAutoMovieSkeletonPoseResolution.IOverlayReader = rig.preparePose(
    authored,
    hands,
  );
  authored.joints[0]!.flexion = 88;
  authored.root!.translation.x = 12;

  const leftUpper: IAutoMovieJointPose = joint("leftUpperArm", 5, 65, -14);
  const leftLower: IAutoMovieJointPose = joint("leftLowerArm", 90, 0, 11);
  const rightUpper: IAutoMovieJointPose = joint("rightUpperArm", 50, 30, 12);
  const overwrite: IAutoMovieJointPose = joint("leftUpperArm", 25, 66, -10);
  const outside: IAutoMovieJointPose = {
    ...joint("rightFoot", 12, 0, 0),
    get flexion(): number {
      TestValidator.predicate(
        "an off-demand edit is admitted and can read the same fixed source",
        identical(
          fixed.resolve([rightUpper]),
          full(edited(rightUpper), moved, hands),
        ),
      );
      return 12;
    },
  };
  const changed: IAutoMovieJointPose[] = [
    leftUpper,
    rightUpper,
    outside,
    leftLower,
    overwrite,
  ];
  const forward: IAutoMovieResolvedBone[] = fixed.resolve(changed);
  const expected: IAutoMovieResolvedBone[] = full(
    edited(leftUpper, rightUpper, leftLower, overwrite),
    moved,
    hands,
  );
  TestValidator.predicate(
    "nested and adjacent edits update both branches and last edit wins",
    identical(forward, expected),
  );
  forward[0]!.worldPosition.x = 27;
  const map: IAutoMovieResolvedBones = fixed.resolveMap(changed);
  TestValidator.predicate(
    "the map is fresh and exposes only the requested frames",
    map[AutoMovieEngineBoneIndex.chest] === undefined &&
      identical(
        hands.map(
          (name: AutoMovieHumanoidBone): IAutoMovieResolvedBone =>
            map[AutoMovieEngineBoneIndex[name]]!,
        ),
        expected,
      ),
  );

  const interrupted: IAutoMovieJointPose = {
    ...joint("rightFoot", 0, 0, 0),
    get flexion(): number {
      throw new Error("Edit admission was interrupted");
    },
  };
  TestValidator.error("an unreachable edit still admits its input", () =>
    fixed.resolve([leftUpper, interrupted]),
  );
  TestValidator.predicate(
    "no earlier edit or interrupted read changes the fixed source",
    identical(fixed.resolve([]), full(BASE, moved, hands)),
  );
}

/** The base pose with some joints replaced, the later record winning. */
function edited(...edits: IAutoMovieJointPose[]): IAutoMovieJointPose[] {
  return [...BASE, ...edits];
}

/** Every component of one resolved bone. */
function values(entry: IAutoMovieResolvedBone): number[] {
  return [
    entry.localRotation.x,
    entry.localRotation.y,
    entry.localRotation.z,
    entry.localRotation.w,
    entry.worldRotation.x,
    entry.worldRotation.y,
    entry.worldRotation.z,
    entry.worldRotation.w,
    entry.worldPosition.x,
    entry.worldPosition.y,
    entry.worldPosition.z,
  ];
}

/** Whether two bone lists name the same bones with identical components. */
function identical(
  actual: readonly IAutoMovieResolvedBone[],
  expected: readonly IAutoMovieResolvedBone[],
): boolean {
  return (
    actual.length === expected.length &&
    actual.every((frame: IAutoMovieResolvedBone, index: number): boolean => {
      const other: IAutoMovieResolvedBone = expected[index]!;
      const right: number[] = values(other);
      return (
        frame.bone === other.bone &&
        values(frame).every((value: number, k: number): boolean =>
          nclose(value, right[k]!, 0),
        )
      );
    })
  );
}

/** A full composition: a rig that has composed nothing before. */
function full(
  joints: IAutoMovieJointPose[],
  root: IAutoMovieTransform | null = null,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieResolvedBone[] {
  const frames =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON).resolve(
      pose(joints, root),
    );
  return requested === undefined
    ? frames
    : frames.filter((frame) => requested.includes(frame.bone));
}
