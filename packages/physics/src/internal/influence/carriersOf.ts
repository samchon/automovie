import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/**
 * List the bodies of a request that a frame is read from, alone or among others,
 * each once by its place there.
 *
 * A body that is not in the request is left out.
 *
 * @param isBorne Whether only those count that can carry the frame. What it is
 *   aimed at places it and carries nothing.
 */
export function carriersOf(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  isBorne: boolean,
): readonly number[] {
  if (frame.type === "made")
    return [
      ...new Set(
        frame.members.flatMap(({ frame: own, weight }) =>
          isBorne && weight === 0 ? [] : carriersOf(own, bodies, isBorne),
        ),
      ),
    ];
  const place: number =
    frame.type === "link"
      ? bodies.findIndex(({ body }) => body === frame.body)
      : -1;
  return place < 0 ? [] : [place];
}
