import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceGround } from "./IClearanceGround";
import type { IClearanceSurface } from "./IClearanceSurface";

/** A solid in the form in which distances are read. */
export type IClearanceSolid = IClearanceConvex | IClearanceSurface | IClearanceGround;
