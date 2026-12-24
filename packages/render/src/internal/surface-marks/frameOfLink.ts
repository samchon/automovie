import type { IAutoMovieStagedSample } from "@automovie/interface";
import * as THREE from "three";

/** What turns the axes of a link into those of the world, or `null` while its body does not exist. */
export function frameOfLink(
  { bodies }: IAutoMovieStagedSample,
  body: number,
  link: number,
): THREE.Matrix4 | null {
  const sample: IAutoMovieStagedSample["bodies"][number] = bodies[body]!;
  if (sample.type !== "present") return null;
  return new THREE.Matrix4().compose(
    new THREE.Vector3().fromArray(sample.frames, 7 * link),
    new THREE.Quaternion().fromArray(sample.frames, 7 * link + 3),
    new THREE.Vector3(1, 1, 1),
  );
}
