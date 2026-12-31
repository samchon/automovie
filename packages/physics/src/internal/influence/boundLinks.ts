import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFrameCalculus } from "./IFrameCalculus";

/**
 * Bound the links of a body over a time from the bound of its root, each when it is first asked for.
 *
 * A link without a movement of its own goes as the root does.
 */
export function boundLinks<T>(
  { links }: AutoMoviePhysicsInfluencePreparing.IBody,
  root: T,
  from: number,
  to: number,
  { carry, move }: Pick<IFrameCalculus<T>, "carry" | "move">,
): (link: number) => T {
  const known: Map<number, T> = new Map();
  return (link) => {
    let own: T | undefined = known.get(link);
    if (own === undefined) {
      const { moves } = links[link]!;
      own = moves ? carry(root, move(moves, from, to)) : root;
      known.set(link, own);
    }
    return own;
  };
}
