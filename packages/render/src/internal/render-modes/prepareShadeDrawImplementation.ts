import type { IAutoMovieWholeBodyLandmarkState } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IPoseCoco18Scratch } from "./IPoseCoco18Scratch";
import type { IRelativeDepthScratch } from "./IRelativeDepthScratch";
import { createPoseCoco18Scratch } from "./createPoseCoco18Scratch";
import { createRelativeDepthScratch } from "./createRelativeDepthScratch";
import { disposePoseCoco18Scratch } from "./disposePoseCoco18Scratch";
import { disposeRelativeDepthScratch } from "./disposeRelativeDepthScratch";
import { drawPoseCoco18Pass } from "./drawPoseCoco18Pass";
import { drawRelativeDepthPass } from "./drawRelativeDepthPass";

/**
 * The shade-draw dispatcher the inspection hosts draw through: `relative`
 * depth through its float-target normalization pipeline, `coco18` and
 * `coco-wholebody` pose through the keypoint rasterizer, the latter with the
 * frame's placed landmarks, every other shade a plain render of the
 * shaded scene. A host that cannot drive render targets — no real WebGL
 * renderer — always takes the plain render.
 */
export function prepareShadeDrawImplementation(): AutoMovieRenderInspection.IPreparedShadeDraw {
  const depth: IRelativeDepthScratch = createRelativeDepthScratch();
  const pose: IPoseCoco18Scratch = createPoseCoco18Scratch();
  let disposed: boolean = false;
  return {
    draw(props: AutoMovieRenderInspection.IDrawShadeProps): void {
      if (disposed) throw new Error("The shade draw was disposed.");
      if (
        props.shade === "depth" &&
        props.depth === "relative" &&
        props.webgl
      )
        drawRelativeDepthPass(
          depth,
          props.renderer,
          props.scene,
          props.camera,
          props.width,
          props.height,
        );
      else if (
        props.shade === "pose" &&
        (props.pose === "coco18" || props.pose === "coco-wholebody") &&
        props.webgl
      ) {
        const landmarks: readonly AutoMovieRenderInspection.IPlacedLandmark[] =
          props.pose === "coco-wholebody" ? (props.landmarks ?? []) : [];
        const states: IAutoMovieWholeBodyLandmarkState[] = drawPoseCoco18Pass(
          pose,
          props.renderer,
          props.scene,
          props.camera,
          props.width,
          props.height,
          landmarks,
        );
        if (landmarks.length !== 0) props.onLandmarks?.(states);
      } else props.renderer.render(props.scene, props.camera);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      disposeRelativeDepthScratch(depth);
      disposePoseCoco18Scratch(pose);
    },
  };
}
