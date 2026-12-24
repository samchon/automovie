import type { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";

/** What the following of a part shows by itself. Every other statement about it asks for its forces. */
const SHOWN: ReadonlySet<AutoMoviePhysicsLooseFollowing.IStated> = new Set([
  "shaped",
  "met",
  "immersed",
]);

/** Tell what moves one loose part, and why it is simulated if it is. */
export function chooseMover(
  { type, held, simulated, stated }: AutoMoviePhysicsLooseFollowing.IChoice,
): AutoMoviePhysicsLooseFollowing.IChosen {
  if (simulated) return { by: "simulation", because: "asked" };
  if (type === "joints") return { by: "simulation", because: "joints" };
  if (!held) return { by: "simulation", because: "unheld" };
  return stated.every((one) => SHOWN.has(one))
    ? { by: "lag", because: null }
    : { by: "simulation", because: "stated" };
}
