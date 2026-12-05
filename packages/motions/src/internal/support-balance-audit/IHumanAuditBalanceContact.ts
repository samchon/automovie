import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/** One ordered contact window read by the balance audit. */
export interface IHumanAuditBalanceContact {
  /**
   * The declared window.
   */
  contact: IAutoMovieMotionHumanContactWindow;

  /**
   * Its first film second.
   */
  start: number;

  /**
   * Where it ends, film seconds.
   */
  end: number;

  /**
   * Whether it holds a film second.
   */
  holds: (t: number) => boolean;

  /**
   * The foot it is of; none for any other part.
   */
  foot: AutoMovieHumanSide | undefined;

  /**
   * Whether it bears on the ground.
   */
  ground: boolean;

  /**
   * Whether it is a plant.
   */
  plant: boolean;

  /**
   * Whether it is a bearing part.
   */
  bear: boolean;

  /**
   * Whether it takes the body's weight: neither a grip nor a strike.
   */
  takes: boolean;
}
