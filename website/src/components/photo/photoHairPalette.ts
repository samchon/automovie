import { AutoMovieHumanHairColor } from "@automovie/human";
import { preparePhotoHairMatcher } from "@automovie/recovery/photo";

const { value: match } = preparePhotoHairMatcher(AutoMovieHumanHairColor.SWATCHES);

/** The hair colour nearest to a pixel, or null for one that is not opaque. */
export const matchPhotoHair = (pixel: Uint8ClampedArray) => match?.(pixel) ?? null;
