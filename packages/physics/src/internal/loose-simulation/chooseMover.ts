import type { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";

/** What the following of a part shows by itself. Every other statement about it asks for its forces. */
const SHOWN: ReadonlySet<AutoMoviePhysicsLooseFollowing.IStated> = new Set([
  "shaped",
  "met",
  "immersed",
]);

/** Tell what moves one loose part, and by which wish of the author it is simulated if it is. */
export function chooseMover(
  { type, simulated, stated }: AutoMoviePhysicsLooseFollowing.IChoice,
): AutoMoviePhysicsLooseFollowing.IChosen {
  if (simulated) return { by: "simulation", because: "asked" };
  if (type === "joints") return { by: "pose", because: null };
  return stated.every((one) => SHOWN.has(one))
    ? { by: "lag", because: null }
    : { by: "simulation", because: "stated" };
}
