import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { isMesh } from "../three-kinds/isMesh";
import type { IJointedRecord } from "./IJointedRecord";
import { JOINTED } from "./JOINTED";
import { JOINTED_BINDINGS } from "./JOINTED_BINDINGS";
import { RECORDED_PART } from "./RECORDED_PART";
import { bindCollisionGeometry } from "./bindCollisionGeometry";

/**
 * Record drawn parts and the owner's self-contact policy.
 *
 * Skip excluded pairs and the pairs of one link, allow a pair its own depth and
 * every other internal pair up to `give`. Each part is stamped with its uuid, so
 * a clone of the body resolves its own copies of the parts and keeps the same policy.
 *
 * See MuJoCo `filterBodyPair` at `da8449a` in
 * `src/engine/engine_collision_driver.c:514-557` and Bullet's
 * `btMultiBodyLinkCollider::checkCollideWithOverride` at `d3afe76` in
 * `btMultiBodyLinkCollider.h:74-131`.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the filter of a
 * body's pairs
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the pairs of one
 * jointed body left out
 */
export function bindCollisionJointedBody(
  root: THREE.Object3D,
  body: AutoMovieRenderCollisionSource.IJointedBody,
): void {
  const index: Map<THREE.Object3D, number> = new Map(
    body.parts.map(
      (part: THREE.Object3D, i: number): [THREE.Object3D, number] => [part, i],
    ),
  );
  const { depths, links } = body;
  const record: IJointedRecord = {
    parts: body.parts.map((part: THREE.Object3D): string => part.uuid),
    exclusions: body.exclusions.map(
      ([a, b]: readonly [THREE.Object3D, THREE.Object3D]): [number, number] => [
        indexOf(a, "excluded pair"),
        indexOf(b, "excluded pair"),
      ],
    ),
    ...(depths && {
      depths: depths.map(([a, b, depth]): [number, number, number] => [
        indexOf(a, "pair with a depth"),
        indexOf(b, "pair with a depth"),
        depth,
      ]),
    }),
    ...(links && {
      links: links.map((link): number[] =>
        link.map((part): number => indexOf(part, "link"))),
    }),
    give: body.give,
  };
  for (const part of body.parts) {
    if (isMesh(part)) bindCollisionGeometry(part.geometry);
    part.userData[RECORDED_PART] = part.uuid;
  }
  root.userData[JOINTED] = record;
  JOINTED_BINDINGS.set(root, { record, parts: [...body.parts] });

  function indexOf(part: THREE.Object3D, where: string): number {
    const at: number | undefined = index.get(part);
    if (at === undefined)
      throw new Error(
        `A jointed body's ${where} names a part it does not list`,
      );
    return at;
  }
}
