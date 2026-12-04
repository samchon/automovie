import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import { bindCollisionGeometry } from "./bindCollisionGeometry";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IJointedRecord } from "./IJointedRecord";
import { JOINTED } from "./JOINTED";

/**
 * Record drawn parts and the owner's self-contact policy.
 *
 * Skip excluded pairs and allow other internal pairs up to `give`. Clones
 * with different UUIDs are checked in full.
 *
 * See MuJoCo `filterBodyPair` at `da8449a` in
 * `src/engine/engine_collision_driver.c:514-557` and Bullet's
 * `btMultiBodyLinkCollider::checkCollideWithOverride` at `d3afe76` in
 * `btMultiBodyLinkCollider.h:74-131`.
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
