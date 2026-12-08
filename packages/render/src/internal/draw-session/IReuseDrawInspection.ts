import type { IAutoMoviePlaybackLayer } from "@automovie/interface";

import type { IStoredDrawInspection } from "./IStoredDrawInspection";

/** The settled inputs and packet retention for an adjacent draw call. */
export interface IReuseDrawInspection {
  readonly previous: IStoredDrawInspection | undefined;
  readonly placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null;
  beforeRestore(): void;
  remember(packet: IStoredDrawInspection): void;
}
