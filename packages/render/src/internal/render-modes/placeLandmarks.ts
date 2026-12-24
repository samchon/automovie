import type {
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieLandmarkSet,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderLandmarkSupply } from "../../scene/viewer/IAutoMovieRenderLandmarkSupply";
import type { IInspectionFrameRay } from "../diagnostic-overlays/IInspectionFrameRay";
import type { IPreparedFrameInspectionRay } from "../diagnostic-overlays/IPreparedFrameInspectionRay";
import type { ISurfaceOwner } from "../diagnostic-overlays/ISurfaceOwner";
import type { ITrackRay } from "../diagnostic-overlays/ITrackRay";
import { aimTrackRay } from "../diagnostic-overlays/aimTrackRay";
import { findSurfaceOwners } from "../diagnostic-overlays/findSurfaceOwners";
import { hideTrackRays } from "../diagnostic-overlays/hideTrackRays";
import { placeSurfacePoint } from "../diagnostic-overlays/placeSurfacePoint";
import { prepareFrameInspectionRay } from "../diagnostic-overlays/prepareFrameInspectionRay";
import type { ILandmarkBody } from "./ILandmarkBody";
import type { ILandmarkFigure } from "./ILandmarkFigure";
import type { ILandmarkFrame } from "./ILandmarkFrame";
import type { IPoseLandmarks } from "./IPoseLandmarks";
import { listLandmarkBodies } from "./listLandmarkBodies";
import { prepareLandmarkProjection } from "./prepareLandmarkProjection";
import { readShownScene } from "./readShownScene";

/**
 * Place the points of a landmark set on every body that has it, in the pixels
 * of the frame.
 *
 * A point is the weighted sum of its joints' and surface places as the frame
 * poses them. One behind the camera, with a place the body lacks, or hidden
 * beyond its `cover` is absent. A surface that the page cannot tell of, such as
 * a cutout card, hides it too. A point outside the picture stays, so that a
 * limb runs on to the picture's edge.
 */
export function placeLandmarks(
  frame: ILandmarkFrame,
  supply: IAutoMovieRenderLandmarkSupply,
): ILandmarkFigure[] {
  return readShownScene(frame.scene, (): ILandmarkFigure[] => {
    const { scene, camera, width, height }: ILandmarkFrame = frame;
    const { set, figures }: IAutoMovieRenderLandmarkSupply = supply;
    const bodies: ILandmarkBody[] = listLandmarkBodies(scene, figures);
    const owners: ReadonlyMap<string, ISurfaceOwner | null> = findOwners();
    const project: ReturnType<typeof prepareLandmarkProjection> =
      prepareLandmarkProjection(frame);
    const placed: Map<string, IPoseLandmarks.IPixel>[] = [];
    const rays: ITrackRay[] = [];
    // The figure and the point of each ray, by the ray's index.
    const aimed: (readonly [Map<string, IPoseLandmarks.IPixel>, string])[] = [];
    let prepared: IPreparedFrameInspectionRay | undefined;
    for (const body of bodies) {
      const figure: Map<string, IPoseLandmarks.IPixel> = new Map();
      placed.push(figure);
      for (const { id, source, cover } of set.points) {
        const at: THREE.Vector3 | null = sum(body, source);
        const pixel: IPoseLandmarks.IPixel | null =
          at === null ? null : project(at);
        if (at === null || pixel === null) continue;
        figure.set(id, pixel);
        if (cover === undefined) continue;
        prepared ??= prepareFrameInspectionRay(camera);
        const ray: IInspectionFrameRay | null = prepared.ray(
          (pixel.x / width) * 2 - 1,
          1 - (pixel.y / height) * 2,
        );
        const aim: ITrackRay | null =
          ray === null ? null : aimTrackRay(aimed.length, ray, at, cover);
        if (aim === null) continue;
        rays.push(aim);
        aimed.push([figure, id]);
      }
    }
    const { hidden, doubtful }: ReturnType<typeof hideTrackRays> =
      hideTrackRays(scene, camera, rays);
    for (const index of [...hidden, ...doubtful]) {
      const [figure, id] = aimed[index]!;
      figure.delete(id);
    }
    return placed;

    /** The drawn surfaces that the set's points lie on. */
    function findOwners(): ReadonlyMap<string, ISurfaceOwner | null> {
      const wanted: Set<string> = new Set(
        bodies.flatMap((body: ILandmarkBody): string[] =>
          set.points.flatMap(({ source }): string[] =>
            source.flatMap((place: Source): string[] =>
              place.type === "surface" ? [locate(body, place.site)] : [],
            ),
          ),
        ),
      );
      return wanted.size === 0
        ? new Map()
        : findSurfaceOwners(scene, camera, wanted);
    }

    /** The world position of a point, or null while a place of it is missing. */
    function sum(
      body: ILandmarkBody,
      source: readonly Source[],
    ): THREE.Vector3 | null {
      const at: THREE.Vector3 = new THREE.Vector3();
      for (const place of source) {
        const part: THREE.Vector3 | null = stand(body, place);
        if (part === null) return null;
        at.addScaledVector(part, place.weight);
      }
      return at;
    }

    function stand(body: ILandmarkBody, place: Source): THREE.Vector3 | null {
      if (place.type === "surface") {
        const path: string = locate(body, place.site);
        return placeSurfacePoint(scene, owners.get(path), {
          ...place.site,
          path,
        });
      }
      const joint: THREE.Object3D | undefined = body.joints.get(place.joint);
      if (joint === undefined) return null;
      const { x, y, z } = place.offset ?? { x: 0, y: 0, z: 0 };
      return new THREE.Vector3(x, y, z).applyMatrix4(joint.matrixWorld);
    }
  });
}

type Source = IAutoMovieLandmarkSet.ISource;

/** The scene's path of a site below a body. */
function locate(
  body: ILandmarkBody,
  { path }: IAutoMovieDrawnSurfacePoint,
): string {
  return path === "" ? body.path : `${body.path}/${path}`;
}
