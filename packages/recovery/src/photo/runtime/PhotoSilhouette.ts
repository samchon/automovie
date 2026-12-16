import { readPhotoSilhouetteExtent } from "../../internal/photo-runtime/photo-silhouette/readPhotoSilhouetteExtent";
import { readPhotoSilhouetteRuns } from "../../internal/photo-runtime/photo-silhouette/readPhotoSilhouetteRuns";
import type { IPhotoSilhouette } from "./structures/IPhotoSilhouette";
import type { IPhotoSilhouetteExtent } from "./structures/IPhotoSilhouetteExtent";
import type { IPhotoSilhouetteRun } from "./structures/IPhotoSilhouetteRun";

/**
 * Readings of a detected foreground at the photo's pixel centres.
 *
 * They report where the foreground's edges are, never which run is the torso
 * or whether an edge is skin, clothing or hair: a person chooses and confirms
 * them before they become a measure's level or width.
 */
export namespace PhotoSilhouette {
  /**
   * The foreground runs crossing one photo row, left to right.
   *
   * @param silhouette The detected foreground.
   * @param y The photo row, at pixel-centre coordinates.
   * @returns The runs; empty off the photo or without foreground on the row.
   */
  export function runs(
    silhouette: IPhotoSilhouette,
    y: number,
  ): IPhotoSilhouetteRun[] {
    return readPhotoSilhouetteRuns(silhouette, y);
  }

  /**
   * The foreground's highest and lowest rows.
   *
   * @param silhouette The detected foreground.
   * @returns The extent, or null without foreground.
   */
  export function extent(
    silhouette: IPhotoSilhouette,
  ): IPhotoSilhouetteExtent | null {
    return readPhotoSilhouetteExtent(silhouette);
  }
}
