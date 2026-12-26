import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";

/**
 * Bind the nodes of a model to the links that move them, and return what writes one
 * placement of these links.
 *
 * Every node keeps its place in its link as it was at rest, so the model has to be
 * at rest now. It does not matter whether a node stands in the frame of its joint
 * or beside it, nor what fixed nodes lie between two links. The root link moves the
 * object of the model, and with it everything that no other link carries. Place and
 * attitude are both written, so a drawer slides as a door turns.
 *
 * A node keeps its own scale. A scale above it that is not the same along all three
 * axes shears what turns below it. The model is drawn so, and the scaled node carries
 * the fault `scale-sheared`.
 *
 * @param nodes The nodes that ride each link, by the id of the link.
 * @param ids The links from the root of the body on. Where an id stands twice, as a link of
 *   the body and as one of the model, the later one moves its nodes.
 * @param still Seven numbers for each link in the axes of the object at rest: its place and
 *   its unit quaternion.
 * @returns Takes where the root stands in the world, and the frames of all links in any axes
 *   that they share.
 */
export function prepareStagedNodes(
  object: THREE.Object3D,
  nodes: ReadonlyMap<string, readonly THREE.Object3D[]>,
  ids: readonly string[],
  still: Float64Array,
): (root: Float64Array, frames: Float64Array) => void {
  const links: Map<THREE.Object3D, number> = new Map([[object, 0]]);
  for (const [number, id] of ids.entries())
    for (const node of nodes.get(id) ?? [])
      if (node !== object) links.set(node, id === ids[0] ? 0 : number);
  const rests: readonly IPlace[] = ids.map((_, i): IPlace => place(still, i));

  const bound: INode[] = [];
  for (const [node, link] of links) {
    if (node === object || link === 0) continue;
    const parent: THREE.Object3D = node.parent!;
    let carrier: THREE.Object3D = parent;
    while (!links.has(carrier)) carrier = carrier.parent!;
    const above: number = links.get(carrier)!;
    // What rides the same link as the node above it never moves in it.
    if (above === link) continue;
    const upper: ReturnType<typeof restOf> = restOf(object, parent);
    const own: ReturnType<typeof restOf> = restOf(object, node);
    bound.push({
      node,
      link,
      above,
      scale: upper.scale,
      before: compose(inverse(upper.place), rests[above]!),
      after: compose(inverse(rests[link]!), own.place),
    });
  }
  const lift: IPlace = inverse(rests[0]!);
  // Pre-allocated scratch vectors and quaternions for zero-allocation per-frame updates.
  const posA: THREE.Vector3 = new THREE.Vector3();
  const posB: THREE.Vector3 = new THREE.Vector3();
  const posC: THREE.Vector3 = new THREE.Vector3();
  const rotA: THREE.Quaternion = new THREE.Quaternion();
  const rotB: THREE.Quaternion = new THREE.Quaternion();
  const rotC: THREE.Quaternion = new THREE.Quaternion();
  return (root, frames): void => {
    // Every place is worked out from the frames, so the order of the nodes is free.
    for (let i: number = 0; i < bound.length; ++i) {
      const { node, link, above, before, after, scale }: INode = bound[i]!;
      const aboveOff: number = 7 * above;
      const linkOff: number = 7 * link;
      // 1. aboveInv = inverse(place(frames, above))
      rotA.fromArray(frames, aboveOff + 3).conjugate();
      posA.fromArray(frames, aboveOff).negate().applyQuaternion(rotA);
      // 2. rel = compose(aboveInv, place(frames, link))
      posB.fromArray(frames, linkOff).applyQuaternion(rotA).add(posA);
      rotB.fromArray(frames, linkOff + 3);
      rotA.multiply(rotB);
      // 3. mid = compose(before, rel)
      posB.applyQuaternion(before.rotation).add(before.position);
      rotC.copy(before.rotation).multiply(rotA);
      // 4. final = compose(mid, after)
      posC.copy(after.position).applyQuaternion(rotC).add(posB);
      rotC.multiply(after.rotation);
      put(node, posC.divide(scale), rotC);
    }
    // compose(place(root, 0), lift)
    rotA.fromArray(root, 3);
    posA.fromArray(root, 0);
    posC.copy(lift.position).applyQuaternion(rotA).add(posA);
    rotC.copy(rotA).multiply(lift.rotation);
    put(object, posC, rotC);
  };
}

/** A node with what turns the frames of its link and of the link above it into its transform. */
interface INode {
  readonly node: THREE.Object3D;
  /** Number of its link, and that of the nearest node above it that a link carries. */
  readonly link: number;
  readonly above: number;
  /** Applied before and after the frame of its link in that of the link above. */
  readonly before: IPlace;
  readonly after: IPlace;
  /** What a metre of the motion is along each axis of its parent. */
  readonly scale: THREE.Vector3;
}

interface IPlace {
  readonly position: THREE.Vector3;
  readonly rotation: THREE.Quaternion;
}

/** How far three scales may differ and still count as one: the rounding of a few 32-bit products. */
const EVEN: number = 1e-6;

/** Where a node stands in the object of its model, in the metres of that object, and the scale of its axes. */
function restOf(
  object: THREE.Object3D,
  node: THREE.Object3D,
): { readonly place: IPlace; readonly scale: THREE.Vector3 } {
  const chain: THREE.Object3D[] = [];
  for (let at: THREE.Object3D = node; at !== object; at = at.parent!) {
    if (!at.parent)
      throw new Error(`The node "${node.name}" does not belong to the drawn model "${object.name}".`);
    chain.unshift(at);
  }
  const held: IPlace = {
    position: new THREE.Vector3(),
    rotation: new THREE.Quaternion(),
  };
  const scale: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
  for (const [i, link] of chain.entries()) {
    const { name, position, quaternion, scale: { x, y, z } }: THREE.Object3D = link;
    held.position.add(
      position.clone().multiply(scale).applyQuaternion(held.rotation),
    );
    held.rotation.multiply(quaternion).normalize();
    const uneven: boolean = Math.max(Math.abs(y - x), Math.abs(z - x)) >
      EVEN * Math.abs(x);
    if (uneven && i < chain.length - 1) setDrawFault(link, {
      code: "scale-sheared",
      message: `The node "${name}" is scaled by ${x}, ${y} and ${z}, which shears what turns below it. Scale it evenly, or scale the geometry.`,
    });
    scale.multiply(link.scale);
  }
  return { place: held, scale };
}

function place(frames: Float64Array, link: number): IPlace {
  return {
    position: new THREE.Vector3().fromArray(frames, 7 * link),
    rotation: new THREE.Quaternion().fromArray(frames, 7 * link + 3),
  };
}

/** A place in the axes of another one, in the axes of the world. */
function compose(outer: IPlace, inner: IPlace): IPlace {
  return {
    position: inner.position.clone().applyQuaternion(outer.rotation).add(
      outer.position,
    ),
    rotation: outer.rotation.clone().multiply(inner.rotation),
  };
}

function inverse({ position, rotation }: IPlace): IPlace {
  const back: THREE.Quaternion = rotation.clone().conjugate();
  return {
    position: position.clone().negate().applyQuaternion(back),
    rotation: back,
  };
}

/** A node that composes its own matrix no more gets it written. */
function put(
  node: THREE.Object3D,
  position: THREE.Vector3,
  rotation: THREE.Quaternion,
): void {
  node.position.copy(position);
  node.quaternion.copy(rotation).normalize();
  if (!node.matrixAutoUpdate) node.updateMatrix();
}
