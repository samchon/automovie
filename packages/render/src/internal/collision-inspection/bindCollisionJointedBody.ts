import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { bindCollisionGeometry } from "./bindCollisionGeometry";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IJointedRecord } from "./IJointedRecord";
import { JOINTED } from "./JOINTED";

/**
 * Record a jointed body's own drawn parts. The placed-scene check never
 * compares a pair of `exclusions`, and grades every other pair of the body's
 * parts within `give` as a contact rather than an error. Every pair with
 * another object is checked as before. The exclusion is MuJoCo's contact
 * filter (`filterBodyPair`, mujoco `da8449a`,
 * `src/engine/engine_collision_driver.c:514-557`: one body's geoms, a body
 * and its parent, and the model's `<exclude>` pairs) and Bullet's multibody
 * link filter (`btMultiBodyLinkCollider::checkCollideWithOverride`, bullet3
 * `d3afe76`, `btMultiBodyLinkCollider.h:74-131`).
 *
 * The record keeps each part's uuid, plain data that survives Three's JSON
 * clone of userData; a clone's parts carry new uuids, so it reads as no
 * jointed body and every pair of the clone is checked in full.
 *
 * @param root The body's drawing root.
 * @param body Its parts, their never-colliding pairs and their give.
 */
export function bindCollisionJointedBody(
  root: THREE.Object3D,
  body: AutoMovieRenderCollisionSource.IJointedBody,
): void {
  const index: Map<THREE.Object3D, number> = new Map(
    body.parts.map(
      (part: THREE.Object3D, i: number): [THREE.Object3D, number] => [
        part,
        i,
      ],
    ),
  );
  const record: IJointedRecord = {
    parts: body.parts.map((part: THREE.Object3D): string => part.uuid),
    exclusions: body.exclusions.map(
      ([a, b]: readonly [THREE.Object3D, THREE.Object3D]): [
        number,
        number,
      ] => {
        const i: number | undefined = index.get(a);
        const j: number | undefined = index.get(b);
        if (i === undefined || j === undefined)
          throw new Error(
            "A jointed body's excluded pair names a part it does not list",
          );
        return [i, j];
      },
    ),
    give: body.give,
  };
  for (const part of body.parts)
    if (AutoMovieRenderThreeKind.isMesh(part))
      bindCollisionGeometry(part.geometry);
  root.userData[JOINTED] = record;
}
