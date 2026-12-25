import type { IAutoMovieStagedSample } from "@automovie/interface";
import type * as THREE from "three";

import { matrixOfLink } from "./matrixOfLink";

/** What turns the axes of a link into those of the world, or `null` while its body does not exist. */
export function frameOfLink(
  { bodies }: IAutoMovieStagedSample,
  body: number,
  link: number,
): THREE.Matrix4 | null {
  const sample: IAutoMovieStagedSample["bodies"][number] = bodies[body]!;
  return sample.type === "present" ? matrixOfLink(sample.frames, link) : null;
}
