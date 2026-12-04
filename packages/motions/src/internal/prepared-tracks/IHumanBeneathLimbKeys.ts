import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedInput,
} from "@automovie/interface";

import type { IHumanBeneathLimbKey } from "./IHumanBeneathLimbKey";
import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";

/*
 * A limb's goals over the body beneath.
 */
export interface IHumanBeneathLimbKeys extends IHumanTrackKeys {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* The live input whose frame the goals are in; the world when absent. */
  input?: IAutoMovieMotionHumanPreparedInput;

  /* The keys, their times strictly increasing. */
  keys: readonly IHumanBeneathLimbKey[];

  /* The command that prepares the track, named in each reported fit. */
  command: string;
}
