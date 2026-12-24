import type {
  IAutoMovieSurfaceGraphicLayer,
  IAutoMovieSurfaceGraphicLayerImage,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IBuildSurfaceGraphicKeyProps } from "./IBuildSurfaceGraphicKeyProps";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { surfaceGraphicMesh } from "./surfaceGraphicMesh";

/**
 * One image layer's quad, fitted into its box by metric aspect, or null for an
 * image that could not be read.
 */
export function surfaceGraphicImageMesh(
  layer: IAutoMovieSurfaceGraphicLayerImage,
  props: IBuildSurfaceGraphicKeyProps,
): ISurfaceGraphicMesh | null {
  const texture: THREE.Texture | undefined = props.image(layer.asset);
  if (texture === undefined) return null;
  const pixels: { width: number; height: number } = {
    width: texture.width,
    height: texture.height,
  };
  const boxWidth: number = layer.width * props.width;
  const boxHeight: number = layer.height * props.depth;
  const ratio: number = pixels.width / pixels.height / (boxWidth / boxHeight);
  let box: IAutoMovieSurfaceGraphicLayer.IBox = layer;
  let uv: { u0: number; v0: number; u1: number; v1: number } = {
    u0: 0,
    v0: 0,
    u1: 1,
    v1: 1,
  };

  // A ratio above one means the image is wider than its box.
  if (layer.fit === "contain")
    box =
      ratio > 1
        ? {
            x: layer.x,
            width: layer.width,
            y: layer.y + (layer.height * (1 - 1 / ratio)) / 2,
            height: layer.height / ratio,
          }
        : {
            x: layer.x + (layer.width * (1 - ratio)) / 2,
            width: layer.width * ratio,
            y: layer.y,
            height: layer.height,
          };
  else if (layer.fit === "cover")
    uv =
      ratio > 1
        ? { u0: (1 - 1 / ratio) / 2, u1: (1 + 1 / ratio) / 2, v0: 0, v1: 1 }
        : { u0: 0, u1: 1, v0: (1 - ratio) / 2, v1: (1 + ratio) / 2 };
  return surfaceGraphicMesh(
    createSurfaceGraphicQuad(props.width, props.depth, box, uv),
    createSurfaceGraphicMaterial(
      props.graphic.emission,
      { r: 1, g: 1, b: 1, a: null },
      texture,
    ),
    props.owned,
  );
}
