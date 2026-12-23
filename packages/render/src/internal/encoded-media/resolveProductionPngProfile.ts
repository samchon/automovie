import type {
  IAutoMovieProductionPngProfile,
  IAutoMovieResolveProductionPngProfileProps,
} from "@automovie/interface";

/**
 * State the exact PNG profile the writer of one picture must emit.
 *
 * The size is the one the picture was asked for, in pixels, whatever the
 * picture is for, and its bits, channels and colour meaning are the maker's
 * too: 8-bit sRGB RGBA unless stated. The writers emit straight alpha, square
 * pixels, upright and not interlaced. Throws when an edge is not positive.
 */
export function resolveProductionPngProfile(
  props: IAutoMovieResolveProductionPngProfileProps,
): IAutoMovieProductionPngProfile {
  const {
    width,
    height,
    color = "rgba",
  }: IAutoMovieResolveProductionPngProfileProps = props;
  if (width <= 0 || height <= 0)
    throw new Error(
      `PNG role "${props.role}" requires a positive safe-integer raster.`,
    );
  return {
    version: 1,
    role: props.role,
    width,
    height,
    bitDepth: props.bitDepth ?? 8,
    color,
    alpha: color === "rgba" || color === "gray-alpha" ? "straight" : "none",
    interlace: "none",
    colorSpace: props.colorSpace ?? "srgb",
    pixelAspect: "square",
    orientation: "upright",
  };
}
