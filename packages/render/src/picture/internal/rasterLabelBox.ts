import type {
  IAutoMovieRasterImage,
  IAutoMovieRasterPoint,
} from "@automovie/interface";

import type { AutoMovieRenderPicture } from "../AutoMovieRenderPicture";

/*
 * The paint box shared by label admission, raster stamping and the live
 * overlay. Admission must test the clamped box the stamp actually paints, or
 * two labels near an edge pass apart and then overlap once moved inside.
 */
export function rasterLabelBox(
  raster: Pick<IAutoMovieRasterImage, "width" | "height">,
  text: string,
  scale: number,
  at: IAutoMovieRasterPoint,
): AutoMovieRenderPicture.ILabelBox {
  if (scale <= 0) throw new Error("Label scale must be a positive integer");
  const width: number = Math.min(
    raster.width,
    scale * (4 * [...text.toLowerCase()].length + 3),
  );
  const height: number = Math.min(raster.height, 9 * scale);
  return {
    left: Math.max(0, Math.min(Math.round(at.x), raster.width - width)),
    top: Math.max(0, Math.min(Math.round(at.y), raster.height - height)),
    width,
    height,
  };
}
