import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareFacing as humanHandPrepareFacing } from "../../hand-placement/human-hand/prepareFacing";

/** Turn each hand in the site frame using its anatomical axes. */
export function meetRotation(
  contact: IAutoMovieMotionHumanReach.IMeet["contact"],
  side: AutoMovieHumanSide,
  frame: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const facing: IAutoMovieMotionHumanHand.IFacing =
    contact === "palms"
      ? {
          fingers: {
            explicit: { out: 0, up: 0.5, forward: 0.866 },
            source: "provisional: everyday-gesture-clap",
          },
          palm: "in",
        }
      : {
          fingers:
            contact === "clasp"
              ? "forward"
              : { between: ["in", "forward"], share: 0.5 },
          palm: "down",
        };
  return AutoMovieEngineQuaternion.multiply(
    frame,
    humanHandPrepareFacing(side, facing)(0),
  );
}
