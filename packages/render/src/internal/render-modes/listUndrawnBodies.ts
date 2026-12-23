import type { IAutoMovieLandmarkSet } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderLandmarkSupply } from "../../scene/viewer/IAutoMovieRenderLandmarkSupply";
import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILandmarkBody } from "./ILandmarkBody";
import { listLandmarkBodies } from "./listLandmarkBodies";
import { readShownScene } from "./readShownScene";

/**
 * The visible bodies that a keypoint picture leaves out, by path: the supplied
 * ones without the places of any point, and every other one with a skeleton of
 * its own, by the first skin of the skeleton.
 *
 * @param supply The set drawn and its bodies.
 * @param draws Whether the picture draws a skeleton without a supply, by its
 *   bones' names. None is when absent.
 */
export function listUndrawnBodies(
  scene: THREE.Scene,
  supply: IAutoMovieRenderLandmarkSupply | undefined,
  draws: (bones: ReadonlySet<string>) => boolean = (): boolean => false,
): string[] {
  return readShownScene(scene, (): string[] => {
    const bodies: ILandmarkBody[] =
      supply === undefined ? [] : listLandmarkBodies(scene, supply.figures);
    const paths: string[] = bodies
      .filter(
        ({ joints }: ILandmarkBody): boolean =>
          !supply!.set.points.some(
            ({ source }: IAutoMovieLandmarkSet.IPoint): boolean =>
              source.every(
                (place: IAutoMovieLandmarkSet.ISource): boolean =>
                  place.type === "surface" || joints.has(place.joint),
              ),
          ),
      )
      .map(({ path }: ILandmarkBody): string => path);
    const seen: Set<THREE.Skeleton> = new Set();
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (!isSkinnedMesh(object) || seen.has(object.skeleton)) return;
      seen.add(object.skeleton);
      const path: string = readRenderInspectionPath({ root: scene, object });
      if (
        bodies.some(
          (body: ILandmarkBody): boolean =>
            path === body.path || path.startsWith(`${body.path}/`),
        ) ||
        draws(
          new Set(
            object.skeleton.bones.map(({ name }: THREE.Bone): string => name),
          ),
        )
      )
        return;
      paths.push(path);
    });
    return paths;
  });
}
