import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineKinematics,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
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

/** The world position of one resolved bone. */
function position(
  bones: IAutoMovieResolvedBone[],
  name: IAutoMovieBone["bone"],
): IAutoMovieResolvedBone["worldPosition"] {
  return bones.find(
    (entry: IAutoMovieResolvedBone): boolean => entry.bone === name,
  )!.worldPosition;
}

/** A pose of the skeleton with the given root and joints. */
function pose(
  root: IAutoMovieTransform | null,
  joints: IAutoMoviePose["joints"],
): IAutoMoviePose {
  return { skeleton: "skeleton", root, joints };
}

/**
 * `resolvePose` walks a skeleton from its root, composing each bone's rest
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
 * @evidence contracts/development/testing.md#behavioral-verification Calls resolvePose on a literal skeleton with rest, translated, twisted and rootless variants, and uses the supplied humanoid axis table.
 * @evidence contracts/development/testing.md#independent-expectations Rest offsets add in order. A +Y quarter turn sends the child's +X offset to -Z. The supplied basis makes the upper arm's 40-degree turn use Y while the default uses X.
 */
export function test_engine_kinematics_resolve_pose(): void {
  const rest: IAutoMovieResolvedBone[] = AutoMovieEngineKinematics.resolvePose(
    pose(null, []),
    SKELETON,
  );
  TestValidator.predicate(
    "rest offsets add",
    vclose(position(rest, "hips"), { x: 0, y: 1, z: 0 }, ROUNDING) &&
      vclose(position(rest, "spine"), { x: 0, y: 1.5, z: 0 }, ROUNDING) &&
      vclose(
        position(rest, "leftUpperArm"),
        { x: 0.2, y: 1.5, z: 0 },
        ROUNDING,
      ),
  );
  const shifted: IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.resolvePose(
      pose(
        {
          translation: { x: 1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        [],
      ),
      SKELETON,
    );
  TestValidator.predicate(
    "a root translation",
    vclose(position(shifted, "hips"), { x: 1, y: 1, z: 0 }, ROUNDING) &&
      vclose(
        position(shifted, "leftUpperArm"),
        { x: 1.2, y: 1.5, z: 0 },
        ROUNDING,
      ),
  );
  const twisted: IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.resolvePose(
      pose(null, [
        { bone: "spine", flexion: null, abduction: null, twist: 90 },
      ]),
      SKELETON,
    );
  TestValidator.predicate(
    "a parent twist swings its child",
    vclose(
      position(twisted, "leftUpperArm"),
      { x: 0, y: 1.5, z: -0.2 },
      ROUNDING,
    ),
  );
  TestValidator.equals(
    "an orphan and a rootless skeleton",
    [
      AutoMovieEngineKinematics.resolvePose(pose(null, []), {
        id: "orphan",
        bones: [
          bone("hips", null, restAt(0, 0, 0)),
          bone("leftHand", "leftLowerArm", restAt(0, 0, 0)),
        ],
      }).map((entry: IAutoMovieResolvedBone): string => entry.bone),
      AutoMovieEngineKinematics.resolvePose(pose(null, []), {
        id: "rootless",
        bones: [bone("spine", "hips", restAt(0, 0, 0))],
      }).length,
    ],
    [["hips"], 0],
  );
  const arm: IAutoMoviePose = pose(null, [
    { bone: "leftUpperArm", flexion: 40, abduction: null, twist: null },
  ]);
  function localOf(
    axes: typeof AutoMovieEngineHumanoidJointAxes | undefined,
  ): IAutoMovieResolvedBone["localRotation"] {
    return AutoMovieEngineKinematics.resolvePose(arm, SKELETON, axes).find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === "leftUpperArm",
    )!.localRotation;
  }
  TestValidator.predicate(
    "axes about Y with the table, about X without",
    qclose(
      localOf(AutoMovieEngineHumanoidJointAxes),
      { x: 0, y: Math.sin(Math.PI / 9), z: 0, w: Math.cos(Math.PI / 9) },
      ROUNDING,
    ) &&
      qclose(
        localOf(undefined),
        { x: Math.sin(Math.PI / 9), y: 0, z: 0, w: Math.cos(Math.PI / 9) },
        ROUNDING,
      ),
  );

  const rig: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON);
  const nested: IAutoMovieResolvedBone[][] = [];
  const enclosing: IAutoMoviePose = {
    skeleton: SKELETON.id,
    get root(): IAutoMovieTransform {
      nested.push(rig.resolve(pose(restAt(-2, 0, 0), [])));
      return restAt(3, 0, 0);
    },
    joints: [],
  };
  const outer: IAutoMovieResolvedBone[] = rig.resolve(enclosing);
  TestValidator.predicate(
    "nested and enclosing resolutions retain their own world origins",
    nested.length > 0 &&
      nested.every((frames: IAutoMovieResolvedBone[]): boolean =>
        vclose(position(frames, "hips"), { x: -2, y: 1, z: 0 }, ROUNDING),
      ) &&
      vclose(position(outer, "hips"), { x: 3, y: 1, z: 0 }, ROUNDING),
  );

  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand = rig.prepareBones(
    new Set<IAutoMovieBone["bone"]>(["hips"]),
  );
  const reading: IAutoMovieSkeletonPoseResolution.IReading = rig.read(
    pose(null, []),
  );
  const other: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON);
  TestValidator.predicate(
    "a demand reads its original rig's captured root",
    vclose(
      demand.read(reading).get("hips")!.worldPosition,
      { x: 0, y: 1, z: 0 },
      ROUNDING,
    ),
  );
  TestValidator.predicate(
    "ordered admission is available only for the original prepared rig",
    AutoMovieEngineSkeletonPose.admitPreparedSkeletonPoseSource(rig, arm) &&
      !AutoMovieEngineSkeletonPose.admitPreparedSkeletonPoseSource(
        { ...rig },
        arm,
      ),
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
