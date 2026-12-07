import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanFootOffsetBody } from "../../foot-support/IHumanFootOffsetBody";

/**
 * The measurements and toe sockets used to resolve a flight.
 */
export type FlightBody = IHumanFootOffsetBody & {
  /**
   * The body's reach and support scale, metres.
   */
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "hipHeight" | "footLength">;
};
