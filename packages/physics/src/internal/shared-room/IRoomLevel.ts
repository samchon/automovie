import type { IRoomCell } from "./IRoomCell";
import type { RoomFeature } from "./RoomFeature";

/** One width of the cells and what is asked with it. */
export interface IRoomLevel {
  /** Metres that are asked. A place that admits more has been asked with them before. */
  readonly depth: number;

  /** Metres from which on a place counts, that depth and the tolerance together or more. */
  readonly limit: number;

  /** Metres up to which the depth of a place is followed. */
  readonly reach: number;

  /** The limit as the surfaces have to show it, metres. */
  readonly least: number;

  /** The share of a height by which places on the way are kept off what is cut. */
  readonly slight: number;

  /** The cosine of the greatest angle in a cell of an edge or a corner. */
  readonly cosine: number;

  /** Whether no narrower cells follow. */
  readonly last: boolean;

  /** The cells of a feature of either surface. */
  readonly cells: readonly ((feature: RoomFeature) => readonly IRoomCell[])[];
}
