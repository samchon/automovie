import * as THREE from "three";

/**
 * What turns the axes of a link into those in which the frames are given.
 *
 * @param frames Seven numbers for each link: its place and its unit quaternion.
 */
export function matrixOfLink(
  frames: ArrayLike<number>,
  link: number,
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3().fromArray(frames, 7 * link),
    new THREE.Quaternion().fromArray(frames, 7 * link + 3),
    new THREE.Vector3(1, 1, 1),
  );
}
