import type { IAutoMovieDeliveryFormat } from "@automovie/interface";

import { COLOR_NAMES } from "./COLOR_NAMES";
import type { IVideoContainer } from "./IVideoContainer";
import type { IVideoEncoder } from "./IVideoEncoder";
import { VIDEO_CONTAINERS } from "./VIDEO_CONTAINERS";
import { VIDEO_ENCODERS } from "./VIDEO_ENCODERS";

/**
 * Name the first pair of a delivery format that does not go together, or null.
 *
 * An encoder this package has no entry for is not judged, except for whether
 * its container holds the codec it states.
 */
export function findDeliveryFormatFault({
  container,
  video,
  audio,
}: IAutoMovieDeliveryFormat): string | null {
  const holds: IVideoContainer = VIDEO_CONTAINERS[container];
  if (holds.video !== null && !holds.video.includes(video.codec))
    return `${container} holds no ${video.codec} picture; it holds ${holds.video.join(", ")}`;
  if (
    audio !== null &&
    holds.audio !== null &&
    !holds.audio.includes(audio.codec)
  )
    return `${container} holds no ${audio.codec} sound; it holds ${holds.audio.join(", ")}`;
  const encoder: IVideoEncoder | undefined = VIDEO_ENCODERS[video.encoder];
  if (encoder !== undefined) {
    if (encoder.codec !== video.codec)
      return `${video.encoder} writes ${encoder.codec}, not ${video.codec}`;
    if (!encoder.pixelFormats.includes(video.pixelFormat))
      return `${video.encoder} takes no ${video.pixelFormat}; it takes ${encoder.pixelFormats.join(", ")}`;
    if (video.rate?.type === "quality") {
      const { crf } = video.rate;
      if (encoder.crf === null)
        return `${video.encoder} takes no constant rate factor`;
      if (crf < 0 || crf > encoder.crf)
        return `${video.encoder} takes a constant rate factor from 0 to ${encoder.crf}, not ${crf}`;
    }
  }
  if (video.light !== undefined && video.encoder !== "libx265")
    return `${video.encoder} takes no light levels from FFmpeg`;
  for (const part of ["primaries", "transfer", "matrix"] as const)
    if (COLOR_NAMES[part][video.color[part]] === undefined)
      return `the colour ${part} ${video.color[part]} has no conversion; use ${Object.keys(COLOR_NAMES[part]).join(", ")}`;
  return null;
}
