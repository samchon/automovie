import type { ILoosePointSide } from "./ILoosePointSide";
import type { ILooseStop } from "./ILooseStop";

/** What a frame that follows beside solids shares with the search for points that go through them. */
export interface ILooseBeside {
  /** Sides of led solids from which points came within the same picture, by the number of the pair. */
  readonly stops: ReadonlyMap<number, ILooseStop>;

  /**
   * Seconds over which what keeps the distances and the solids moves a point. A short part of a picture has those of the
   * whole one, or a small way would give a great speed.
   */
  readonly within: number;

  /** Takes where points lie beside their solids at the end of the frame, as far as that is read on the way, by the number of the pair. */
  readonly sides: Map<number, ILoosePointSide>;
}
