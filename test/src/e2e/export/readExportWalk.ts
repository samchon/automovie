import * as THREE from "three";

import { readExportSkin } from "./readExportSkin";

/** Keep the replays in the recipient. Only one complete surface crosses the browser boundary. */
export async function readExportWalk(
  uri: string,
  probes: number[],
  walk: { times: number[]; tracks: number; pointers: string[]; eyes: number[]; arm: number; finger: number },
) {
  const restEyes: number[] = [];
  const frames: { eyes: number[]; position: number[]; rotations: number[][] }[] = [];
  let bones: THREE.Bone[] = [];
  const vertices = await readExportSkin(uri, probes, walk, (
    skin,
    gltf,
    rest,
  ) => {
    if (rest)
      bones = walk.pointers.map((pointer) => {
        const bone = skin.skeleton.bones.find((b) => "/nodes/" + gltf.parser.associations.get(b)?.nodes === pointer);
        if (!bone) throw new Error("Missing joint " + pointer);
        return bone;
      });
    const eyes = walk.eyes.flatMap((i) => bones[i]!.getWorldPosition(new THREE.Vector3()).toArray());
    if (rest) restEyes.push(...eyes);
    else {
      const root = bones[0]!.parent!;
      frames.push({
        eyes, position: root.position.toArray(), rotations: [root, ...bones].map((
          b,
        ) => b.quaternion.toArray()),
      });
    }
  });
  const width = vertices.length / probes.length;
  const forward = probes.slice(0, -1).reverse();
  const shuffled = [
    ...forward.filter((_, i) => i % 2),
    ...forward.filter((_, i) => !(i % 2)).reverse(),
  ];
  for (const order of [forward, shuffled]) {
    const again = await readExportSkin(uri, order, walk);
    if (again.length !== order.length * width)
      throw new Error("Inconsistent walk size.");
    for (const [i, t] of order.entries()) {
      const offset = probes.indexOf(t) * width;
      for (let j = 0; j < width; ++j)
        if (again[i * width +
          j] !== vertices[offset +
          j])
          throw new Error("History-dependent skin at " + t);
    }
  }
  const end = [probes[0]!];
  const omitted = await readExportSkin(uri, end, {
    ...walk,
    omit: walk.pointers[walk.arm]!,
  });
  const perturbed = await readExportSkin(uri, end, walk, (skin, gltf, rest) => {
    if (rest) return;
    const index = (id: number) => skin.skeleton.bones.findIndex((bone) =>
      "/nodes/" + gltf.parser.associations.get(bone)?.nodes === walk.pointers[id]);
    const arm = skin.skeleton.bones[index(walk.arm)]!;
    const finger = index(walk.finger);
    const origin = arm.getWorldPosition(new THREE.Vector3());
    const vertex = new THREE.Vector3();
    const tip = new THREE.Vector3();
    const ids = skin.geometry.getAttribute("skinIndex");
    let lever = 0;
    for (let i = 0; i < ids.count; ++i) {
      if (ids.getX(i) !== finger) continue;
      skin.getVertexPosition(i, vertex).applyMatrix4(skin.matrixWorld);
      if (vertex.distanceTo(origin) > lever) {
        lever = vertex.distanceTo(origin);
        tip.copy(vertex);
      }
    }
    // Turn the arm about a perpendicular axis for a 1 mm chord at the fingertip.
    if (!(lever > 0.0005)) throw new Error("No distal lever.");
    const axis = tip.sub(origin).cross(new THREE.Vector3(1, 0, 0)).normalize()
      .applyQuaternion(arm.getWorldQuaternion(new THREE.Quaternion()).invert());
    arm.rotateOnAxis(axis, 2 * Math.asin(0.001 / (2 * lever)));
    gltf.scene.updateMatrixWorld(true);
  });
  return { restEyes, frames, vertices, omitted, perturbed };
}
