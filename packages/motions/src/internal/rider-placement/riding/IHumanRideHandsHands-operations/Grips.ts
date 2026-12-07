import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanRideHandsMaterialGrip } from "../IHumanRideHandsMaterialGrip";

/**
 * Each hand's current, complete support-relative hold.
 */
export type Grips = Partial<Record<AutoMovieHumanSide, IHumanRideHandsMaterialGrip>>;
