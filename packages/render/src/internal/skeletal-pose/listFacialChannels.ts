import { AutoMovieGeometryExpressionChannelsOperations as Channels } from "@automovie/geometry";
import type { AutoMovieFacialControlChannel } from "@automovie/interface";

/**
 * The channels past ARKit's 52 that morph targets of these names shape, by the
 * name match of the expression writer, which ignores case.
 */
export function listFacialChannels(
  names: Iterable<string>,
): AutoMovieFacialControlChannel[] {
  const folded: Set<string> = new Set(
    Array.from(names, (name) => name.toLowerCase()),
  );
  return (Object.keys(Channels.FACIAL_CHANNEL_PROJECTION) as AutoMovieFacialControlChannel[])
    .filter((channel) => folded.has(channel.toLowerCase()));
}
