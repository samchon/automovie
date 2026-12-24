import type { IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";
import * as THREE from "three";

/** A node with what turns the frames of its link and of the link above it into its transform. */
interface INode {
  readonly node: THREE.Object3D;
  /** Number of its link, and that of the nearest node above it that a link carries. */
  readonly link: number;
  readonly above: number;
  /** Applied before and after the frame of its link in that of the link above. */
  readonly before: IPlace;
  readonly after: IPlace;
  /** What a metre of the motion is in the axes of its parent. */
  readonly scale: number;
}

interface IPlace {
  readonly position: THREE.Vector3;
  readonly rotation: THREE.Quaternion;
}

/** How far three scales may differ and still count as one: the rounding of a few 32-bit products. */
const EVEN: number = 1e-6;

/**
 * Bind the nodes of a model to the links of its rig, and return what writes the
 * frames of one sample.
 *
 * Every node keeps its place in its link as it was at rest, so the model has to be
 * at rest now. It does not matter whether a node stands in the frame of its joint
 * or beside it, nor what fixed nodes lie between two links. The root link moves the
 * object of the model, and with it everything that no other link carries. Place and
 * attitude are both written, so a drawer slides as a door turns.
 *
 * A node keeps its own scale. A scale above it is allowed as long as it is the same
 * along all three axes, because a turned part would be sheared by any other one.
 *
 * @param nodes The nodes that ride each link, by the id of the link.
 */
export function prepareStagedNodes(
  object: THREE.Object3D,
  nodes: ReadonlyMap<string, readonly THREE.Object3D[]>,
  rig: IAutoMovieResolvedRig,
): (frames: Float64Array) => void {
  const links: Map<THREE.Object3D, number> = new Map([[object, 0]]);
  for (const [number, { id }] of rig.links.entries())
    for (const node of nodes.get(id) ?? []) if (node !== object) links.set(node, number);
  const [base] = nodes.get(rig.links[0]!.id) ?? [];
  const root: IPlace = base && base !== object ? restOf(object, base).place :
    { position: new THREE.Vector3(), rotation: new THREE.Quaternion() };
  const swept: ReturnType<typeof AutoMovieKinematicsTreeSweep.sweep> = AutoMovieKinematicsTreeSweep.sweep({ rig, want: {}, pose: {
    body: 0, velocity: null, rates: null, root: { position: { x: root.position.x, y: root.position.y, z: root.position.z },
      rotation: { x: root.rotation.x, y: root.rotation.y, z: root.rotation.z, w: root.rotation.w } },
    values: Float64Array.from(rig.coordinates, ({ rest }): number => rest),
  } });
  if (!swept.success) throw new Error(swept.errors[0]!.reason, { cause: swept.errors });
  const rests: readonly IPlace[] = rig.links.map((_, i): IPlace => place(swept.value.frames, i));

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
    bound.push({ node, link, above, scale: upper.scale,
      before: compose(inverse(upper.place), rests[above]!), after: compose(inverse(rests[link]!), own.place) });
  }
  const lift: IPlace = inverse(root);
  return (frames): void => {
    // Every place is worked out from the sample, so the order of the nodes is free.
    for (const { node, link, above, before, after, scale } of bound) {
      const { position, rotation }: IPlace =
        compose(compose(before, compose(inverse(place(frames, above)), place(frames, link))), after);
      put(node, position.divideScalar(scale), rotation);
    }
    const { position, rotation }: IPlace = compose(place(frames, 0), lift);
    put(object, position, rotation);
  };
}

/** Where a node stands in the object of its model, in the metres of that object, and the scale of its axes. */
function restOf(object: THREE.Object3D, node: THREE.Object3D): { readonly place: IPlace; readonly scale: number } {
  const chain: THREE.Object3D[] = [];
  for (let at: THREE.Object3D = node; at !== object; at = at.parent!) {
    if (!at.parent) throw new Error(`The node "${node.name}" does not belong to the drawn model "${object.name}".`);
    chain.unshift(at);
  }
  const held: IPlace = { position: new THREE.Vector3(), rotation: new THREE.Quaternion() };
  let scale: number = 1;
  for (const [i, { name, position, quaternion, scale: { x, y, z } }] of chain.entries()) {
    held.position.add(position.clone().multiplyScalar(scale).applyQuaternion(held.rotation));
    held.rotation.multiply(quaternion).normalize();
    const uneven: boolean = Math.max(Math.abs(y - x), Math.abs(z - x)) > EVEN * Math.abs(x);
    if (uneven && i < chain.length - 1)
      throw new Error(`The node "${name}" is scaled by ${x}, ${y} and ${z}, which would shear what turns below it. Scale it evenly, or scale the geometry.`);
    scale *= x;
  }
  return { place: held, scale };
}

function place(frames: Float64Array, link: number): IPlace {
  return { position: new THREE.Vector3().fromArray(frames, 7 * link), rotation: new THREE.Quaternion().fromArray(frames, 7 * link + 3) };
}

/** A place in the axes of another one, in the axes of the world. */
function compose(outer: IPlace, inner: IPlace): IPlace {
  return {
    position: inner.position.clone().applyQuaternion(outer.rotation).add(outer.position),
    rotation: outer.rotation.clone().multiply(inner.rotation),
  };
}

function inverse({ position, rotation }: IPlace): IPlace {
  const back: THREE.Quaternion = rotation.clone().conjugate();
  return { position: position.clone().negate().applyQuaternion(back), rotation: back };
}

/** A node that composes its own matrix no more gets it written. */
function put(node: THREE.Object3D, position: THREE.Vector3, rotation: THREE.Quaternion): void {
  node.position.copy(position);
  node.quaternion.copy(rotation).normalize();
  if (!node.matrixAutoUpdate) node.updateMatrix();
}
