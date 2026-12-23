import type { IVideoEncoder } from "./IVideoEncoder";

/**
 * The encoders whose limits are known here. A format may name another one; then
 * FFmpeg alone judges it.
 *
 * @reference `ffmpeg -h encoder=<name>` of FFmpeg 6.1.1.
 */
export const VIDEO_ENCODERS: Readonly<Record<string, IVideoEncoder>> = {
  libx264: {
    codec: "h264",
    pixelFormats: [
      ...["yuv420p", "yuv422p", "yuv444p"],
      ...["yuv420p10le", "yuv422p10le", "yuv444p10le"],
    ],
    crf: 51,
  },
  libx265: {
    codec: "hevc",
    pixelFormats: [
      ...["yuv420p", "yuv422p", "yuv444p"],
      ...["yuv420p10le", "yuv422p10le", "yuv444p10le"],
      ...["yuv420p12le", "yuv422p12le", "yuv444p12le"],
    ],
    crf: 51,
  },
  prores_ks: {
    codec: "prores",
    pixelFormats: ["yuv422p10le", "yuv444p10le", "yuva444p10le"],
    crf: null,
  },
  libsvtav1: {
    codec: "av1",
    pixelFormats: ["yuv420p", "yuv420p10le"],
    crf: 63,
  },
  "libaom-av1": {
    codec: "av1",
    pixelFormats: [
      ...["yuv420p", "yuv422p", "yuv444p"],
      ...["yuv420p10le", "yuv422p10le", "yuv444p10le"],
      ...["yuv420p12le", "yuv422p12le", "yuv444p12le"],
    ],
    crf: 63,
  },
};
