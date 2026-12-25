import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

import type { IPlayKeys } from "./IPlayKeys";
import type { IReceivedPlay } from "./IReceivedPlay";
import { readExportSkin } from "./readExportSkin";

/**
 * Seek a moving skin in the recipient and report every frame and every vertex.
 *
 * All replays stay in the recipient. A second pass turns each bone of the skin
 * by hand and drops its channel, to show what a wrong bone does to the picture.
 */
export async function readExportPlay(
  uri: string,
  probes: number[],
  play: IPlayKeys,
): Promise<IReceivedPlay> {
  const { pointers }: IPlayKeys = play;
  const nodes: number[][][] = [];
  let frames: THREE.Object3D[] = [];
  const vertices: number[] = await readExportSkin(uri, probes, play, (
    _skin: THREE.SkinnedMesh,
    gltf: GLTF,
    rest: boolean,
  ): void => {
    if (rest) frames = findFrames(gltf, pointers);
    else nodes.push(frames.map(({ matrixWorld }: THREE.Object3D): number[] => matrixWorld.toArray()));
  });
  const width: number = vertices.length / probes.length;
  const forward: number[] = probes.slice(0, -1).reverse();
  const shuffled: number[] = [
    ...forward.filter((_: number, i: number): boolean => i % 2 === 1),
    ...forward.filter((_: number, i: number): boolean => i % 2 === 0).reverse(),
  ];
  for (const order of [forward, shuffled]) {
    const again: number[] = await readExportSkin(uri, order, play);
    if (again.length !== order.length * width)
      throw new Error("Inconsistent size of the skin.");
    for (const [i, t] of order.entries()) {
      const offset: number = probes.indexOf(t) * width;
      for (let j: number = 0; j < width; ++j)
        if (again[i * width +
          j] !== vertices[offset +
          j])
          throw new Error("History-dependent skin at " + t);
    }
  }
  let turned: (number | null)[] = [];
  let dropped: number[] = [];
  let opening: THREE.Quaternion[] = [];
  await readExportSkin(uri, [probes[0]!], play, (
    skin: THREE.SkinnedMesh,
    _gltf: GLTF,
    rest: boolean,
  ): void => {
    const { bones } = skin.skeleton;
    if (rest) {
      opening = bones.map(({ quaternion }: THREE.Bone): THREE.Quaternion => quaternion.clone());
      return;
    }
    turned = bones.flatMap((_: THREE.Bone, index: number): (number | null)[] => turnBone(skin, index));
    dropped = bones.map((bone: THREE.Bone, index: number): number => {
      const before: THREE.Vector3[] = surface(skin);
      const kept: THREE.Quaternion = bone.quaternion.clone();
      bone.quaternion.copy(opening[index]!);
      const after: THREE.Vector3[] = surface(skin);
      bone.quaternion.copy(kept);
      return after.reduce((
        most: number,
        point: THREE.Vector3,
        i: number,
      ): number =>
        Math.max(most, point.distanceTo(before[i]!)), 0);
    });
    surface(skin);
  });
  return { nodes, vertices, turned, dropped };
}

/** Find the object that the loader made from each node of the document. */
function findFrames(gltf: GLTF, pointers: readonly string[]): THREE.Object3D[] {
  const objects: Map<string, THREE.Object3D> = new Map();
  gltf.scene.traverse((object: THREE.Object3D): void => {
    const node: number | undefined = gltf.parser.associations.get(object)?.nodes;
    if (node !== undefined && !objects.has("/nodes/" + node))
      objects.set("/nodes/" + node, object);
  });
  return pointers.map((pointer: string): THREE.Object3D => {
    const object: THREE.Object3D | undefined = objects.get(pointer);
    if (!object) throw new Error("Missing frame " + pointer);
    return object;
  });
}

/** Turn one bone about each of its axes by one millimetre at its farthest vertex. */
function turnBone(skin: THREE.SkinnedMesh, index: number): (number | null)[] {
  const bone: THREE.Bone = skin.skeleton.bones[index]!;
  const carried: number[] = carriedVertices(skin, bone);
  const before: THREE.Vector3[] = surface(skin);
  const toBone: THREE.Matrix4 = bone.matrixWorld.clone().invert();
  const point: THREE.Vector3 = new THREE.Vector3();
  return [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)].map((
    axis: THREE.Vector3,
  ): number | null => {
    let vertex: number = -1;
    // Nearer to the axis no turn moves a vertex by one millimetre.
    let lever: number = 0.0005;
    for (const i of carried) {
      point.copy(before[i]!).applyMatrix4(toBone);
      const distance: number = point.addScaledVector(axis, -point.dot(axis)).length();
      if (distance > lever) [vertex, lever] = [i, distance];
    }
    if (vertex < 0) return null;
    const kept: THREE.Quaternion = bone.quaternion.clone();
    // A chord of one millimetre at this lever.
    bone.rotateOnAxis(axis, 2 * Math.asin(0.001 / (2 * lever)));
    const moved: number = surface(skin)[vertex]!.distanceTo(before[vertex]!);
    bone.quaternion.copy(kept);
    surface(skin);
    return moved;
  });
}

/** List the vertices that a bone and its descendants carry alone. */
function carriedVertices(skin: THREE.SkinnedMesh, bone: THREE.Bone): number[] {
  const branch: Set<number> = new Set();
  bone.traverse((object: THREE.Object3D): void => {
    const index: number = skin.skeleton.bones.indexOf(object as THREE.Bone);
    if (index >= 0) branch.add(index);
  });
  const joints: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = skin.geometry.getAttribute(
    "skinIndex",
  );
  const weights: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = skin.geometry.getAttribute(
    "skinWeight",
  );
  const vertices: number[] = [];
  for (let i: number = 0; i < joints.count; ++i) {
    let foreign: number = 0;
    for (let slot: number = 0; slot < 4; ++slot)
      if (!branch.has(joints.getComponent(i, slot)))
        foreign += weights.getComponent(i, slot);
    if (foreign === 0) vertices.push(i);
  }
  return vertices;
}

/** Place every vertex of the skin in the world as its bones stand now. */
function surface(skin: THREE.SkinnedMesh): THREE.Vector3[] {
  let root: THREE.Object3D = skin;
  while (root.parent) root = root.parent;
  root.updateMatrixWorld(true);
  return Array.from(
    { length: skin.geometry.getAttribute("position").count },
    (_: unknown, i: number): THREE.Vector3 =>
      skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(
        skin.matrixWorld,
      ),
  );
}
