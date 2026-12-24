import * as THREE from "three";

import type { AutoMovieRenderInspectionPalette } from "../../scene/inspection/AutoMovieRenderInspectionPalette";
import { colorForSemanticMaskIndex } from "../semantic-mask/colorForSemanticMaskIndex";

/**
 * The colour of the stage, layer or other entry at an index, and its name.
 *
 * The colour is the mask colour of the index, so any number of entries keep
 * colours of their own. The name is the nearest of the twelve hues of the
 * colour wheel with the colour's code, since neighbouring hues share a name.
 */
export function nameStageColor(
  index: number,
): AutoMovieRenderInspectionPalette.IStageColor {
  const drawn: THREE.Color = colorForSemanticMaskIndex(index);
  const { h }: THREE.HSL = drawn.getHSL(
    { h: 0, s: 0, l: 0 },
    THREE.SRGBColorSpace,
  );
  return {
    name: `${HUES[Math.round(h * HUES.length) % HUES.length]!} ${drawn.getHexString()}`,
    color: drawn.getHex(),
  };
}

/** The primary, secondary and tertiary hues of light, 30 degrees apart. */
const HUES: readonly string[] = [
  "red",
  "orange",
  "yellow",
  "chartreuse",
  "green",
  "spring green",
  "cyan",
  "azure",
  "blue",
  "violet",
  "magenta",
  "rose",
];
