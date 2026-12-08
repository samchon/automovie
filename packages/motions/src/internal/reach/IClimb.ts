import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import type { IRecruit } from "./IRecruit";
import type { IRisen } from "./IRisen";
import type { IStepped } from "./IStepped";

/**
 * How far an act's stages have climbed their recourse: the instant the next
 * stage leaves from, the traces passed, whether the defaults' ladder was read,
 * the leans and the stages they were offered for, and what the trunk and the
 * base do once for the act.
 */
export interface IClimb {
  opened: number;
  openedName: string;
  traces: number;
  climbed: boolean;
  leans: readonly IAutoMovieMotionHumanTrunk.IWithinLean[];
  lower?: IRecruit | undefined;
  fixedLower?: IAutoMovieMotionHumanPreparedPart;
  turn?: IRecruit;
  risen?: IRisen;
  stepped?: IStepped;
}
