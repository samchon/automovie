import type {
  IAutoMovieCompositionSequence,
  IAutoMovieSchedule,
} from "@automovie/interface";
import type { IHumanStagePisteAnnouncement } from "./IHumanStagePisteAnnouncement";

/**
 * The composition to place and its result reader.
 */
export interface IHumanStagePistePlaced {
  /**
   * The shift and then the exchange, both preparatory chains included.
   */
  composition: IAutoMovieCompositionSequence;

  /**
   * Reads the result only when its deciding action was placed whole within
   * its span.
   */
  announced: (schedule: IAutoMovieSchedule) => IHumanStagePisteAnnouncement | undefined;
}
