import type * as THREE from "three";

import type { ILandmarkFigure } from "./ILandmarkFigure";
import type { IPoseCoco18Pose } from "./IPoseCoco18Pose";
import type { IPoseLandmarks } from "./IPoseLandmarks";

/**
 * One person's keypoints under the ids of `HUMAN_KEYPOINT_LAYERS`: the joints
 * of its pose by their pixels and the bound toe and face points as they were
 * placed.
 *
 * Two skins of one person may bind the same face point. Each further one is a
 * figure of its own, so that both are drawn.
 */
export function placeHumanKeypoints(
  project: (point: THREE.Vector3) => IPoseLandmarks.IPixel | null,
  pose: IPoseCoco18Pose,
  bound: IPoseLandmarks | null,
): ILandmarkFigure[] {
  const person: Map<string, IPoseLandmarks.IPixel> = new Map();
  function set(id: string, pixel: IPoseLandmarks.IPixel | null): void {
    if (pixel !== null) person.set(id, pixel);
  }
  for (const [name, joints] of [
    ["body", pose.body],
    ["leftHand", pose.leftHand],
    ["rightHand", pose.rightHand],
  ] as const)
    joints?.forEach((joint: THREE.Vector3 | null, index: number): void =>
      set(`${name}.${index}`, joint === null ? null : project(joint)),
    );
  bound?.toes.forEach(
    (toe: IPoseLandmarks.IPixel | null, foot: number): void =>
      set(`toe.${foot}`, toe),
  );
  const figures: Map<string, IPoseLandmarks.IPixel>[] = [person];
  for (const { index, pixel } of bound?.face ?? []) {
    const id: string = `face.${index}`;
    let free: Map<string, IPoseLandmarks.IPixel> | undefined = figures.find(
      (figure: ILandmarkFigure): boolean => !figure.has(id),
    );
    if (free === undefined) {
      free = new Map();
      figures.push(free);
    }
    free.set(id, pixel);
  }
  return figures;
}
