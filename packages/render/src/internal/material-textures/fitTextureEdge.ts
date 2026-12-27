import type * as THREE from "three";

import type { IDrawFault } from "../draw-faults/IDrawFault";
import { isCompressedTexture } from "../three-kinds/isCompressedTexture";

/**
 * Make an image fit the longest edge that a renderer stores, before it is uploaded.
 *
 * three.js draws a picture of the platform smaller by itself. Raw texels keep every
 * n-th of both axes, so that no format has to be averaged. Of a compressed image,
 * the first stored level that fits becomes the image.
 *
 * @returns What was changed, null for an image that fits, and `texture-missing`
 *   for a compressed image without a level that fits.
 */
export function fitTextureEdge(
  texture: THREE.Texture,
  asset: string,
  edge: number,
): IDrawFault | null {
  const { width = 0, height = 0, data }: IImage = (texture.image ??
    {}) as IImage;
  const longest: number = Math.max(width, height);
  if (longest <= edge) return null;
  const reduced: IDrawFault = {
    code: "texture-reduced",
    about: asset,
    category: "warning",
    message: `The texture "${asset}" of ${width} by ${height} pixels is drawn smaller, because this renderer stores ${edge} pixels along an edge.`,
  };
  if (isCompressedTexture(texture)) {
    const levels: THREE.CompressedTexture["mipmaps"] = texture.mipmaps;
    const first: number = levels?.findIndex((level): boolean => Math.max(level.width, level.height) <= edge) ??
      -1;
    if (first === -1) return {
      code: "texture-missing",
      about: asset,
      message: `The texture "${asset}" of ${width} by ${height} pixels is left out: it is compressed, and no stored level fits the ${edge} pixels that this renderer stores along an edge.`,
    };
    texture.mipmaps = levels!.slice(first);
    const { width: w, height: h } = texture.mipmaps[0]!;
    texture.image = { width: w, height: h };
    return reduced;
  }
  if (data === undefined) return reduced;
  const step: number = Math.ceil(longest / edge);
  const [columns, rows]: readonly number[] = [width, height].map(
    (size): number => Math.ceil(size / step),
  );
  const channels: number = data.length / (width * height);
  const texels: number[] = new (data.constructor as new (
    length: number,
  ) => number[])(
    columns! * rows! * channels,
  );
  let at: number = 0;
  for (let row: number = 0; row < rows!; ++row)
    for (let column: number = 0; column < columns!; ++column)
      for (let channel: number = 0; channel < channels; ++channel)
        texels[at++] =
          data[((row * width +
          column) *
          step) * channels +
          channel]!;
  texture.image = { width: columns, height: rows, data: texels };
  texture.needsUpdate = true;
  return reduced;
}

interface IImage {
  readonly width?: number;
  readonly height?: number;
  readonly data?: ArrayLike<number> & { readonly constructor: unknown };
}
