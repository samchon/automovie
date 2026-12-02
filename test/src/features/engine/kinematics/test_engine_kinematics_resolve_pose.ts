import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/** Rounding of a few rotations and sums. */
const ROUNDING: number = 1e-12;

/** A rest transform of the given offset. */
function restAt(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** A bone with no authored constraint. */
function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  rest: IAutoMovieTransform,
): IAutoMovieBone {
  return { bone: name, parent, rest, constraint: null };
}

/** Hips at 1 m, a spine 0.5 m above, an upper arm 0.2 m to its side. */
const SKELETON: IAutoMovieSkeleton = {
  id: "skeleton",
  bones: [
    bone("hips", null, restAt(0, 1, 0)),
    bone("spine", "hips", restAt(0, 0.5, 0)),
    bone("leftUpperArm", "spine", restAt(0.2, 0, 0)),
  ],
};

/** A pose of the skeleton with the given root and joints. */
function pose(
  root: IAutoMovieTransform | null,
  joints: IAutoMoviePose["joints"],
): IAutoMoviePose {
  return { skeleton: "skeleton", root, joints };
}

/**
 * A prepared skeleton rig walks from its root, composing each bone's rest
 * offset with its pose rotation, to the world position of every bone.
 *
 * Scenarios:
 *
 * 1. At rest the offsets add: hips (0, 1, 0), spine (0, 1.5, 0), arm (0.2, 1.5,
 *    0).
 * 2. A root translation of (1, 0, 0) shifts every bone by +1 in X.
 * 3. A bone whose parent is undeclared is left out, and a skeleton with no root
 *    resolves to nothing.
 * 4. With the humanoid axis table, 40 degrees of upper-arm flexion is a rotation
 *    about +Y, (0, sin 20, 0, cos 20); without it, about +X.
 * 5. A 90 degree twist of the spine about +Y carries its child's offset (0.2, 0,
 *    0) to (0, 0, -0.2), so the arm sits at (0, 1.5, -0.2).
 * 6. A prepared rig lends separate scratch when the source reads that rig again.
 *    The nested and enclosing roots retain their own positions.
 * 7. A demand reads its own rig's captured pose. A copied rig, a copied reading
 *    and a reading from a different rig fail their ownership checks.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers root and parent transforms, unavailable topology and the difference between default and supplied clinical axes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads rest, translated and twisted poses from a prepared literal rig, checks orphaned and rootless rigs, and tests the supplied humanoid axis table.
 * @evidence contracts/development/testing.md#independent-expectations Rest offsets add in order. A +Y quarter turn sends the child's +X offset to -Z. The supplied basis makes the upper arm's 40-degree turn use Y while the default uses X.
 */
export function test_engine_kinematics_resolve_pose(): void {
  const rig: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON);
  const hips: number = AutoMovieEngineBoneIndex.hips;
  const spine: number = AutoMovieEngineBoneIndex.spine;
  const upperArm: number = AutoMovieEngineBoneIndex.leftUpperArm;
  const rest: IAutoMovieResolvedBones = rig.resolveMap(pose(null, []));
  TestValidator.predicate(
    "rest offsets add",
    vclose(rest[hips]!.worldPosition, { x: 0, y: 1, z: 0 }, ROUNDING) &&
      vclose(rest[spine]!.worldPosition, { x: 0, y: 1.5, z: 0 }, ROUNDING) &&
      vclose(rest[upperArm]!.worldPosition, { x: 0.2, y: 1.5, z: 0 }, ROUNDING),
  );
  const shifted: IAutoMovieResolvedBones = rig.resolveMap(
    pose(restAt(1, 0, 0), []),
  );
  TestValidator.predicate(
    "a root translation",
    vclose(shifted[hips]!.worldPosition, { x: 1, y: 1, z: 0 }, ROUNDING) &&
      vclose(
        shifted[upperArm]!.worldPosition,
        { x: 1.2, y: 1.5, z: 0 },
        ROUNDING,
      ),
  );
  const twisted: IAutoMovieResolvedBones = rig.resolveMap(
    pose(null, [{ bone: "spine", flexion: null, abduction: null, twist: 90 }]),
  );
  TestValidator.predicate(
    "a parent twist swings its child",
    vclose(
      twisted[upperArm]!.worldPosition,
      { x: 0, y: 1.5, z: -0.2 },
      ROUNDING,
    ),
  );
  const orphan: IAutoMovieSkeleton = {
    id: "orphan",
    bones: [
      bone("hips", null, restAt(0, 0, 0)),
      bone("leftHand", "leftLowerArm", restAt(0, 0, 0)),
    ],
  };
  const rootless: IAutoMovieSkeleton = {
    id: "rootless",
    bones: [bone("spine", "hips", restAt(0, 0, 0))],
  };
  TestValidator.equals(
    "an orphan and a rootless skeleton",
    [
      AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(orphan)
        .resolve({ skeleton: orphan.id, root: null, joints: [] })
        .map((entry: IAutoMovieResolvedBone): string => entry.bone),
      AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
        rootless,
      ).resolve({ skeleton: rootless.id, root: null, joints: [] }).length,
    ],
    [["hips"], 0],
  );
  const arm: IAutoMoviePose = pose(null, [
    { bone: "leftUpperArm", flexion: 40, abduction: null, twist: null },
  ]);
  const humanoid: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      SKELETON,
      AutoMovieEngineHumanoidJointAxes,
    );
  TestValidator.predicate(
    "axes about Y with the table, about X without",
    qclose(
      humanoid.resolveMap(arm)[upperArm]!.localRotation,
      { x: 0, y: Math.sin(Math.PI / 9), z: 0, w: Math.cos(Math.PI / 9) },
      ROUNDING,
    ) &&
      qclose(
        rig.resolveMap(arm)[upperArm]!.localRotation,
        { x: Math.sin(Math.PI / 9), y: 0, z: 0, w: Math.cos(Math.PI / 9) },
        ROUNDING,
      ),
  );

  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand = rig.prepareBones(
    ["hips"],
  );
  let nested: IAutoMovieResolvedBone | undefined;
  const enclosing: IAutoMoviePose = {
    skeleton: SKELETON.id,
    get root(): IAutoMovieTransform {
      [nested] = demand.resolve(pose(restAt(-2, 0, 0), []));
      return restAt(3, 0, 0);
    },
    joints: [],
  };
  const [outer] = demand.resolve(enclosing);
  TestValidator.predicate(
    "nested and enclosing resolutions retain their own world origins",
    nested !== undefined &&
      vclose(nested.worldPosition, { x: -2, y: 1, z: 0 }, ROUNDING) &&
      vclose(outer!.worldPosition, { x: 3, y: 1, z: 0 }, ROUNDING),
  );

  const reading: IAutoMovieSkeletonPoseResolution.IReading = rig.read(
    pose(null, []),
  );
  const other: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON);
  TestValidator.predicate(
    "a demand reads its original rig's captured root",
    vclose(
      demand.read(reading)[hips]!.worldPosition,
      { x: 0, y: 1, z: 0 },
      ROUNDING,
    ),
  );
  TestValidator.predicate(
    "ordered admission is available only for the original prepared rig",
    AutoMovieEngineSkeletonPose.prepareAdmitPreparedSkeletonPoseSource(rig)(
      arm,
    ) &&
      !AutoMovieEngineSkeletonPose.prepareAdmitPreparedSkeletonPoseSource({
        ...rig,
      })(arm),
  );
  TestValidator.error("a copied rig cannot issue native rest data", () =>
    AutoMovieEngineSkeletonPose.preparedSkeletonRest({ ...rig }),
  );
  TestValidator.error("an equivalent rig cannot lend a reading", () =>
    demand.read(other.read(pose(null, []))),
  );
  TestValidator.error("a copied reading cannot lend native frames", () =>
    demand.read({ ...reading }),
  );
}
