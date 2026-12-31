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
import { keepCoveredLetters } from "../font-decoding/keepCoveredLetters";
import type { IBuildSurfaceGraphicKeyProps } from "./IBuildSurfaceGraphicKeyProps";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { createSurfaceGraphicText } from "./createSurfaceGraphicText";
import { createSystemText } from "./createSystemText";
import { readTextRasterEdge } from "./readTextRasterEdge";
import { surfaceGraphicMesh } from "./surfaceGraphicMesh";

/**
 * Build the text mesh from the outlines of the layer's font. A text whose letters
 * have to be shaped is a picture that the browser sets in the same font; a letter
 * that neither the font nor a fallback has is left out with an error.
 *
 * A picture in the system's font stands for a text without a font, and with an error
 * for a font that the shot or the browser does not have. That font differs between
 * hosts, so text without a font has a warning. Before each draw the picture is taken
 * that is sharp at the size the view shows.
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
    font !== undefined &&
    (props.text ?? AutoMovieGeometryTypography).needsShaping(layer.text);
  const fallbacks: IAutoMovieFont[] = [];
  const held: { family: string; font: IAutoMovieFont }[] = [];
  function hold(id: string, face: IAutoMovieFont, field: string): void {
    const family: string | undefined = props.families?.get(id);
    if (family !== undefined) held.push({ family, font: face });
    else
      errors.push(fontSourceFinding(`${path}.${field}`, id,
        "A font that the browser holds, for letters that it has to shape.",
        `Surface graphic text has letters that join, run from right to left or carry separate marks, and the browser that shapes them does not hold the font "${id}"`,
        "Draw in a browser, with a font file that it takes.",
      ));
  }
  if (font !== undefined) {
    if (shaped) hold(layer.font!, font, "font");
    for (const [index, id] of (layer.fallbacks ?? []).entries()) {
      const fallback: IAutoMovieFont | undefined = props.font(id);
      if (fallback === undefined)
        errors.push(fontSourceFinding(`${path}.fallbacks[${index}]`, id,
          "A decoded font in the shot's font list.",
          `Surface graphic text has no decoded fallback font "${id}" and is drawn without it`,
          "Name a valid shot font or remove this fallback.",
        ));
      else if (shaped) hold(id, fallback, `fallbacks[${index}]`);
      else fallbacks.push(fallback);
    }
  }
  if (font !== undefined && !shaped) {
    const lettering: ReturnType<typeof createSurfaceGraphicText> =
      createSurfaceGraphicText(width, depth, layer, font, path, fallbacks, props.text?.prepareGeometry);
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

  // Another font of the system would stand in for a missing letter in silence.
  const covered: ReturnType<typeof keepCoveredLetters> = held.length === 0
    ? { text: layer.text, missing: [] }
    : keepCoveredLetters(
        layer.text,
        held.map((face): IAutoMovieFont => face.font),
      );
  for (const letter of covered.missing)
    errors.push(fontSourceFinding(`${path}.text`, letter,
      "A glyph for each authored letter.",
      `No font of the text has the letter "${letter}" (U+${letter.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}), so it is left out`,
      "Add a fallback font that has this letter, or replace it.",
    ));
  const text: ReturnType<typeof createSystemText> = createSystemText(
    width,
    depth,
    { ...layer, text: covered.text },
    path,
    held.map(({ family }): string => family),
    props.text?.prepareBreaks,
  );
  if (!text.success) errors.push(...text.errors);
  if (text.value === null)
    return { success: false, value: null, errors, warnings };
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
