import type { IHumanPolygonBendCue } from "./IHumanPolygonBendCue";
import type { IHumanPolygonDetachCue } from "./IHumanPolygonDetachCue";

/**
 * A live bend or a frozen shot-world release with its authored displacement.
 */
export type IHumanPolygonPreparedCue =
  | IHumanPolygonBendCue
  | IHumanPolygonDetachCue;
