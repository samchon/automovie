import type { IAutoMovieWholeBodyLandmarkState } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IPoseFigure } from "./IPoseFigure";
import type { IPoseLandmarks } from "./IPoseLandmarks";
import { POSE_WHOLEBODY_TOES } from "./POSE_WHOLEBODY_TOES";

/**
 * State what the whole-body pass drew of each landmark, in binding order, by
 * the rules `placePoseLandmarks` drew them with: a heel is never drawn, a toe
 * is drawn when its foot's keypoint was, and a face point when the camera sees
 * it. A landmark on no figure's skin has no place.
 *
 * @param figures The frame's figures, collected with their skins named.
 * @param placed Each figure's placed keypoints, parallel to `figures`.
 */
export function reportPoseLandmarks(
  landmarks: readonly AutoMovieRenderInspection.IPlacedLandmark[],
  figures: readonly IPoseFigure[],
  placed: readonly (IPoseLandmarks | null)[],
): IAutoMovieWholeBodyLandmarkState[] {
  return landmarks.map(
    ({
      index,
      path,
      point,
    }: AutoMovieRenderInspection.IPlacedLandmark): IAutoMovieWholeBodyLandmarkState => {
      const state = (
        value: IAutoMovieWholeBodyLandmarkState["state"],
      ): IAutoMovieWholeBodyLandmarkState => ({ index, path, state: value });
      if (index === 19 || index === 22) return state("undrawn");
      const owner: number = figures.findIndex(
        (figure: IPoseFigure): boolean => figure.skins?.has(path) === true,
      );
      if (owner === -1) return state("unavailable");
      if (index <= 22) {
        const foot: number = POSE_WHOLEBODY_TOES.findIndex(
          ({ toes }: { readonly toes: readonly [number, number] }): boolean =>
            toes.includes(index),
        );
        return state(
          (placed[owner]?.toes[foot] ?? null) === null ? "unavailable" : "drawn",
        );
      }
      if (point.state === "visible" && point.pixel !== null)
        return state("drawn");
      return state(
        point.state === "occluded" || point.state === "unresolved"
          ? "hidden"
          : "unavailable",
      );
    },
  );
}
