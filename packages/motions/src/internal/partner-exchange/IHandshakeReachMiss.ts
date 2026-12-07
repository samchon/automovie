import type { IHandshakeApartMiss } from "./IHandshakeApartMiss";
import type { IHandshakeChestsMiss } from "./IHandshakeChestsMiss";
import type { IHandshakeCrossMiss } from "./IHandshakeCrossMiss";
import type { IHandshakeFarMiss } from "./IHandshakeFarMiss";
import type { IHandshakePumpMiss } from "./IHandshakePumpMiss";

/**
 * A meeting missed, and by which bound.
 */
export type IHandshakeReachMiss =
  | IHandshakeApartMiss
  | IHandshakeCrossMiss
  | IHandshakeChestsMiss
  | IHandshakeFarMiss
  | IHandshakePumpMiss;
