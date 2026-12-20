import type { IAutoMovieSceneCollision as Scene } from "@automovie/interface";

export function classifyContact(
  basis: Scene.IFinding["basis"],
  depth: number,
  margin: number,
  allowance: number | null,
): Scene.IFinding["status"] {
  if (basis === "envelope" || !(depth > margin)) return "candidate";
  if (basis === "proxy") return "proxy";
  return allowance !== null && depth <= allowance ? "permitted" : "confirmed";
}
