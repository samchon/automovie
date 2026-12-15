import type {
  IAutoMovieImage,
  IAutoMovieModel,
  IAutoMovieSurfaceGraphicLayerImage,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderPrepareSurfaceGraphicsProps } from "../../scene/material/IAutoMovieRenderPrepareSurfaceGraphicsProps";
import { decodeImage } from "../material-textures/decodeImage";

/**
 * Decode the model's carried image or load the asset through the host.
 */
export async function loadSurfaceGraphicImage(
  model: IAutoMovieModel,
  layer: IAutoMovieSurfaceGraphicLayerImage,
  label: string,
  props: IAutoMovieRenderPrepareSurfaceGraphicsProps,
): Promise<THREE.Texture> {
  const carried: IAutoMovieImage | undefined = (model.images ?? []).find(
    (image: IAutoMovieImage): boolean => image.id === layer.asset,
  );
  if (carried === undefined && props.loadImage === undefined)
    throw new Error(
      `Surface graphic "${label}" image "${layer.asset}" is neither carried by model "${model.id}" nor loadable without an image loader`,
    );
  return carried !== undefined
    ? decodeImage(carried)
    : props.loadImage!(layer.asset);
}
