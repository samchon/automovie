import { AutoMovieGeometryTypography } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFont,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSurfaceGraphicLayerText,
  IAutoMovieTessellation,
} from "@automovie/interface";
import * as THREE from "three";

/**
 * Flat glyph geometry of one text layer on a surface face, in the surface's
 * reading frame.
 *
 * `AutoMovieGeometryTypography.prepareTextGeometry` lays the text out in the layer's box, in metres
 * with the box's bottom-left corner as origin, `+x` to the reader's right and
 * `+y` up, and triangulates the glyphs counter-clockwise seen from `+z`. The em
 * size is the layer's `size` times the face's depth. Each glyph point `(x, y)`
 * then lands on the face at `X = left + x` and `Z = bottom - y`, where `left`
 * and `bottom` are the box's left edge and bottom edge on the face: the face is
 * read from `+Y` with `+X` to the right and `-Z` toward the top, so the box's
 * `+y` is the face's `-Z` and the reading frame's orientation, and with it the
 * winding, is kept. Normals are `+Y`.
 *
 * A layer without its outline tolerance is refused by that field. A finding of the
 * layout or of a glyph, such as an unmapped code point or a word wider than the
 * box, comes beside the letters that are drawn.
 *
 * `prepareGeometry` may give a result that other layers use too, so it is only read.
 */
export function createSurfaceGraphicText(
  faceWidth: number,
  faceDepth: number,
  layer: IAutoMovieSurfaceGraphicLayerText,
  font: IAutoMovieFont,
  path: string,
  fallbacks: readonly IAutoMovieFont[] = [],
  prepareGeometry: typeof AutoMovieGeometryTypography.prepareTextGeometry =
    AutoMovieGeometryTypography.prepareTextGeometry,
): IAutoMovieResult<THREE.BufferGeometry, IAutoMovieConstraintError | IAutoMovieGeometryError, THREE.BufferGeometry | null> {
  const { tolerance }: typeof layer = layer;
  if (tolerance === undefined)
    return { success: false, value: null, errors: [{
      domain: "constraint", kind: "range", severity: "error",
      path: `${path}.tolerance`, value: tolerance,
      expected: "The largest distance in metres between a glyph's outline and its chords.",
      reason: `Text set in the font "${layer.font}" states no outline tolerance`,
      fix: "State the layer's tolerance in metres.",
    }] };
  const prepared: ReturnType<typeof AutoMovieGeometryTypography.prepareTextGeometry> =
    prepareGeometry({
      font,
      fallbacks,
      text: layer.text,
      size: layer.size * faceDepth,
      tolerance,
      box: {
        width: layer.width * faceWidth,
        height: layer.height * faceDepth,
      },
      ...(layer.align === undefined ? {} : { align: layer.align }),
      ...(layer.lineHeight === undefined ? {} : { lineHeight: layer.lineHeight }),
    });
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] =
    prepared.success
      ? []
      : prepared.errors.map(
          (finding): IAutoMovieConstraintError | IAutoMovieGeometryError => {
            const source: string | undefined =
              /^\$input\.(font|fallbacks)\b/u.exec(finding.path)?.[1];
            return source === undefined
              ? {
                  ...finding,
                  path: `${path}.${finding.path.slice("$input.".length).replace(/^box\./u, "")}`,
                }
              : {
                  ...finding,
                  path: `${path}.${source}`,
                  value: {
                    font: source === "font" ? layer.font : layer.fallbacks,
                    glyphPath: finding.path,
                    observed: finding.value,
                  },
                };
          },
        );
  const tessellation: IAutoMovieTessellation | null = prepared.value;
  if (tessellation === null) return { success: false, value: null, errors };
  const left: number = (layer.x - 0.5) * faceWidth;
  const bottom: number = (layer.y + layer.height - 0.5) * faceDepth;

  const count: number = tessellation.positions.length / 3;
  const positions: Float32Array = new Float32Array(count * 3);
  const normals: Float32Array = new Float32Array(count * 3);
  for (let i: number = 0; i < count; ++i) {
    positions[3 * i] = left + tessellation.positions[3 * i]!;
    positions[3 * i + 1] = 0;
    positions[3 * i + 2] = bottom - tessellation.positions[3 * i + 1]!;
    normals[3 * i + 1] = 1;
  }
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(tessellation.indices);
  return prepared.success
    ? { success: true, value: geometry }
    : { success: false, value: geometry, errors };
}
