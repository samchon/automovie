import {
  AutoMovieGeometryArkitChannels,
  AutoMovieGeometryExpressionPresets,
} from "@automovie/geometry";
// The names a VRM-style expression sink receives, presets then ARKit channels.
// One list with engine admission, which refuses a pose-driven morph target
// under any of these names because the expression reset would overwrite it.
export const EXPRESSION_SINK_CHANNELS: ReadonlySet<string> = new Set([
  ...AutoMovieGeometryExpressionPresets,
  ...AutoMovieGeometryArkitChannels,
]);
