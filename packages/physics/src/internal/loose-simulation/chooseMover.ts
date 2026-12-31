import type { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";

/**
 * Whether only forces show what a statement does with a part. Following shows the others: it takes a new rest shape,
 * hangs as a field or a fluid lets it, and stays out of the solids that it meets.
 */
const NEEDS_FORCES: Readonly<Record<AutoMoviePhysicsLooseFollowing.IStated, boolean>> = {
  held: true,
  pushed: true,
  cut: true,
  immersed: false,
  shaped: false,
  met: false,
};

/**
 * Tell what moves one loose part, and by which wish of the author it is simulated if it is.
 *
 * A name asks for mechanics of its own, which following does not give. It starts no steps by itself, since the
 * simulation lets a thing stand, ride or fly without them wherever that gives the same answer.
 */
export function chooseMover(
  { type, simulated, stated }: AutoMoviePhysicsLooseFollowing.IChoice,
): AutoMoviePhysicsLooseFollowing.IChosen {
  if (simulated) return { by: "simulation", because: "asked" };
  if (type === "joints") return { by: "pose", because: null };
  return stated.some((one) => NEEDS_FORCES[one])
    ? { by: "simulation", because: "stated" }
    : { by: "lag", because: null };
}
