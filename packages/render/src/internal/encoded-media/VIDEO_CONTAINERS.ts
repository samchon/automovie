import type { IVideoContainer } from "./IVideoContainer";

/**
 * The containers of a delivery.
 *
 * @reference MP4 Registration Authority, "Codecs", https://mp4ra.org; Apple,
 *   "QuickTime File Format"; WebM Project, "WebM Container Guidelines"; RFC
 *   9559 for Matroska.
 */
export const VIDEO_CONTAINERS: Readonly<
  Record<"mp4" | "mov" | "mkv" | "webm", IVideoContainer>
> = {
  mp4: {
    video: ["h264", "hevc", "av1", "vp9"],
    audio: ["aac", "ac3", "eac3", "opus", "flac", "alac"],
    ticks: true,
  },
  mov: {
    video: ["h264", "hevc", "prores", "dnxhd", "png"],
    audio: ["aac", "ac3", "eac3", "alac", "pcm_s16le", "pcm_s24le", "pcm_f32le"],
    ticks: true,
  },
  mkv: { video: null, audio: null, ticks: false },
  webm: {
    video: ["vp8", "vp9", "av1"],
    audio: ["opus", "vorbis"],
    ticks: false,
  },
};
