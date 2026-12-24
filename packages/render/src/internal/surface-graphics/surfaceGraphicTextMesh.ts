import type {
  IAutoMovieConstraintError,
  IAutoMovieFont,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSurfaceGraphicLayerText,
} from "@automovie/interface";

import { fontSourceFinding } from "../font-decoding/fontSourceFinding";
import type { IBuildSurfaceGraphicKeyProps } from "./IBuildSurfaceGraphicKeyProps";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { createSurfaceGraphicText } from "./createSurfaceGraphicText";
import { createSystemTextTexture } from "./createSystemTextTexture";
import { surfaceGraphicMesh } from "./surfaceGraphicMesh";

/**
 * Build the text mesh with the explicit font or a system-font coverage map, which
 * also stands in, with a finding, for a font that the shot does not have.
 */
export function surfaceGraphicTextMesh(
  layer: IAutoMovieSurfaceGraphicLayerText,
  props: IBuildSurfaceGraphicKeyProps,
  path: string,
): IAutoMovieResult<ISurfaceGraphicMesh, IAutoMovieConstraintError | IAutoMovieGeometryError, ISurfaceGraphicMesh | null> {
  const { width, depth, graphic, owned }: typeof props = props;
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];
  const font: IAutoMovieFont | undefined = layer.font === undefined ? undefined : props.font(layer.font);
  if (layer.font !== undefined && font === undefined)
    errors.push(fontSourceFinding(`${path}.font`, layer.font,
      "A decoded font in the shot's font list.",
      `Surface graphic text has no decoded font "${layer.font}" and is drawn in the font of the system`,
      "Name a valid shot font or omit the authored font override.",
    ));
  if (font !== undefined) {
    const lettering: ReturnType<typeof createSurfaceGraphicText> =
      createSurfaceGraphicText(width, depth, layer, font, path);
    const mesh: ISurfaceGraphicMesh | null = lettering.value === null
      ? null
      : surfaceGraphicMesh(
          lettering.value,
          createSurfaceGraphicMaterial(graphic.emission, layer.color),
          owned,
        );
    return lettering.success
      ? { ...lettering, value: mesh! }
      : { ...lettering, value: mesh };
  }

  const texture: ReturnType<typeof createSystemTextTexture> = createSystemTextTexture(
    width,
    depth,
    layer,
    path,
  );
  if (!texture.success) errors.push(...texture.errors);
  if (texture.value === null) return { success: false, value: null, errors };
  owned.push(texture.value);
  const mesh: ISurfaceGraphicMesh = surfaceGraphicMesh(
    createSurfaceGraphicQuad(width, depth, layer),
    createSurfaceGraphicMaterial(graphic.emission, layer.color, texture.value),
    owned,
  );
  return errors.length === 0
    ? { success: true, value: mesh }
    : { success: false, value: mesh, errors };
}
