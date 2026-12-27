import type { IInspectorPicture } from "./IInspectorPicture";

/**
 * Whether the shown layer of a picture was placed by `seekShot`, off the film
 * clock.
 */
export function isInspectorPictureByShot(
  picture: Pick<IInspectorPicture, "shown">,
): boolean {
  return picture.shown !== null && !picture.shown.live;
}
