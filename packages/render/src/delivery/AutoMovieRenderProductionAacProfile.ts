import type { IAutoMovieProductionAacProfile } from "@automovie/interface";

import { PRODUCTION_AAC_PROFILE } from "../internal/encoded-media/PRODUCTION_AAC_PROFILE";

/**
 * The AAC-in-MP4 profile the delivery encoder writes: AAC-LC (audio object type
 * 2) at 48 kHz in two channels, the `-c:a aac -ar 48000 -ac 2` of
 * `planVideoEncoding`.
 */
export const AutoMovieRenderProductionAacProfile: Readonly<IAutoMovieProductionAacProfile> =
  PRODUCTION_AAC_PROFILE;
