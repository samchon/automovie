import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The law asks about both actual wrist positions in the seat's entry world.
 */
export type CurrentSeat = () => IAutoMovieRigidTransform | undefined;
