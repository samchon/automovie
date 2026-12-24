import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** The declaration fields a caller sets; the clock owns its cursor. */
export type ViewerClockChange = Partial<
  Pick<
    IAutoMovieCompilerFilm.ITransport,
    "clock" | "interval" | "grid" | "rate" | "mode"
  >
>;
