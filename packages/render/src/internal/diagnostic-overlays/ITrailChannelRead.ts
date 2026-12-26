import type { IAutoMovieInspectionTrailChannel } from "@automovie/interface";

import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";

/** One channel's reading at one sample. */
export interface ITrailChannelRead {
  /** The channel read. */
  readonly channel: IAutoMovieRenderTrailChannel;

  /** The value, or null when the owner has none. */
  readonly value: IAutoMovieInspectionTrailChannel["values"][number];
}
