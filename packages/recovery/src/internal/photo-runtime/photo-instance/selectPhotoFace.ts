import type { IPhotoFace } from "../../../photo/runtime/structures/IPhotoFace";
import type { IPhotoFacePoint } from "../../../photo/runtime/structures/IPhotoFacePoint";
import type { IPhotoInstance } from "../../../photo/runtime/structures/IPhotoInstance";
import type { IPhotoInstancePoint } from "../../../photo/runtime/structures/IPhotoInstancePoint";
import { selectPhotoInstance } from "./selectPhotoInstance";

/** Read the best instance of the detector `face` as a list of vertices, or null without one. */
export function selectPhotoFace(
  instances: readonly IPhotoInstance[],
): IPhotoFace | null {
  const found: IPhotoInstance | null = selectPhotoInstance(instances, "face");
  if (found === null) return null;
  const { region, scaleX, scaleY }: IPhotoInstance = found;
  return {
    region,
    scaleX,
    scaleY,
    points: found.points.map(
      ({ x, y }: IPhotoInstancePoint): IPhotoFacePoint => ({ x, y }),
    ),
  };
}
