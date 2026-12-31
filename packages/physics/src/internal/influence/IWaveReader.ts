/** Turns a frame that carries a fluid into the plane of its waves near a place. */
export interface IWaveReader {
  (second: number, place: readonly number[], frame: Float64Array): void;

  /**
   * The same for several places of one second, each with its own copy of the carrying frame. Their
   * waves are read in one coherent path, so a place near another one takes less work. What is written
   * depends on these places alone, not on anything that was read before. Absent where every place is
   * read by itself.
   */
  readonly all?: (
    second: number,
    places: readonly (readonly number[])[],
    frames: readonly Float64Array[],
  ) => void;
}
