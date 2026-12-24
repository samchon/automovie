import { AutoMovieGeometryTypography } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFont,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSurfaceGraphicLayerText,
} from "@automovie/interface";
import * as THREE from "three";

import { fontSourceFinding } from "../font-decoding/fontSourceFinding";
import type { IBuildSurfaceGraphicKeyProps } from "./IBuildSurfaceGraphicKeyProps";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { createSurfaceGraphicText } from "./createSurfaceGraphicText";
import { createSystemText } from "./createSystemText";
import { readTextRasterEdge } from "./readTextRasterEdge";
import { surfaceGraphicMesh } from "./surfaceGraphicMesh";

/**
 * Build the text mesh with the explicit font or a picture in the system font, which
 * also stands in, with an error, for a font that the shot does not have and for any
 * font under a text whose letters have to be shaped, as the browser does it. The
 * system's font differs between hosts, so text without a font has a warning. Before
 * each draw the picture is taken that is sharp at the size the view shows.
 */
export function surfaceGraphicTextMesh(
  layer: IAutoMovieSurfaceGraphicLayerText,
  props: IBuildSurfaceGraphicKeyProps,
  path: string,
): IAutoMovieResult<ISurfaceGraphicMesh, IAutoMovieConstraintError | IAutoMovieGeometryError, ISurfaceGraphicMesh | null> {
  const { width, depth, graphic, owned }: typeof props = props;
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];
  const warnings: readonly IAutoMovieConstraintError[] = layer.font === undefined
    ? [{
        ...fontSourceFinding(`${path}.font`, null,
          "The id of a font in the shot's font list.",
          "Surface graphic text names no font and is drawn in the font of the system, which may differ on another host",
          "Name a font of the shot to draw the same letters everywhere.",
        ),
        severity: "warning",
      }]
    : [];
  const font: IAutoMovieFont | undefined = layer.font === undefined
    ? undefined
    : props.font(layer.font);
  if (layer.font !== undefined && font === undefined)
    errors.push(fontSourceFinding(`${path}.font`, layer.font,
      "A decoded font in the shot's font list.",
      `Surface graphic text has no decoded font "${layer.font}" and is drawn in the font of the system`,
      "Name a valid shot font or omit the authored font override.",
    ));
  const shaped: boolean =
    font !== undefined && AutoMovieGeometryTypography.needsShaping(layer.text);
  if (shaped)
    errors.push(fontSourceFinding(`${path}.font`, layer.font,
      "A writing whose letters stand side by side in reading order.",
      `Surface graphic text has letters that join, run from right to left or carry separate marks, and is drawn in the font of the system instead of "${layer.font}"`,
      "Omit the authored font for this text.",
    ));
  if (font !== undefined && !shaped) {
    const fallbacks: IAutoMovieFont[] = [];
    for (const [index, id] of (layer.fallbacks ?? []).entries()) {
      const fallback: IAutoMovieFont | undefined = props.font(id);
      if (fallback !== undefined) fallbacks.push(fallback);
      else
        errors.push(fontSourceFinding(`${path}.fallbacks[${index}]`, id,
          "A decoded font in the shot's font list.",
          `Surface graphic text has no decoded fallback font "${id}" and is drawn without it`,
          "Name a valid shot font or remove this fallback.",
        ));
    }
    const lettering: ReturnType<typeof createSurfaceGraphicText> =
      createSurfaceGraphicText(width, depth, layer, font, path, fallbacks);
    if (!lettering.success) errors.push(...lettering.errors);
    const mesh: ISurfaceGraphicMesh | null = lettering.value === null
      ? null
      : surfaceGraphicMesh(
          lettering.value,
          createSurfaceGraphicMaterial(graphic.emission, layer.color),
          owned,
        );
    return errors.length === 0
      ? { success: true, value: mesh! }
      : { success: false, value: mesh, errors };
  }

  const text: ReturnType<typeof createSystemText> = createSystemText(
    width,
    depth,
    layer,
    path,
  );
  if (!text.success) errors.push(...text.errors);
  if (text.value === null) return { success: false, value: null, errors, warnings };
  const { at }: typeof text.value = text.value;
  owned.push(text.value);
  const quad: THREE.BufferGeometry = createSurfaceGraphicQuad(
    width,
    depth,
    layer,
  );
  const corners: readonly THREE.Vector3[] = [0, 1, 2, 3].map(
    (index: number): THREE.Vector3 =>
      new THREE.Vector3().fromBufferAttribute(
        quad.getAttribute("position"),
        index,
      ),
  );
  // The ink is in the picture, whose coloured glyphs keep their own.
  const material: ISurfaceGraphicMesh["material"] = createSurfaceGraphicMaterial(
    graphic.emission,
    { r: 1, g: 1, b: 1, a: layer.color.a },
    at(FIRST_EDGE),
  );
  const mesh: ISurfaceGraphicMesh = surfaceGraphicMesh(quad, material, owned);
  const viewport: THREE.Vector4 = new THREE.Vector4();
  mesh.onBeforeRender = (
    renderer: THREE.WebGLRenderer,
    _scene: THREE.Scene,
    camera: THREE.Camera,
  ): void => {
    renderer.getCurrentViewport(viewport);
    material.map = at(readTextRasterEdge(
      corners,
      mesh.matrixWorld,
      camera,
      { width: viewport.z, height: viewport.w },
      renderer.capabilities.maxTextureSize,
    ));
  };
  return errors.length === 0
    ? { success: true, value: mesh, warnings }
    : { success: false, value: mesh, errors, warnings };
}

/** Texels of the picture a text has until a view asks for one. */
const FIRST_EDGE: number = 64;
