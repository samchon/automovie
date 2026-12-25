import type { IPhotoInstance } from "../../../photo/runtime/structures/IPhotoInstance";
import type { IPhotoPerson } from "../../../photo/runtime/structures/IPhotoPerson";
import type { IPhotoPoseSite } from "../../../photo/runtime/structures/IPhotoPoseSite";
import { selectPhotoInstance } from "./selectPhotoInstance";

/**
 * Read the best instance of the detector `person` as a scored pose with a
 * foreground.
 *
 * @returns Null without one, or when the detector gives no score, foreground
 * or confidence of a point. Its findings then stand in the instances alone.
 */
export function selectPhotoPerson(
  instances: readonly IPhotoInstance[],
): IPhotoPerson | null {
  const found: IPhotoInstance | null = selectPhotoInstance(instances, "person");
  if (found === null || found.score === null || found.silhouette === null)
    return null;
  const sites: IPhotoPoseSite[] = [];
  for (const { name, x, y, confidence } of found.points) {
    if (confidence === null) return null;
    sites.push({ name, x, y, visibility: confidence });
  }
  return { pose: { score: found.score, sites }, silhouette: found.silhouette };
}
