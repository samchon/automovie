import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { readBeginValues } from "./readBeginValues";
import { readLinkFrames } from "./readLinkFrames";

/** Read where each link of a body stands against its root at a second. */
export function readBeginFrames(
  body: Pick<AutoMoviePhysicsLooseSimulation.IBody, "rig" | "pieces">,
  second: number,
): readonly Float64Array[] {
  return readLinkFrames(body.rig, readBeginValues(body, second));
}
