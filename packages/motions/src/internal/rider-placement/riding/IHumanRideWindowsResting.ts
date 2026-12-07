import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/*
 * The ride's windows.
 */
/**
 * A foot resting on the support as the ride begins.
 */
export interface IHumanRideWindowsResting {
  /**
   * The foot.
   */
  side: AutoMovieHumanSide;

  /**
   * The pedal or stirrup point it rests on, when it moves within the support.
   */
  pedal?: string;

  /**
   * The socket of a retained stirrup plant, when the entry names it.
   */
  socket?: IAutoMovieMotionHumanContactWindow.Socket;
}
