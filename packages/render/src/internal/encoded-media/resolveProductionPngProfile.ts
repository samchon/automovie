import type {
  IAutoMovieProductionPngProfile,
  IAutoMovieResolveProductionPngProfileProps,
} from "@automovie/interface";

/**
 * State the exact PNG profile the writer of one picture must emit.
 *
 * The size is the one the picture was asked for, in pixels, whatever the
 * picture is for. Every other profile field is the one literal the writers
 * support: 8-bit straight-alpha RGBA, sRGB, square, upright and not
 * interlaced. Throws when an edge is not positive.
 */
export function resolveProductionPngProfile(
  props: IAutoMovieResolveProductionPngProfileProps,
): IAutoMovieProductionPngProfile {
  const { width, height }: IAutoMovieResolveProductionPngProfileProps = props;
  if (width <= 0 || height <= 0)
    throw new Error(
      `PNG role "${props.role}" requires a positive safe-integer raster.`,
    );
  return {
    version: 1,
    role: props.role,
    width,
    height,
    bitDepth: 8,
    color: "rgba",
    alpha: "straight",
    interlace: "none",
    colorSpace: "srgb",
    pixelAspect: "square",
    orientation: "upright",
  };
}
