import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import type { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import type { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";

/** Commands timed around one implement impact before the parts are fitted. */
export interface IImplementHitPlan {
  phases: IAutoMovieMotionHumanPhases<string>;
  lead: AutoMovieHumanSide;
  turns: IAutoMovieResult<readonly Parameters<typeof AutoMovieMotionHumanTrunk.turn<string>>[1][], IAutoMovieMotionError, null>;
  reach: Parameters<typeof AutoMovieMotionHumanReach.strike<string>>[1];
  grip: Parameters<typeof AutoMovieMotionHumanGrip.on<string>>[1];
  ball: Parameters<typeof AutoMovieMotionHumanCustody.strike<string>>[1] & { time: "impact" };
}
