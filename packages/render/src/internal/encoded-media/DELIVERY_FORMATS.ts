import type { IAutoMovieDeliveryFormat } from "@automovie/interface";

/** The sound of the formats for playback: stereo AAC-LC at 48 kHz. */
const AAC = {
  encoder: "aac",
  codec: "aac",
  sampleRate: 48_000,
  channels: 2,
  bitRate: 192_000,
} as const satisfies IAutoMovieDeliveryFormat.IAudio;

/**
 * The delivery formats that ship.
 *
 * @reference [Rec. ITU-R BT.2100-2](https://www.itu.int/rec/R-REC-BT.2100):
 *   tables 2 and 9 for PQ video
 * @reference [Apple ProRes White Paper](https://www.apple.com/final-cut-pro/docs/Apple_ProRes.pdf):
 *   ProRes profile definitions
 */
export const DELIVERY_FORMATS = {
  /** H.264 in MP4, which every present browser and hardware decoder plays. */
  h264: {
    name: "h264",
    container: "mp4",
    video: {
      encoder: "libx264",
      codec: "h264",
      pixelFormat: "yuv420p",
      color: { primaries: 1, transfer: 13, matrix: 1, fullRange: true },
      rate: { type: "quality", crf: 18 },
      // Without B-frames every sample is shown in the order it is decoded in,
      // from time zero. A fixed number of threads repeats the same bytes on
      // every machine.
      options: { bf: 0, threads: 4, preset: "medium" },
    },
    audio: AAC,
  },

  /** 10-bit HEVC in MP4 with the PQ curve, for a high dynamic range screen. */
  "hevc-pq": {
    name: "hevc-pq",
    container: "mp4",
    video: {
      encoder: "libx265",
      codec: "hevc",
      pixelFormat: "yuv420p10le",
      color: { primaries: 9, transfer: 16, matrix: 9, fullRange: false },
      rate: { type: "quality", crf: 18 },
      tag: "hvc1",
      options: { preset: "medium" },
    },
    audio: AAC,
  },

  /** ProRes 422 HQ in QuickTime with 24-bit sound, for an edit or a grade. */
  "prores-hq": {
    name: "prores-hq",
    container: "mov",
    video: {
      encoder: "prores_ks",
      codec: "prores",
      pixelFormat: "yuv422p10le",
      color: { primaries: 1, transfer: 1, matrix: 1, fullRange: false },
      options: { "profile:v": 3, vendor: "apl0" },
    },
    audio: {
      encoder: "pcm_s24le",
      codec: "pcm_s24le",
      sampleRate: 48_000,
      channels: 2,
    },
  },

  /** 10-bit AV1 in MP4, for small files on the web. */
  av1: {
    name: "av1",
    container: "mp4",
    video: {
      encoder: "libaom-av1",
      codec: "av1",
      pixelFormat: "yuv420p10le",
      color: { primaries: 1, transfer: 13, matrix: 1, fullRange: false },
      rate: { type: "quality", crf: 24 },
      options: { "cpu-used": 6, "row-mt": 1 },
    },
    audio: AAC,
  },
} as const satisfies Readonly<Record<string, IAutoMovieDeliveryFormat>>;
