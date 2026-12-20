import type { IAutoMovieGaitTable } from "@automovie/interface";

/** Speed, stride period, standard deviation and stance time for the observed walk. */
export namespace AutoMovieMotionEquineGait {
  /**
   * Robilliard, Pfau and Wilson (2007), J Exp Biol 210:187, Table 2.
   * Speeds in m/s and durations in seconds. Use the first fore and hind
   * columns consistently. A breed or another gait needs its own evidence.
   */
  export const WALK: readonly IAutoMovieGaitTable.IRow[] = [
    { speed: 1, stride: 1.121, deviation: 0.12, stance: 0.733, hindStance: 0.763 },
    { speed: 1.5, stride: 0.904, deviation: 0.079, stance: 0.54, hindStance: 0.563 },
    { speed: 2, stride: 0.887, deviation: 0.077, stance: 0.526, hindStance: 0.532 },
    { speed: 2.5, stride: 0.714, deviation: 0.113, stance: 0.384, hindStance: 0.39 },
    { speed: 3, stride: 0.654, deviation: 0.106, stance: 0.307, hindStance: 0.336 },
  ];
}
