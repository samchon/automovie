import type { IAutoMovieDrawResult } from "@automovie/interface";

import { encodeDrawBase64 } from "../raster-processing/encodeDrawBase64";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import type { IReadDrawResultProps } from "./IReadDrawResultProps";
import { readDrawResultParts } from "./readDrawResultParts";

/**
 * Read the drawn picture back and assemble the draw page's result: the pixels
 * read from the renderer's canvas in the same task, flipped to rows from the
 * top and averaged down from the supersampled raster by
 * `encodeDrawPixels`; the inspection's labels at the output raster and
 * call scale; its legend with the witness legend; the diagnostics, the mask
 * pass's palette and the mouths read for the drawn second when there are any;
 * the camera record; and every pattern of the request and view resolved by
 * `resolveCapturePatterns` against the scene's object paths and the
 * selected mark paths, so the record names what each matched.
 */
export function readDrawResult(
  props: IReadDrawResultProps,
): IAutoMovieDrawResult {
  const { metadata, rawPixels }: IReadDrawResultParts =
    readDrawResultParts(props);
  return {
    ...metadata,
    pixels: encodeDrawBase64(rawPixels),
  };
}
