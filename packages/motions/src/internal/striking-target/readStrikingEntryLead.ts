import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import type { IStrikingEntryPlacement } from "./IStrikingEntryPlacement";

/** Read which foot leads along the staged heading, retaining the tie rule. */
export function readStrikingEntryLead(entry: IStrikingEntryPlacement): AutoMovieHumanSide {
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.fromHeading(entry.posture.yaw);
  const ahead: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(
      entry.feet.right.ankle,
      entry.feet.left.ankle,
    ),
    forward,
  );
  return ahead > 0.02 ? "right" : "left";
}
