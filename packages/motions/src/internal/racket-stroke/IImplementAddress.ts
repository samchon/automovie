import type { IAutoMovieMotionHumanRacket } from "@automovie/interface";
import type { IAddressed } from "./IAddressed";

/** A stance stepped into with an implement, held or rehearsed. */
export type IImplementAddress = IAddressed &
  (
    | {
        /** Where the feet and the implement are, and when. */
        address: IAutoMovieMotionHumanRacket.IStance &
          IAutoMovieMotionHumanRacket.IHeldAddress;

        /** The held implement. */
        implement: string;
      }
    | {
        /** Where the feet and the hands are, and when. */
        address: IAutoMovieMotionHumanRacket.IStance &
          IAutoMovieMotionHumanRacket.IRehearsedAddress;

        /** A rehearsal has no implement. */
        implement?: undefined;
      }
  );
