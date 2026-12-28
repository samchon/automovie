import type * as THREE from "three";

import { bindCollisionJointedBody } from "../collision-inspection/bindCollisionJointedBody";
import type { IModelBody } from "./IModelBody";

/** Bind what a model with a rig says of its parts to one drawn copy of it. */
export function bindModelBody(
  { parts, links, joined, depths }: IModelBody,
  group: THREE.Object3D,
  drawn: ReadonlyMap<string, THREE.Object3D>,
): void {
  const part = (id: string): THREE.Object3D => drawn.get(id)!;
  bindCollisionJointedBody(group, {
    parts: parts.map(part),
    exclusions: joined.map(([a, b]) => [part(a), part(b)] as const),
    depths: depths.map(([a, b, depth]) => [part(a), part(b), depth] as const),
    links: links.map((link) => link.map(part)),
    give: 0,
  });
}
