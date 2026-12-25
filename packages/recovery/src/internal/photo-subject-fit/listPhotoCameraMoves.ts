import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import { rotateRecoveryCameraFrame } from "../camera-calibration/rotateRecoveryCameraFrame";

/**
 * List the free values of a camera: three turns in radians, its place, then the
 * logarithm of its focal length or scale.
 */
export function listPhotoCameraMoves(
  camera: IPhotoSubjectView.ICamera,
): IMove[] {
  const moves: IMove[] = [];
  function put<T extends IPhotoSubjectView.ICamera>(
    size: number,
    apply: (camera: T, change: number) => T,
  ): void {
    moves.push({
      size,
      apply: (
        item: IPhotoSubjectView.ICamera,
        change: number,
      ): IPhotoSubjectView.ICamera =>
        apply(item as T, change),
    });
  }
  function axis(index: number, change: number): number[] {
    return [0, 1, 2].map((k: number): number => (k === index ? change : 0));
  }
  if (camera.type === "perspective") {
    if (camera.free?.includes("pose")) {
      for (let k: number = 0; k < 3; k++)
        put<IPhotoSubjectView.IPerspective>(1, (item, change) => ({
          ...item, pose: { ...item.pose, rotation: rotateRecoveryCameraFrame(item.pose.rotation, axis(k, change)) },
        }));
      const distance: number =
        AutoMovieGeometryMath.hypot(
          camera.pose.translation[0],
          camera.pose.translation[1],
          camera.pose.translation[2],
        ) || 1;
      for (let k: number = 0; k < 3; k++)
        put<IPhotoSubjectView.IPerspective>(distance, (item, change) => {
          const [x, y, z]: readonly number[] = item.pose.translation;
          const [a, b, c]: number[] = axis(k, change);
          return { ...item, pose: { ...item.pose, translation: [x! + a!, y! + b!, z! + c!] } };
        });
    }
    if (camera.free?.includes("focal"))
      put<IPhotoSubjectView.IPerspective>(1, (item, change) => ({
        ...item,
        intrinsic: item.intrinsic.map((value: number, k: number): number =>
          k === 0 || k === 1 || k === 4
            ? value * AutoMovieGeometryMath.exp(change)
            : value),
      }));
    return moves;
  }
  if (camera.free?.includes("pose")) {
    for (let k: number = 0; k < 3; k++)
      put<IPhotoSubjectView.IParallel>(1, (item, change) => ({
        ...item, rotation: rotateRecoveryCameraFrame(item.rotation, axis(k, change)),
      }));
    for (let k: number = 0; k < 2; k++)
      put<IPhotoSubjectView.IParallel>(
        Math.max(
          1,
          AutoMovieGeometryMath.hypot(camera.offset[0], camera.offset[1]),
        ),
        (item, change) => ({
          ...item,
          offset: [
            item.offset[0] + (k === 0 ? change : 0),
            item.offset[1] + (k === 1 ? change : 0),
          ],
        }),
      );
  }
  if (camera.free?.includes("scale"))
    put<IPhotoSubjectView.IParallel>(1, (item, change) => ({
      ...item,
      scale: item.scale * AutoMovieGeometryMath.exp(change),
    }));
  return moves;
}

/** One free value of a camera: its size for derivatives and how to change it. */
interface IMove {
  readonly size: number;
  readonly apply: (
    camera: IPhotoSubjectView.ICamera,
    change: number,
  ) => IPhotoSubjectView.ICamera;
}
