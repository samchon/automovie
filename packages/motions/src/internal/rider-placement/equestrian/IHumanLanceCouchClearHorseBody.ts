import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * `HumanLanceCouchClear` and its records.
 */
/**
 * The horse's body as a carriage keeps clear of it: its rest shapes, and
 * where the seat lies in its model.
 */
export interface IHumanLanceCouchClearHorseBody {
  /**
   * The horse's physical shapes in its model frame.
   */
  shapes: readonly IAutoMoviePhysicalShape[];

  /**
   * The seat contact's point in the horse's model frame, metres; the seat
   * frame's axes are the model's.
   */
  seat: IAutoMovieVector3;
}
