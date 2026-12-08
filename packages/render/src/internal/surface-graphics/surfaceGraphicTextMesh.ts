import type { IAutoMovieSurfaceGraphicLayerText } from "@automovie/interface";
import type * as THREE from "three";

import type { IBuildSurfaceGraphicKeyProps } from "./IBuildSurfaceGraphicKeyProps";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { createSurfaceGraphicText } from "./createSurfaceGraphicText";
import { createSystemTextTexture } from "./createSystemTextTexture";
import { surfaceGraphicMesh } from "./surfaceGraphicMesh";

/**
 * Build the text mesh with the explicit font or a system-font coverage map.
 */
export function surfaceGraphicTextMesh(
  layer: IAutoMovieSurfaceGraphicLayerText,
  props: IBuildSurfaceGraphicKeyProps,
): ISurfaceGraphicMesh {
  const { width, depth, graphic, owned }: typeof props = props;
  if (layer.font !== undefined)
    return surfaceGraphicMesh(
      createSurfaceGraphicText(width, depth, layer, props.font(layer.font)),
      createSurfaceGraphicMaterial(graphic.emission, layer.color),
      owned,
    );

  const texture: THREE.CanvasTexture<OffscreenCanvas> = createSystemTextTexture(
    width,
    depth,
    layer,
  );
  owned.push(texture);
  return surfaceGraphicMesh(
    createSurfaceGraphicQuad(width, depth, layer),
    createSurfaceGraphicMaterial(graphic.emission, layer.color, texture),
    owned,
  );
}
