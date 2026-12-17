import type { IAutoMovieMotionHumanAquaticCrew } from "@automovie/interface";

import { aquaticCrewRower } from "../../../../internal/aquatic-crew/aquaticCrewRower";

/** Contacts for the bow and stroke rowers of a double scull. */
export namespace AutoMovieMotionHumanAquaticCrew {
  /**
   * Keep both rowers on their seats, stretchers and handles while the hull's
   * drive moves them.
   *
   * @param props The oared hull, both rowers' sites and the rowed interval.
   * @returns For each station, the seated base and the two grips.
   */
  export function prepareScull<Instant extends string>(
    props: IAutoMovieMotionHumanAquaticCrew.IProps<Instant>,
  ): IAutoMovieMotionHumanAquaticCrew.IStations<
    IAutoMovieMotionHumanAquaticCrew.IRower<Instant>
  > {
    return {
      bow: aquaticCrewRower(props, props.crew.bow),
      stroke: aquaticCrewRower(props, props.crew.stroke),
    };
  }
}
