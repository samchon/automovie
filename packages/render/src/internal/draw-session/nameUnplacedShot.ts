import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { setDrawFault } from "../draw-faults/setDrawFault";

/**
 * Name on a scene that a shot of its film is not drawn where the film shows it.
 *
 * What a subject cannot place at one second it cannot place at any, and a picture
 * may be summed from several placements. So the fault stays with the scene.
 *
 * @param about The shot, or `cut` for a whole edit that nobody reads.
 */
export function nameUnplacedShot(
  { scene }: Partial<Pick<IAutoMovieRenderDrawScene, "scene">>,
  about: string,
  message: string,
): void {
  if (scene !== undefined)
    setDrawFault(scene, { code: "shot-unplaced", about, message });
}
