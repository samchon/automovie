import type { IAutoMovieProductionAacProfile } from "@automovie/interface";

import { DELIVERY_FORMATS } from "./DELIVERY_FORMATS";

/**
 * The AAC-in-MP4 profile the delivery encoder writes: AAC-LC (audio object type
 * 2) at the rate and in the channels of the shipped `h264` format.
 */
export const PRODUCTION_AAC_PROFILE: Readonly<IAutoMovieProductionAacProfile> = {
  codec: "mp4a",
  audioObjectType: 2,
  sampleRate: DELIVERY_FORMATS.h264.audio.sampleRate,
  channelCount: DELIVERY_FORMATS.h264.audio.channels,
};
