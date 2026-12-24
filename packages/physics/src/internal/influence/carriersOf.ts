import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/**
 * List the bodies of a request that carry a frame, alone or among others, each once by its place there.
 *
 * A body that is not in the request is left out.
 */
export function carriersOf(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): readonly number[] {
  if (frame.type === "made")
    return [...new Set(frame.members.flatMap((
    { frame: own, weight },
  ) => (weight > 0 ? carriersOf(own, bodies) : [])))];
  const place: number = frame.type === "link"
    ? bodies.findIndex(({ body }) => body === frame.body)
    : -1;
  return place < 0 ? [] : [place];
}
