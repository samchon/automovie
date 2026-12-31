import type { IAutoMovieSceneCollision } from "@automovie/interface";

export function classifyContact(
  basis: IAutoMovieSceneCollision.IFinding["basis"],
  depth: number,
  margin: number,
  allowance: number | null,
): IAutoMovieSceneCollision.IFinding["status"] {
  if (basis === "envelope" || depth <= margin) return "candidate";
  if (basis === "proxy") return "proxy";
  return allowance !== null && depth <= allowance ? "permitted" : "confirmed";
}
