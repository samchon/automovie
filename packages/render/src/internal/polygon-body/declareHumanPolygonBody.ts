import {
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";

/**
 * Declare the polygon man as one jointed body for the placed-scene collision
 * check (`AutoMovieRenderCollisionSource.bindJointedBody`): its parts, the pairs
 * of them its contact profile never lets collide, and the human skin's give
 * (`AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE`, the motion tangle audit's
 * limit), so the check skips the excluded pairs, grades every other pair of
 * the body within the give as a resting contact and beyond it as an error.
 *
 * A drawn part belongs to the profile segment carrying the collider of its
 * name (`<bone>` or `<bone>.<run>`, as the profile names the hulls of the
 * drawn rings, so a foot's subtalar and midfoot modules ride the foot segment
 * and every toe phalanx the toes), else to the segment named for its bone (a
 * finger phalanx's capsule). Two parts never collide when the profile excludes
 * their segments (`AutoMovieEnginePhysics.isPhysicalProfilePairExcluded`: one
 * segment, a joint's two segments, a declared pair), the rule the profile's
 * native filtering, goal fitting and audit share. That is MuJoCo's body pair
 * filter (`filterBodyPair`, mujoco `da8449a`,
 * `src/engine/engine_collision_driver.c:514-557`): one body's geoms, a body
 * and its parent, and the model's `<exclude>` pairs never collide. A part no
 * segment carries keeps every pair. Each distinct segment pair is judged once,
 * at build, so a frame's check only looks pairs up.
 * Parameter root: The drawing's root.
 * Parameter parts: The drawn part mesh of each emitted bone.
 * Parameter profile: The body's contact profile.
 */
export function declareHumanPolygonBody(
  root: THREE.Object3D,
  parts: ReadonlyMap<string, THREE.Mesh>,
  profile: IAutoMoviePhysicalProfile,
): void {
  const carrier: Map<string, string> = new Map();
  for (const segment of profile.segments)
    for (const shape of segment.shapes) {
      const dot: number = shape.id.indexOf(".");
      const name: string = dot < 0 ? shape.id : shape.id.slice(0, dot);
      if (!carrier.has(name)) carrier.set(name, segment.bone);
    }
  const bones: Set<string> = new Set(
    profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): string => segment.bone,
    ),
  );
  const owned: [THREE.Mesh, string][] = [];
  for (const [bone, mesh] of parts) {
    const segment: string | undefined =
      carrier.get(bone) ?? (bones.has(bone) ? bone : undefined);
    if (segment !== undefined) owned.push([mesh, segment]);
  }

  const judged: Map<string, boolean> = new Map();
  function excluded(a: string, b: string): boolean {
    const key: string = a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`;
    let found: boolean | undefined = judged.get(key);
    if (found === undefined) {
      found = AutoMovieEnginePhysics.isPhysicalProfilePairExcluded(
        profile,
        a,
        b,
      );
      judged.set(key, found);
    }
    return found;
  }
  const exclusions: [THREE.Object3D, THREE.Object3D][] = [];
  for (let i: number = 0; i < owned.length; ++i)
    for (let j: number = i + 1; j < owned.length; ++j)
      if (excluded(owned[i]![1], owned[j]![1]))
        exclusions.push([owned[i]![0], owned[j]![0]]);
  AutoMovieRenderCollisionSource.bindJointedBody(root, {
    parts: [...parts.values()],
    exclusions,
    give: AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE,
  });
}
